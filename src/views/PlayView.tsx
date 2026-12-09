import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Monitor,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BoardGrid } from '../components/BoardGrid';
import { ClueStage } from '../components/ClueStage';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Scoreboard } from '../components/Scoreboard';
import { ShortcutsDialog } from '../components/ShortcutsDialog';
import {
  addTeam,
  adjustScore,
  advanceToNextTeamForClue,
  closeClue,
  formatScore,
  getActiveClueObject,
  getActiveClueValue,
  removeTeam,
  renameTeam,
  resetBoard,
  resetTimer,
  revealAnswer,
  revealDailyDoubleClue,
  selectClue,
  setActiveTeam,
  setDailyDoubleWager,
  setFinalRevealed,
  setTeamScore,
  setTimerDuration,
  switchRound,
  tickTimer,
  toggleClueAnswered,
  toggleTimer,
  undoLastScore,
} from '../lib/gameReducer';
import { shouldPlayThinkMusic, soundEngine } from '../lib/sound';
import { loadAudioPrefs, saveAudioPrefs, saveLiveSession } from '../lib/storage';
import {
  createSyncChannel,
  openProjectorWindow,
  postSyncMessage,
  type SyncMessage,
} from '../lib/sync';
import type { AudioPrefs, LiveSessionState, RoundKey, SoundCue } from '../types/game';

interface PlayViewProps {
  session: LiveSessionState;
  initialSubMode: 'single' | 'host';
  onSessionChange: (next: LiveSessionState) => void;
  onBackToLibrary: () => void;
  onEditGame: (gameId: string) => void;
}

