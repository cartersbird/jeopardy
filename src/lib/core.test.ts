import { describe, expect, it } from 'vitest';
import { createStarterGame } from '../data/starterGame';
import {
  addTeam,
  adjustScore,
  advanceToNextTeamForClue,
  closeClue,
  createSession,
  formatScore,
  getActiveClueValue,
  removeTeam,
  resetBoard,
  revealAnswer,
  selectClue,
  setActiveTeam,
  setDailyDoubleWager,
  switchRound,
  tickTimer,
  toggleTimer,
  undoLastScore,
} from '../lib/gameReducer';
import { extractYouTubeId, sanitizeMediaUrl } from '../lib/media';
import { shouldPlayThinkMusic } from '../lib/sound';
import {
  exportGameToCsv,
  exportGameToJson,
  generateBlankCsvTemplate,
  importGameFromCsv,
  importGameFromJson,
  parseCsvRows,
} from '../lib/serialization';

describe('starterGame (Old Testament Doctrinal Mastery)', () => {
  it('covers all 24 Old Testament Doctrinal Mastery scripture references across 60 clues', () => {
    const game = createStarterGame();
    const allClues = [
      ...game.round1.categories.flatMap((c) => c.clues),
      ...game.round2.categories.flatMap((c) => c.clues),
    ];
    expect(allClues).toHaveLength(60);

    const corpus = allClues
      .map((c) => `${c.clue} ${c.answer} ${c.quote ?? ''}`)
      .join('\n');

    const requiredRefs = [
      'Moses 1:39',
      'Moses 7:18',
      'Abraham 2:9–11',
      'Abraham 3:22–23',
      'Genesis 1:26',
      'Genesis 2:24',
      'Genesis 39:9',
      'Exodus 20:',
      'Joshua 24:15',
      'Psalm 24:3',
      'Proverbs 3:5',
      'Isaiah 1:18',
      'Isaiah 5:20',
      'Isaiah 29:13',
      'Isaiah 53:',
      'Isaiah 58:6',
      'Isaiah 58:13',
      'Jeremiah 1:',
      'Ezekiel 3:17',
      'Ezekiel 37:1',
      'Daniel 2:4',
      'Amos 3:7',
      'Malachi 3:',
      'Malachi 4:5–6',
    ];

    for (const ref of requiredRefs) {
      expect(corpus).toContain(ref);
    }
  });

  it('uses explicit ____ blanks for Complete prompts and avoids vague placeholder wording', () => {
    const game = createStarterGame();
    const allClues = [
      ...game.round1.categories.flatMap((c) => c.clues),
      ...game.round2.categories.flatMap((c) => c.clues),
    ];

    const vaguePattern =
      /\b(this (place|event|reason|commandment|patriarch|leader|woman|heritage|vivid|ancient|miraculous|two-part|two-word|specific|absolute|soft)|every one of these|none of this|unto this|did this from|do this to|these two|in these three)\b/i;

    for (const c of allClues) {
      if (c.clue.startsWith('Complete ')) {
        expect(c.clue).toContain('____');
      }
      expect(c.clue).not.toMatch(vaguePattern);
    }
    expect(game.finalJeopardy.clue).toContain('____');
  });
});

