import type {
  ActiveClueRef,
  Clue,
  JeopardyGame,
  LiveSessionState,
  RoundKey,
  ScoreAction,
  Team,
} from '../types/game';

export const DEFAULT_TIMER_SECONDS = 20;

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createTeamsFromNames(names: string[]): Team[] {
  const clean = names
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 6);
  const finalNames = clean.length >= 2 ? clean : ['Team 1', 'Team 2', 'Team 3'];
  return finalNames.map((name, idx) => ({
    id: `team-${idx + 1}-${makeId('t')}`,
    name,
    score: 0,
  }));
}

export function createSession(game: JeopardyGame, existingTeams?: Team[]): LiveSessionState {
  const teams =
    existingTeams && existingTeams.length >= 2
      ? existingTeams.map((t) => ({ ...t, score: 0 }))
      : createTeamsFromNames(game.defaultTeams);

  return {
    sessionId: makeId('sess'),
    game,
    currentRound: 'round1',
    answeredClueIds: [],
    activeClue: null,
    answerRevealed: false,
    dailyDoubleWager: null,
    dailyDoubleRevealed: false,
    finalRevealed: false,
    teams,
    activeTeamIndex: 0,
    clueTimedOutTeamIds: [],
    turnNotice: null,
    scoreHistory: [],
    timerDuration: DEFAULT_TIMER_SECONDS,
    timerRemaining: DEFAULT_TIMER_SECONDS,
    timerRunning: false,
    lastUpdated: Date.now(),
  };
}

export function getActiveClueObject(state: LiveSessionState): Clue | null {
  if (!state.activeClue) return null;
  const board = state.activeClue.round === 'round1' ? state.game.round1 : state.game.round2;
  const cat = board.categories[state.activeClue.categoryIndex];
  if (!cat) return null;
  return cat.clues[state.activeClue.clueIndex] ?? null;
}

export function getActiveClueValue(state: LiveSessionState): number {
  const clue = getActiveClueObject(state);
  if (!clue) return 0;
  if (clue.dailyDouble && state.dailyDoubleWager !== null) {
    return state.dailyDoubleWager;
  }
  return clue.value;
}

export function setActiveTeam(state: LiveSessionState, teamIndex: number): LiveSessionState {
  if (state.teams.length === 0) return state;
  const safeIndex = Math.max(0, Math.min(state.teams.length - 1, Math.round(teamIndex)));
  return {
    ...state,
    activeTeamIndex: safeIndex,
    turnNotice: null,
    lastUpdated: Date.now(),
  };
}

function findNextEligibleTeamIndex(
  teams: Team[],
  currentIndex: number,
  excludedTeamIds: string[]
): number | null {
  if (teams.length === 0) return null;
  for (let offset = 1; offset <= teams.length; offset += 1) {
    const idx = (currentIndex + offset) % teams.length;
    if (!excludedTeamIds.includes(teams[idx].id)) {
      return idx;
    }
  }
  return null;
}

export function advanceToNextTeamForClue(
  state: LiveSessionState,
  reason: 'timeout' | 'incorrect' | 'manual' = 'manual',
  actingTeamId?: string
): LiveSessionState {
  if (state.teams.length === 0) return state;

  const currentIdx = Math.max(0, Math.min(state.teams.length - 1, state.activeTeamIndex));
  const actorIdx = actingTeamId
    ? state.teams.findIndex((t) => t.id === actingTeamId)
    : currentIdx;
  const effectiveIdx = actorIdx >= 0 ? actorIdx : currentIdx;
  const actorTeam = state.teams[effectiveIdx];

  const excluded =
    actorTeam && !state.clueTimedOutTeamIds.includes(actorTeam.id)
      ? [...state.clueTimedOutTeamIds, actorTeam.id]
      : state.clueTimedOutTeamIds;

  const nextIdx = findNextEligibleTeamIndex(state.teams, effectiveIdx, excluded);
  if (nextIdx !== null) {
    const nextTeam = state.teams[nextIdx];
    const prefix =
      reason === 'timeout'
        ? `Time's up for ${actorTeam.name}!`
        : reason === 'incorrect'
          ? `${actorTeam.name} missed!`
          : `Turn passed from ${actorTeam.name}.`;

    return {
      ...state,
      activeTeamIndex: nextIdx,
      clueTimedOutTeamIds: excluded,
      timerRemaining: state.timerDuration,
      timerRunning: Boolean(state.activeClue && state.dailyDoubleRevealed && !state.answerRevealed),
      turnNotice: `${prefix} Up now: ${nextTeam.name}`,
      lastUpdated: Date.now(),
    };
  }

  return {
    ...state,
    activeTeamIndex: (effectiveIdx + 1) % state.teams.length,
    clueTimedOutTeamIds: excluded,
    timerRemaining: 0,
    timerRunning: false,
    turnNotice: "Time's up for all teams! Reveal the answer or close the clue.",
    lastUpdated: Date.now(),
  };
}