export function PlayView({
  session,
  initialSubMode,
  onSessionChange,
  onBackToLibrary,
  onEditGame,
}: PlayViewProps) {
  const [subMode, setSubMode] = useState<'single' | 'host'>(initialSubMode);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => loadAudioPrefs());
  const [projectorLastSeen, setProjectorLastSeen] = useState<number>(0);
  const [projectorConnected, setProjectorConnected] = useState(false);
  const [popupBlockedUrl, setPopupBlockedUrl] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [editingTeamScoreId, setEditingTeamScoreId] = useState<string | null>(null);
  const [manualScoreDraft, setManualScoreDraft] = useState('');

  const channelRef = useRef<BroadcastChannel | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const audioPrefsRef = useRef(audioPrefs);
  audioPrefsRef.current = audioPrefs;

  const playCue = useCallback((cue: SoundCue) => {
    const prefs = audioPrefsRef.current;
    soundEngine.setMuted(prefs.muted);
    soundEngine.setVolume(prefs.volume);
    if (prefs.target === 'host') {
      soundEngine.play(cue);
    } else {
      postSyncMessage(channelRef.current, {
        type: 'SOUND_CUE',
        cue,
        timestamp: Date.now(),
      });
    }
  }, []);

  const commitSession = useCallback(
    (next: LiveSessionState) => {
      onSessionChange(next);
      saveLiveSession(next);
      postSyncMessage(channelRef.current, { type: 'STATE_SYNC', payload: next });
    },
    [onSessionChange]
  );

  // Sync audio prefs to sound engine, localStorage, and Projector window
  useEffect(() => {
    soundEngine.setMuted(audioPrefs.muted);
    soundEngine.setVolume(audioPrefs.volume);
    saveAudioPrefs(audioPrefs);
    postSyncMessage(channelRef.current, {
      type: 'AUDIO_PREFS_SYNC',
      payload: audioPrefs,
    });
  }, [audioPrefs]);

  // Declaratively run or stop classic Jeopardy Think! music on Host
  const thinkMusicDesired =
    shouldPlayThinkMusic(session) &&
    audioPrefs.thinkMusicEnabled &&
    !audioPrefs.muted;

  useEffect(() => {
    if (thinkMusicDesired && audioPrefs.target === 'host') {
      soundEngine.startThinkMusic();
    } else {
      soundEngine.stopThinkMusic();
    }
  }, [thinkMusicDesired, audioPrefs.target]);

  useEffect(() => {
    return () => {
      soundEngine.stopThinkMusic();
    };
  }, []);

  // Setup BroadcastChannel and initial sync
  useEffect(() => {
    const ch = createSyncChannel();
    channelRef.current = ch;

    if (ch) {
      ch.onmessage = (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'PROJECTOR_HELLO') {
          setProjectorLastSeen(Date.now());
          setProjectorConnected(true);
          postSyncMessage(ch, { type: 'STATE_SYNC', payload: sessionRef.current });
          postSyncMessage(ch, { type: 'AUDIO_PREFS_SYNC', payload: audioPrefsRef.current });
        }
      };
    }

    saveLiveSession(sessionRef.current);
    postSyncMessage(ch, { type: 'STATE_SYNC', payload: sessionRef.current });
    postSyncMessage(ch, { type: 'AUDIO_PREFS_SYNC', payload: audioPrefsRef.current });
    postSyncMessage(ch, { type: 'HOST_PING', timestamp: Date.now() });

    return () => {
      ch?.close();
      channelRef.current = null;
    };
  }, []);

  // Expire projector connection badge if no heartbeat for 5s
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (projectorLastSeen > 0 && Date.now() - projectorLastSeen > 5000) {
        setProjectorConnected(false);
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [projectorLastSeen]);

  // Countdown timer loop with automatic turn passing on expiration
  useEffect(() => {
    if (!session.timerRunning) return;
    const interval = window.setInterval(() => {
      const curr = sessionRef.current;
      if (!curr.timerRunning) return;
      const next = tickTimer(curr);
      const timedOut = next.clueTimedOutTeamIds.length > curr.clueTimedOutTeamIds.length;
      if (timedOut) {
        playCue('timesUp');
      } else if (!audioPrefsRef.current.thinkMusicEnabled && next.timerRemaining <= 5 && next.timerRemaining > 0) {
        playCue('timerTick');
      }
      commitSession(next);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [session.timerRunning, commitSession, playCue]);

  const handleSelectClue = useCallback(
    (categoryIndex: number, clueIndex: number) => {
      soundEngine.unlock();
      const round = sessionRef.current.currentRound === 'round2' ? 'round2' : 'round1';
      const next = selectClue(sessionRef.current, round, categoryIndex, clueIndex);
      const clue = getActiveClueObject(next);
      playCue(clue?.dailyDouble ? 'dailyDouble' : 'clueSelect');
      commitSession(next);
    },
    [commitSession, playCue]
  );

  const handleRevealAnswer = useCallback(
    (revealed: boolean) => {
      soundEngine.unlock();
      commitSession(revealAnswer(sessionRef.current, revealed));
    },
    [commitSession]
  );

  const handleCloseClue = useCallback(
    (markAnswered: boolean) => {
      soundEngine.unlock();
      commitSession(closeClue(sessionRef.current, markAnswered));
    },
    [commitSession]
  );

  const handleNextTeam = useCallback(() => {
    soundEngine.unlock();
    commitSession(advanceToNextTeamForClue(sessionRef.current, 'manual'));
  }, [commitSession]);

  const handleAdjustScore = useCallback(
    (teamId: string, delta: number) => {
      soundEngine.unlock();
      playCue(delta >= 0 ? 'correct' : 'wrong');
      commitSession(
        adjustScore(
          sessionRef.current,
          teamId,
          delta,
          delta >= 0 ? 'Correct answer' : 'Incorrect answer'
        )
      );
    },
    [commitSession, playCue]
  );

  const handleLaunchProjector = () => {
    soundEngine.unlock();
    const res = openProjectorWindow();
    if (res.opened) {
      setPopupBlockedUrl(null);
      setSubMode('host');
      postSyncMessage(channelRef.current, { type: 'STATE_SYNC', payload: session });
      postSyncMessage(channelRef.current, { type: 'AUDIO_PREFS_SYNC', payload: audioPrefs });
    } else {
      setPopupBlockedUrl(res.url);
    }
  };

  // Host keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const curr = sessionRef.current;
      const key = e.key.toLowerCase();

      if (e.key === ' ' && curr.activeClue) {
        e.preventDefault();
        handleRevealAnswer(!curr.answerRevealed);
        return;
      }
      if (e.key === 'Escape' && curr.activeClue) {
        e.preventDefault();
        handleCloseClue(true);
        return;
      }
      if (key === 't' && curr.activeClue) {
        e.preventDefault();
        commitSession(toggleTimer(curr));
        return;
      }
      if (key === 'n' && curr.activeClue && !curr.answerRevealed) {
        e.preventDefault();
        handleNextTeam();
        return;
      }
      if (key === 'z' && curr.scoreHistory.length > 0) {
        e.preventDefault();
        commitSession(undoLastScore(curr));
        return;
      }
      if (key === 'm') {
        e.preventDefault();
        setAudioPrefs((prev) => ({ ...prev, muted: !prev.muted }));
        return;
      }

      if (/^[1-6]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const team = curr.teams[idx];
        if (!team) return;
        e.preventDefault();
        const val =
          getActiveClueValue(curr) || (curr.currentRound === 'round2' ? 400 : 200);
        handleAdjustScore(team.id, e.shiftKey ? -val : val);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commitSession, handleAdjustScore, handleCloseClue, handleNextTeam, handleRevealAnswer]);

  const activeClue = getActiveClueObject(session);
  const activeValue = getActiveClueValue(session);
  const currentBoard =
    session.currentRound === 'round2' ? session.game.round2 : session.game.round1;
  const activeCategory =
    session.activeClue && activeClue
      ? (session.activeClue.round === 'round1'
          ? session.game.round1
          : session.game.round2
        ).categories[session.activeClue.categoryIndex]
      : null;

  const handleRoundSwitch = (round: RoundKey) => {
    soundEngine.unlock();
    playCue('boardFill');
    commitSession(switchRound(session, round));
  };

  return (
    <div className={`play-shell ${subMode === 'single' ? 'play-shell--single' : ''}`}>
      <header className="studio-topbar">
        <div className="studio-topbar-group">
          <button type="button" className="btn btn-sm" onClick={onBackToLibrary}>
            <ArrowLeft size={15} />
            Library
          </button>
          <span className="studio-title-pill" title={session.game.title}>
            {session.game.title}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onEditGame(session.game.id)}
            title="Edit this board"
          >
            <Pencil size={14} />
            Edit Board
          </button>
        </div>

        <div className="studio-topbar-group">
          <div className="segmented" role="group" aria-label="Round selector">
            <button
              type="button"
              aria-pressed={session.currentRound === 'round1'}
              onClick={() => handleRoundSwitch('round1')}
            >
              Round 1
            </button>
            <button
              type="button"
              aria-pressed={session.currentRound === 'round2'}
              onClick={() => handleRoundSwitch('round2')}
            >
              Round 2 (Double)
            </button>
            {session.game.finalJeopardy.enabled && (
              <button
                type="button"
                aria-pressed={session.currentRound === 'final'}
                onClick={() => handleRoundSwitch('final')}
              >
                Final
              </button>
            )}
          </div>

          <div className="segmented" role="group" aria-label="View mode">
            <button
              type="button"
              aria-pressed={subMode === 'single'}
              onClick={() => setSubMode('single')}
            >
              Single Screen
            </button>
            <button
              type="button"
              aria-pressed={subMode === 'host'}
              onClick={() => setSubMode('host')}
            >
              Host Controller
            </button>
          </div>
        </div>

        <div className="studio-topbar-group">
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={handleLaunchProjector}
          >
            <Monitor size={15} />
            Launch Projector
          </button>

          <span
            className={`projector-status-badge ${
              projectorConnected ? 'projector-status-badge--live' : ''
            }`}
            title="Dual-window BroadcastChannel status"
          >
            <span className="status-dot" />
            {projectorConnected ? 'Projector Live' : 'Projector Off'}
          </span>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.8rem',
              color: 'var(--studio-muted)',
            }}
            title="Countdown timer per team"
          >
            <Clock size={14} color="var(--j-gold)" />
            <select
              aria-label="Question timer duration"
              value={session.timerDuration}
              onChange={(e) =>
                commitSession(setTimerDuration(session, Number(e.target.value)))
              }
              style={{
                background: '#080d22',
                border: '1px solid var(--studio-border)',
                borderRadius: 6,
                padding: '0.24rem 0.45rem',
                fontSize: '0.8rem',
              }}
            >
              <option value={10}>10s</option>
              <option value={15}>15s</option>
              <option value={20}>20s</option>
              <option value={30}>30s</option>
              <option value={45}>45s</option>
            </select>
          </label>

          <button
            type="button"
            className={`btn btn-sm ${audioPrefs.thinkMusicEnabled ? 'btn-blue' : ''}`}
            aria-pressed={audioPrefs.thinkMusicEnabled}
            onClick={() => {
              soundEngine.unlock();
              setAudioPrefs((p) => ({ ...p, thinkMusicEnabled: !p.thinkMusicEnabled }));
            }}
            title="Toggle automatic Jeopardy Think! music when a clue opens"
          >
            <Music size={14} />
            Music {audioPrefs.thinkMusicEnabled ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setAudioPrefs((p) => ({ ...p, muted: !p.muted }))}
            title={audioPrefs.muted ? 'Unmute (M)' : 'Mute (M)'}
            aria-label={audioPrefs.muted ? 'Unmute sound' : 'Mute sound'}
          >
            {audioPrefs.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audioPrefs.volume}
            aria-label="Sound effects and music volume"
            className="audio-range"
            onChange={(e) =>
              setAudioPrefs((p) => ({ ...p, volume: Number(e.target.value), muted: false }))
            }
          />

          <button
            type="button"
            className="btn btn-sm"
            disabled={session.scoreHistory.length === 0}
            onClick={() => commitSession(undoLastScore(session))}
            title="Undo last score (Z)"
          >
            <Undo2 size={15} />
            Undo
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setConfirmResetOpen(true)}
            title="Reset board and scores"
          >
            <RotateCcw size={15} />
            Reset
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShortcutsOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts"
          >
            <HelpCircle size={15} />
          </button>
        </div>
      </header>

      {popupBlockedUrl && (
        <div className="popup-fallback-banner" role="status">
          <span>
            Your browser blocked the popup window. Open the Projector view manually in a new tab/window:
          </span>
          <a
            href={popupBlockedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-gold btn-sm"
            onClick={() => {
              setPopupBlockedUrl(null);
              setSubMode('host');
            }}
          >
            <ExternalLink size={14} />
            Open Projector Tab
          </a>
        </div>
      )}

      {subMode === 'single' ? (
        <main
          className="tv-stage tv-stage--single"
          onClick={() => soundEngine.unlock()}
        >
          <div className="tv-board-shell">
            {session.currentRound === 'final' ? (
              <section className="final-stage">
                <div className="final-stage-badge">Final Jeopardy!</div>
                <div className="final-stage-category">{session.game.finalJeopardy.category}</div>
                <p className="clue-stage-text">
                  {session.game.finalJeopardy.clue || 'No Final Jeopardy clue entered.'}
                </p>
                {session.finalRevealed && (
                  <div className="clue-stage-answer-box">
                    <span className="clue-stage-answer-label">Correct Response</span>
                    <p className="clue-stage-answer-text">
                      {session.game.finalJeopardy.answer || 'No answer entered'}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => commitSession(setFinalRevealed(session, !session.finalRevealed))}
                >
                  {session.finalRevealed ? 'Hide Answer' : 'Reveal Final Answer'}
                </button>
              </section>
            ) : (
              <BoardGrid
                board={currentBoard}
                answeredClueIds={session.answeredClueIds}
                interactive={true}
                showMediaBadges={true}
                onSelectClue={handleSelectClue}
              />
            )}

            {activeClue && activeCategory && session.currentRound !== 'final' && (
              <ClueStage
                categoryTitle={activeCategory.title}
                clue={activeClue}
                displayValue={activeValue}
                answerRevealed={session.answerRevealed}
                dailyDoubleRevealed={session.dailyDoubleRevealed}
                dailyDoubleWager={session.dailyDoubleWager}
                timerDuration={session.timerDuration}
                timerRemaining={session.timerRemaining}
                timerRunning={session.timerRunning}
                thinkMusicActive={thinkMusicDesired}
                teams={session.teams}
                activeTeamIndex={session.activeTeamIndex}
                clueTimedOutTeamIds={session.clueTimedOutTeamIds}
                turnNotice={session.turnNotice}
                interactive={true}
                onRevealAnswer={() => handleRevealAnswer(true)}
                onHideAnswer={() => handleRevealAnswer(false)}
                onClose={handleCloseClue}
                onToggleTimer={() => commitSession(toggleTimer(session))}
                onResetTimer={() => commitSession(resetTimer(session))}
                onNextTeam={handleNextTeam}
                onAdjustScore={handleAdjustScore}
                onSetDailyDoubleWager={(w) => commitSession(setDailyDoubleWager(session, w))}
                onRevealDailyDouble={() => commitSession(revealDailyDoubleClue(session))}
              />
            )}
          </div>

          <Scoreboard
            teams={session.teams}
            activeTeamIndex={session.activeTeamIndex}
            stepAmount={activeValue || (session.currentRound === 'round2' ? 400 : 200)}
            interactive={true}
            onAdjustScore={handleAdjustScore}
            onSelectActiveTeam={(idx) => commitSession(setActiveTeam(session, idx))}
          />
        </main>
      ) : (
        <main className="host-workspace" onClick={() => soundEngine.unlock()}>
          <section className="host-panel">
            <div className="host-panel-head">
              <h2>
                {session.currentRound === 'round2'
                  ? 'Round 2: Double Jeopardy!'
                  : session.currentRound === 'final'
                    ? 'Final Jeopardy!'
                    : 'Round 1: Jeopardy!'}
              </h2>
              <span style={{ fontSize: '0.82rem', color: 'var(--studio-muted)' }}>
                Click any tile to project it — Think! music &amp; timer start automatically
              </span>
            </div>

            {session.currentRound === 'final' ? (
              <div className="inspector-card">
                <div style={{ fontWeight: 700, color: 'var(--j-gold)' }}>
                  Category: {session.game.finalJeopardy.category}
                </div>
                <p style={{ margin: 0 }}>{session.game.finalJeopardy.clue || 'No clue entered.'}</p>
                <div className="inspector-answer-box">
                  <strong>Host-Only Answer</strong>
                  <p>{session.game.finalJeopardy.answer || 'No answer entered'}</p>
                </div>
                <div>
                  <button
                    type="button"
                    className="btn btn-gold"
                    onClick={() =>
                      commitSession(setFinalRevealed(session, !session.finalRevealed))
                    }
                  >
                    {session.finalRevealed
                      ? 'Hide Answer on Projector'
                      : 'Reveal Answer on Projector'}
                  </button>
                </div>
              </div>
            ) : (
              <div
                className="host-board-grid"
                style={
                  {
                    '--cols': Math.max(1, currentBoard.categories.length),
                  } as React.CSSProperties
                }
              >
                {currentBoard.categories.map((cat) => (
                  <div key={cat.id} className="host-cat-header" title={cat.title}>
                    {cat.title}
                  </div>
                ))}

                {Array.from(
                  { length: currentBoard.categories[0]?.clues.length ?? 5 },
                  (_, rowIndex) =>
                    currentBoard.categories.map((cat, colIndex) => {
                      const clue = cat.clues[rowIndex];
                      if (!clue) return <div key={`${cat.id}-${rowIndex}`} />;
                      const isUsed = session.answeredClueIds.includes(clue.id);
                      const isActive = session.activeClue?.clueId === clue.id;
                      const hasContent = Boolean(clue.clue.trim() || clue.media?.url);

                      return (
                        <button
                          key={clue.id}
                          type="button"
                          disabled={!hasContent}
                          className={`host-tile-btn ${isUsed ? 'host-tile-btn--used' : ''} ${
                            isActive ? 'host-tile-btn--active' : ''
                          }`}
                          onClick={() => handleSelectClue(colIndex, rowIndex)}
                          title={clue.clue || 'Empty clue'}
                        >
                          <span className="host-tile-val">
                            ${clue.value}
                            {clue.dailyDouble ? ' ★' : ''}
                          </span>
                          <span className="host-tile-snippet">
                            {clue.clue || 'Empty'}
                          </span>
                        </button>
                      );
                    })
                )}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.65rem',
                paddingTop: '0.4rem',
                borderTop: '1px solid var(--studio-border)',
              }}
            >
              <div className="soundboard-row">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => playCue('correct')}
                >
                  Correct Ding
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => playCue('wrong')}
                >
                  Wrong Buzzer
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => playCue('timesUp')}
                >
                  Time’s Up
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => playCue('boardFill')}
                >
                  Board Chime
                </button>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  fontSize: '0.8rem',
                  color: 'var(--studio-muted)',
                }}
              >
                Audio plays on:
                <select
                  value={audioPrefs.target}
                  onChange={(e) =>
                    setAudioPrefs((p) => ({
                      ...p,
                      target: e.target.value === 'projector' ? 'projector' : 'host',
                    }))
                  }
                  style={{
                    background: '#080d22',
                    border: '1px solid var(--studio-border)',
                    borderRadius: 6,
                    padding: '0.2rem 0.45rem',
                  }}
                >
                  <option value="host">Host Device</option>
                  <option value="projector">Projector Window</option>
                </select>
              </label>
            </div>
          </section>

          <aside style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <section className="host-panel">
              <div className="host-panel-head">
                <h2>Active Clue Inspector</h2>
                <span className="clue-stage-turn-badge">
                  Up now:{' '}
                  <strong>{session.teams[session.activeTeamIndex]?.name ?? 'Team 1'}</strong>
                </span>
              </div>

              {activeClue && activeCategory ? (
                <div className="inspector-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: '#dbeafe' }}>
                      {activeCategory.title} •{' '}
                      <span style={{ color: 'var(--j-gold)' }}>{formatScore(activeValue)}</span>
                    </span>
                    <span
                      className={`clue-stage-timer-pill ${
                        session.timerRemaining <= 5 ? 'clue-stage-timer-pill--low' : ''
                      }`}
                    >
                      {session.timerRemaining}s
                    </span>
                  </div>

                  {session.turnNotice && (
                    <div className="clue-stage-turn-notice" role="status">
                      {session.turnNotice}
                    </div>
                  )}

                  {activeClue.dailyDouble && !session.dailyDoubleRevealed && (
                    <div
                      style={{
                        padding: '0.65rem',
                        borderRadius: 8,
                        background: 'rgba(255,204,0,0.1)',
                        border: '1px solid var(--j-gold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--j-gold)' }}>
                        <Sparkles size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                        Daily Double Wager
                      </span>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={session.dailyDoubleWager ?? activeClue.value}
                          onChange={(e) =>
                            commitSession(setDailyDoubleWager(session, Number(e.target.value)))
                          }
                          style={{
                            width: 96,
                            padding: '0.3rem 0.5rem',
                            borderRadius: 6,
                            background: '#050816',
                            border: '1px solid var(--j-gold)',
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-gold btn-sm"
                          onClick={() => commitSession(revealDailyDoubleClue(session))}
                        >
                          Show Clue
                        </button>
                      </div>
                    </div>
                  )}

                  {activeClue.quote && (
                    <blockquote style={{ margin: 0, fontStyle: 'italic', color: '#fde68a' }}>
                      {activeClue.quote}
                    </blockquote>
                  )}

                  <p style={{ margin: 0, fontSize: '0.98rem', lineHeight: 1.45 }}>
                    {activeClue.clue}
                  </p>

                  {activeClue.media && activeClue.media.type === 'image' && (
                    <img
                      src={activeClue.media.url}
                      alt={activeClue.media.alt || 'Clue preview'}
                      style={{
                        maxHeight: 110,
                        objectFit: 'contain',
                        borderRadius: 6,
                        background: '#020412',
                      }}
                    />
                  )}

                  <div className="inspector-answer-box">
                    <strong>Host-Only Correct Response</strong>
                    <p>{activeClue.answer || 'No answer entered'}</p>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => handleRevealAnswer(!session.answerRevealed)}
                    >
                      {session.answerRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                      {session.answerRevealed ? 'Hide on Projector' : 'Reveal on Projector (Space)'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => commitSession(toggleTimer(session))}
                    >
                      {session.timerRunning ? <Pause size={14} /> : <Play size={14} />}
                      {session.timerRunning ? 'Pause' : 'Start Timer'} (T)
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => commitSession(resetTimer(session))}
                      title="Reset timer"
                    >
                      <RotateCcw size={14} />
                    </button>

                    {!session.answerRevealed && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={handleNextTeam}
                        title="Pass turn to next team & reset timer (N)"
                      >
                        <SkipForward size={14} />
                        Next Team (N)
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-blue btn-sm"
                      onClick={() => handleCloseClue(true)}
                    >
                      <X size={14} />
                      Close & Mark Used (Esc)
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleCloseClue(false)}
                    >
                      Leave Unanswered
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: '1.1rem',
                    borderRadius: 10,
                    background: '#09102b',
                    border: '1px dashed var(--studio-border)',
                    color: 'var(--studio-muted)',
                    fontSize: '0.9rem',
                  }}
                >
                  Select any clue tile on the left to project it. Remember to click{' '}
                  <strong style={{ color: 'var(--j-gold)' }}>Launch Projector</strong> to open the
                  audience display window (or switch to <strong>Single Screen</strong>).
                </div>
              )}

              {activeClue && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => commitSession(toggleClueAnswered(session, activeClue.id))}
                >
                  {session.answeredClueIds.includes(activeClue.id)
                    ? 'Unmark Clue Used'
                    : 'Mark Clue Used'}
                </button>
              )}
            </section>

            <section className="host-panel">
              <div className="host-panel-head">
                <h2>Teams & Scoring</h2>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={session.teams.length >= 6}
                  onClick={() => commitSession(addTeam(session))}
                >
                  <Plus size={14} />
                  Add Team
                </button>
              </div>

              <div className="host-teams-list">
                {session.teams.map((team, idx) => {
                  const step =
                    activeValue || (session.currentRound === 'round2' ? 400 : 200);
                  const isEditingScore = editingTeamScoreId === team.id;
                  const isActiveTeam = idx === session.activeTeamIndex;

                  return (
                    <div
                      key={team.id}
                      className={`host-team-row ${isActiveTeam ? 'host-team-row--active' : ''}`}
                    >
                      <div className="host-team-name">
                        <button
                          type="button"
                          className={`team-hotkey ${isActiveTeam ? 'team-hotkey--active' : ''}`}
                          onClick={() => commitSession(setActiveTeam(session, idx))}
                          title={`Click to set ${team.name} as active turn (Shortcut ${idx + 1} awards)`}
                        >
                          {idx + 1}
                        </button>
                        <input
                          type="text"
                          aria-label={`Team ${idx + 1} name`}
                          value={team.name}
                          onChange={(e) => commitSession(renameTeam(session, team.id, e.target.value))}
                        />
                      </div>

                      {isEditingScore ? (
                        <form
                          style={{ display: 'inline-flex', gap: '0.25rem' }}
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitSession(setTeamScore(session, team.id, Number(manualScoreDraft)));
                            setEditingTeamScoreId(null);
                          }}
                        >
                          <input
                            type="number"
                            autoFocus
                            value={manualScoreDraft}
                            onChange={(e) => setManualScoreDraft(e.target.value)}
                            style={{
                              width: 82,
                              padding: '0.22rem 0.4rem',
                              borderRadius: 6,
                              background: '#050816',
                              border: '1px solid var(--j-gold)',
                            }}
                          />
                          <button type="submit" className="btn btn-gold btn-sm" aria-label="Save score">
                            <Check size={14} />
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className={`host-team-score-btn ${
                            team.score < 0 ? 'host-team-score-btn--neg' : ''
                          }`}
                          onClick={() => {
                            setEditingTeamScoreId(team.id);
                            setManualScoreDraft(String(team.score));
                          }}
                          title="Click to type exact score"
                        >
                          {formatScore(team.score)}
                        </button>
                      )}

                      <div style={{ display: 'inline-flex', gap: '0.3rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="podium-step-btn podium-step-btn--plus"
                          onClick={() => handleAdjustScore(team.id, step)}
                          title={`Award $${step} (Key ${idx + 1})`}
                        >
                          +${step}
                        </button>
                        <button
                          type="button"
                          className="podium-step-btn podium-step-btn--minus"
                          onClick={() => handleAdjustScore(team.id, -step)}
                          title={`Deduct $${step} (Shift+${idx + 1})`}
                        >
                          -${step}
                        </button>
                        {session.teams.length > 2 && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => commitSession(removeTeam(session, team.id))}
                            aria-label={`Remove ${team.name}`}
                            title="Remove team"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </main>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Game Board?"
        message="This will clear all answered clues, return to Round 1, and reset every team's score to $0."
        confirmLabel="Reset Board & Scores"
        danger={true}
        onConfirm={() => {
          setConfirmResetOpen(false);
          commitSession(resetBoard(session, true));
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