describe('gameReducer', () => {
  it('creates a session, selects clues, reveals answers, and closes as answered', () => {
    const game = createStarterGame();
    let s = createSession(game);

    expect(s.teams).toHaveLength(3);
    expect(s.currentRound).toBe('round1');
    expect(s.answeredClueIds).toHaveLength(0);

    s = selectClue(s, 'round1', 0, 1);
    expect(s.activeClue?.clueId).toBe('r1-c1-2');
    expect(s.answerRevealed).toBe(false);
    expect(s.timerRunning).toBe(true);
    expect(shouldPlayThinkMusic(s)).toBe(true);
    expect(getActiveClueValue(s)).toBe(400);

    s = revealAnswer(s, true);
    expect(s.answerRevealed).toBe(true);
    expect(s.timerRunning).toBe(false);
    expect(shouldPlayThinkMusic(s)).toBe(false);

    s = closeClue(s, true);
    expect(s.activeClue).toBeNull();
    expect(s.answerRevealed).toBe(false);
    expect(s.answeredClueIds).toContain('r1-c1-2');
    expect(shouldPlayThinkMusic(s)).toBe(false);
  });

  it('auto-passes turn to the next team on timeout and stops once all teams time out', () => {
    const game = createStarterGame();
    let s = createSession(game);
    s = { ...s, timerDuration: 2, timerRemaining: 2 };

    s = selectClue(s, 'round1', 0, 0);
    expect(s.activeTeamIndex).toBe(0);
    expect(s.timerRunning).toBe(true);
    expect(s.timerRemaining).toBe(2);

    // 1 second left -> still Team 1
    s = tickTimer(s);
    expect(s.timerRemaining).toBe(1);
    expect(s.activeTeamIndex).toBe(0);

    // Timeout -> passes to Team 2 with fresh 2s clock
    s = tickTimer(s);
    expect(s.activeTeamIndex).toBe(1);
    expect(s.timerRemaining).toBe(2);
    expect(s.timerRunning).toBe(true);
    expect(s.clueTimedOutTeamIds).toEqual([s.teams[0].id]);
    expect(s.turnNotice).toContain('Team 2');

    // Timeout Team 2 -> passes to Team 3
    s = tickTimer(s);
    s = tickTimer(s);
    expect(s.activeTeamIndex).toBe(2);
    expect(s.timerRemaining).toBe(2);
    expect(s.timerRunning).toBe(true);

    // Timeout Team 3 -> all teams timed out, timer stops
    s = tickTimer(s);
    s = tickTimer(s);
    expect(s.timerRemaining).toBe(0);
    expect(s.timerRunning).toBe(false);
    expect(s.turnNotice).toContain('all teams');
  });

  it('handles manual turn passing and scoring turn transitions', () => {
    const game = createStarterGame();
    let s = createSession(game);
    s = selectClue(s, 'round1', 0, 0);

    // Wrong answer deducts points and passes to Team 2 with reset timer
    s = adjustScore(s, s.teams[0].id, -200, 'Incorrect');
    expect(s.activeTeamIndex).toBe(1);
    expect(s.timerRunning).toBe(true);
    expect(s.timerRemaining).toBe(s.timerDuration);

    // Manual pass moves to Team 3
    s = advanceToNextTeamForClue(s, 'manual');
    expect(s.activeTeamIndex).toBe(2);

    // Correct answer awards points, stops timer, and gives control to Team 3
    s = adjustScore(s, s.teams[2].id, 200, 'Correct');
    expect(s.timerRunning).toBe(false);
    expect(s.activeTeamIndex).toBe(2);

    s = setActiveTeam(s, 0);
    expect(s.activeTeamIndex).toBe(0);
  });

  it('tracks scoring, negative balances, and undo history accurately', () => {
    const game = createStarterGame();
    let s = createSession(game);
    const t1 = s.teams[0].id;
    const t2 = s.teams[1].id;

    s = adjustScore(s, t1, 600, 'Correct');
    s = adjustScore(s, t2, -400, 'Wrong');
    expect(s.teams[0].score).toBe(600);
    expect(s.teams[1].score).toBe(-400);
    expect(formatScore(s.teams[1].score)).toBe('-$400');

    s = undoLastScore(s);
    expect(s.teams[1].score).toBe(0);
    expect(s.teams[0].score).toBe(600);

    s = undoLastScore(s);
    expect(s.teams[0].score).toBe(0);
  });

  it('handles teams (2-6), round switching, Daily Double wager, timer, and reset', () => {
    const game = createStarterGame();
    game.round1.categories[0].clues[0].dailyDouble = true;
    let s = createSession(game);

    s = addTeam(s, 'Team 4');
    expect(s.teams).toHaveLength(4);
    s = removeTeam(s, s.teams[3].id);
    expect(s.teams).toHaveLength(3);

    s = selectClue(s, 'round1', 0, 0);
    expect(s.dailyDoubleRevealed).toBe(false);
    expect(s.timerRunning).toBe(false);
    s = setDailyDoubleWager(s, 1500);
    expect(getActiveClueValue(s)).toBe(1500);

    s = toggleTimer(s);
    expect(s.timerRunning).toBe(true);
    s = tickTimer(s);
    expect(s.timerRemaining).toBe(s.timerDuration - 1);

    s = switchRound(s, 'round2');
    expect(s.currentRound).toBe('round2');
    expect(s.activeClue).toBeNull();

    // Final jeopardy stays blocked when disabled
    const blockedFinal = switchRound(s, 'final');
    expect(blockedFinal.currentRound).toBe('round2');

    s = adjustScore(s, s.teams[0].id, 1000);
    s = resetBoard(s, true);
    expect(s.currentRound).toBe('round1');
    expect(s.teams[0].score).toBe(0);
    expect(s.answeredClueIds).toHaveLength(0);
  });
});