export function selectClue(
  state: LiveSessionState,
  round: 'round1' | 'round2',
  categoryIndex: number,
  clueIndex: number
): LiveSessionState {
  const board = round === 'round1' ? state.game.round1 : state.game.round2;
  const clue = board.categories[categoryIndex]?.clues[clueIndex];
  if (!clue) return state;

  const activeClue: ActiveClueRef = {
    round,
    categoryIndex,
    clueIndex,
    clueId: clue.id,
  };

  return {
    ...state,
    currentRound: round,
    activeClue,
    answerRevealed: false,
    dailyDoubleWager: clue.dailyDouble ? clue.value : null,
    dailyDoubleRevealed: !clue.dailyDouble,
    clueTimedOutTeamIds: [],
    turnNotice: null,
    timerRemaining: state.timerDuration,
    timerRunning: !clue.dailyDouble,
    lastUpdated: Date.now(),
  };
}

export function setDailyDoubleWager(
  state: LiveSessionState,
  wager: number
): LiveSessionState {
  const safeWager = Math.max(0, Math.round(Number.isFinite(wager) ? wager : 0));
  return {
    ...state,
    dailyDoubleWager: safeWager,
    lastUpdated: Date.now(),
  };
}

export function revealDailyDoubleClue(state: LiveSessionState): LiveSessionState {
  return {
    ...state,
    dailyDoubleRevealed: true,
    timerRemaining: state.timerDuration,
    timerRunning: true,
    lastUpdated: Date.now(),
  };
}

export function revealAnswer(
  state: LiveSessionState,
  revealed = true
): LiveSessionState {
  if (!state.activeClue) return state;
  return {
    ...state,
    answerRevealed: revealed,
    timerRunning: false,
    turnNotice: revealed ? null : state.turnNotice,
    lastUpdated: Date.now(),
  };
}

export function closeClue(
  state: LiveSessionState,
  markAnswered = true
): LiveSessionState {
  if (!state.activeClue) return state;
  const clueId = state.activeClue.clueId;
  const answeredClueIds =
    markAnswered && !state.answeredClueIds.includes(clueId)
      ? [...state.answeredClueIds, clueId]
      : state.answeredClueIds;

  return {
    ...state,
    activeClue: null,
    answerRevealed: false,
    dailyDoubleWager: null,
    dailyDoubleRevealed: false,
    clueTimedOutTeamIds: [],
    turnNotice: null,
    answeredClueIds,
    timerRunning: false,
    timerRemaining: state.timerDuration,
    lastUpdated: Date.now(),
  };
}

export function toggleClueAnswered(
  state: LiveSessionState,
  clueId: string
): LiveSessionState {
  const exists = state.answeredClueIds.includes(clueId);
  const answeredClueIds = exists
    ? state.answeredClueIds.filter((id) => id !== clueId)
    : [...state.answeredClueIds, clueId];
  return {
    ...state,
    answeredClueIds,
    lastUpdated: Date.now(),
  };
}

export function adjustScore(
  state: LiveSessionState,
  teamId: string,
  delta: number,
  reason = 'Score update'
): LiveSessionState {
  if (!Number.isFinite(delta) || delta === 0) return state;
  const teamIdx = state.teams.findIndex((t) => t.id === teamId);
  if (teamIdx < 0) return state;
  const team = state.teams[teamIdx];

  const previousScore = team.score;
  const newScore = previousScore + Math.round(delta);
  const action: ScoreAction = {
    id: makeId('act'),
    teamId: team.id,
    teamName: team.name,
    delta: Math.round(delta),
    previousScore,
    newScore,
    reason,
    timestamp: Date.now(),
  };

  let nextState: LiveSessionState = {
    ...state,
    teams: state.teams.map((t) => (t.id === teamId ? { ...t, score: newScore } : t)),
    scoreHistory: [...state.scoreHistory.slice(-49), action],
    lastUpdated: Date.now(),
  };

  if (state.activeClue && !state.answerRevealed) {
    if (delta > 0) {
      nextState = {
        ...nextState,
        activeTeamIndex: teamIdx,
        timerRunning: false,
        turnNotice: `${team.name} answered correctly!`,
      };
    } else if (delta < 0) {
      nextState = advanceToNextTeamForClue(nextState, 'incorrect', teamId);
    }
  }

  return nextState;
}

export function setTeamScore(
  state: LiveSessionState,
  teamId: string,
  score: number
): LiveSessionState {
  const team = state.teams.find((t) => t.id === teamId);
  if (!team || !Number.isFinite(score)) return state;
  const target = Math.round(score);
  const delta = target - team.score;
  if (delta === 0) return state;
  return adjustScore(state, teamId, delta, 'Manual edit');
}

