export type MediaType = 'none' | 'image' | 'audio' | 'youtube';

export interface ClueMedia {
  type: MediaType;
  url: string;
  alt?: string;
}

export interface Clue {
  id: string;
  value: number;
  clue: string;
  answer: string;
  quote?: string;
  media?: ClueMedia;
  dailyDouble?: boolean;
}

export interface Category {
  id: string;
  title: string;
  clues: Clue[];
}

export interface RoundBoard {
  title: string;
  categories: Category[];
}

export interface FinalJeopardyConfig {
  enabled: boolean;
  category: string;
  clue: string;
  answer: string;
  media?: ClueMedia;
}

export interface JeopardyGame {
  id: string;
  title: string;
  description?: string;
  updatedAt: string;
  defaultTeams: string[];
  round1: RoundBoard;
  round2: RoundBoard;
  finalJeopardy: FinalJeopardyConfig;
}

export interface Team {
  id: string;
  name: string;
  score: number;
}

export interface ScoreAction {
  id: string;
  teamId: string;
  teamName: string;
  delta: number;
  previousScore: number;
  newScore: number;
  reason: string;
  timestamp: number;
}

export type RoundKey = 'round1' | 'round2' | 'final';

export type AudioTarget = 'host' | 'projector';

export type SoundCue =
  | 'boardFill'
  | 'clueSelect'
  | 'correct'
  | 'wrong'
  | 'timerTick'
  | 'timesUp'
  | 'dailyDouble';

export interface AudioPrefs {
  muted: boolean;
  volume: number;
  target: AudioTarget;
  thinkMusicEnabled: boolean;
}

export interface ActiveClueRef {
  round: 'round1' | 'round2';
  categoryIndex: number;
  clueIndex: number;
  clueId: string;
}

export interface LiveSessionState {
  sessionId: string;
  game: JeopardyGame;
  currentRound: RoundKey;
  answeredClueIds: string[];
  activeClue: ActiveClueRef | null;
  answerRevealed: boolean;
  dailyDoubleWager: number | null;
  dailyDoubleRevealed: boolean;
  finalRevealed: boolean;
  teams: Team[];
  activeTeamIndex: number;
  clueTimedOutTeamIds: string[];
  turnNotice: string | null;
  scoreHistory: ScoreAction[];
  timerDuration: number;
  timerRemaining: number;
  timerRunning: boolean;
  lastUpdated: number;
}

export type AppMode = 'library' | 'host' | 'projector' | 'single' | 'editor';