describe('media utilities', () => {
  it('extracts YouTube IDs and rejects unsafe schemes', () => {
    expect(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345');

    const yt = sanitizeMediaUrl('youtube', 'https://youtu.be/dQw4w9WgXcQ');
    expect(yt.valid).toBe(true);
    expect(yt.media?.url).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');

    const unsafe = sanitizeMediaUrl('image', 'javascript:alert(1)');
    expect(unsafe.valid).toBe(false);

    const dataImg = sanitizeMediaUrl('image', 'data:image/png;base64,AAAA');
    expect(dataImg.valid).toBe(true);
  });
});

describe('serialization (JSON & CSV)', () => {
  it('round-trips a game through JSON export and import', () => {
    const starter = createStarterGame();
    const json = exportGameToJson(starter);
    const imported = importGameFromJson(json);

    expect(imported.ok).toBe(true);
    expect(imported.game?.title).toBe(starter.title);
    expect(imported.game?.round1.categories).toHaveLength(6);
    expect(imported.game?.round2.categories).toHaveLength(6);
    expect(imported.game?.round1.categories[5].clues[1].media?.type).toBe('image');
    expect(imported.game?.round2.categories[4].clues[1].media?.type).toBe('image');
  });

  it('parses RFC 4180 CSV with quotes, commas, and newlines', () => {
    const csv = '\uFEFFround,category,row,value,clue,answer,quote,mediaType,mediaUrl,dailyDouble\r\n1,"ARTS, LIT",1,200,"Line 1\nLine 2","What is ""Hamlet""?",,, ,false';
    const rows = parseCsvRows(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1][1]).toBe('ARTS, LIT');
    expect(rows[1][4]).toBe('Line 1\nLine 2');
    expect(rows[1][5]).toBe('What is "Hamlet"?');
  });

  it('round-trips a game through CSV export and import', () => {
    const starter = createStarterGame();
    const csv = exportGameToCsv(starter);
    const imported = importGameFromCsv(csv, 'CSV Roundtrip');

    expect(imported.ok).toBe(true);
    expect(imported.game?.title).toBe('CSV Roundtrip');
    expect(imported.game?.round1.categories).toHaveLength(6);
    expect(imported.game?.round2.categories).toHaveLength(6);
    expect(imported.game?.round1.categories[0].clues[0].answer).toBe(
      'immortality; eternal life (Moses 1:39)'
    );
    expect(imported.game?.round1.categories[5].clues[1].media?.type).toBe('image');
  });

  it('generates a valid blank CSV template', () => {
    const template = generateBlankCsvTemplate();
    const imported = importGameFromCsv(template, 'From Template');
    expect(imported.ok).toBe(true);
    expect(imported.game?.round1.categories[0].title).toBe('SAMPLE SCIENCE');
  });
});