export function undoLastScore(state: LiveSessionState): LiveSessionState {
  if (state.scoreHistory.length === 0) return state;
  const last = state.scoreHistory[state.scoreHistory.length - 1];
  return {
    ...state,
    teams: state.teams.map((t) =>
      t.id === last.teamId ? { ...t, score: last.previousScore } : t
    ),
    scoreHistory: state.scoreHistory.slice(0, -1),
    lastUpdated: Date.now(),
  };
}

export function renameTeam(
  state: LiveSessionState,
  teamId: string,
  name: string
): LiveSessionState {
  const trimmed = name.trim();
  if (!trimmed) return state;
  return {
    ...state,
    teams: state.teams.map((t) => (t.id === teamId ? { ...t, name: trimmed } : t)),
    lastUpdated: Date.now(),
  };
}

export function addTeam(state: LiveSessionState, name?: string): LiveSessionState {
  if (state.teams.length >= 6) return state;
  const nextIndex = state.teams.length + 1;
  const newTeam: Team = {
    id: `team-${nextIndex}-${makeId('t')}`,
    name: name?.trim() || `Team ${nextIndex}`,
    score: 0,
  };
  return {
    ...state,
    teams: [...state.teams, newTeam],
    lastUpdated: Date.now(),
  };
}

export function removeTeam(state: LiveSessionState, teamId: string): LiveSessionState {
  if (state.teams.length <= 2) return state;
  const nextTeams = state.teams.filter((t) => t.id !== teamId);
  return {
    ...state,
    teams: nextTeams,
    activeTeamIndex: Math.min(state.activeTeamIndex, nextTeams.length - 1),
    clueTimedOutTeamIds: state.clueTimedOutTeamIds.filter((id) => id !== teamId),
    lastUpdated: Date.now(),
  };
}

export function switchRound(state: LiveSessionState, round: RoundKey): LiveSessionState {
  if (round === 'final' && !state.game.finalJeopardy.enabled) {
    return state;
  }
  return {
    ...state,
    currentRound: round,
    activeClue: null,
    answerRevealed: false,
    dailyDoubleWager: null,
    dailyDoubleRevealed: false,
    clueTimedOutTeamIds: [],
    turnNotice: null,
    finalRevealed: false,
    timerRunning: false,
    timerRemaining: state.timerDuration,
    lastUpdated: Date.now(),
  };
}

export function resetBoard(
  state: LiveSessionState,
  resetScores = true
): LiveSessionState {
  return {
    ...state,
    currentRound: 'round1',
    answeredClueIds: [],
    activeClue: null,
    answerRevealed: false,
    dailyDoubleWager: null,
    dailyDoubleRevealed: false,
    clueTimedOutTeamIds: [],
    turnNotice: null,
    activeTeamIndex: 0,
    finalRevealed: false,
    teams: resetScores
      ? state.teams.map((t) => ({ ...t, score: 0 }))
      : state.teams,
    scoreHistory: resetScores ? [] : state.scoreHistory,
    timerRemaining: state.timerDuration,
    timerRunning: false,
    lastUpdated: Date.now(),
  };
}

export function setFinalRevealed(
  state: LiveSessionState,
  revealed: boolean
): LiveSessionState {
  return {
    ...state,
    finalRevealed: revealed,
    lastUpdated: Date.now(),
  };
}

export function setTimerDuration(
  state: LiveSessionState,
  seconds: number
): LiveSessionState {
  const safe = Math.max(5, Math.min(120, Math.round(seconds)));
  return {
    ...state,
    timerDuration: safe,
    timerRemaining: safe,
    timerRunning: Boolean(state.activeClue && state.dailyDoubleRevealed && !state.answerRevealed && state.timerRunning),
    lastUpdated: Date.now(),
  };
}

export function toggleTimer(state: LiveSessionState): LiveSessionState {
  if (state.timerRemaining <= 0) {
    return {
      ...state,
      timerRemaining: state.timerDuration,
      timerRunning: true,
      lastUpdated: Date.now(),
    };
  }
  return {
    ...state,
    timerRunning: !state.timerRunning,
    lastUpdated: Date.now(),
  };
}

export function resetTimer(state: LiveSessionState): LiveSessionState {
  return {
    ...state,
    timerRemaining: state.timerDuration,
    timerRunning: false,
    lastUpdated: Date.now(),
  };
}

export function tickTimer(state: LiveSessionState): LiveSessionState {
  if (!state.timerRunning) return state;
  if (state.timerRemaining <= 1) {
    return advanceToNextTeamForClue(state, 'timeout');
  }
  return {
    ...state,
    timerRemaining: state.timerRemaining - 1,
    lastUpdated: Date.now(),
  };
}

export function syncGameIntoSession(
  state: LiveSessionState,
  updatedGame: JeopardyGame
): LiveSessionState {
  return {
    ...state,
    game: updatedGame,
    lastUpdated: Date.now(),
  };
}

export function formatScore(score: number): string {
  if (score < 0) {
    return `-$${Math.abs(score).toLocaleString('en-US')}`;
  }
  return `$${score.toLocaleString('en-US')}`;
}
