import { createStarterGame } from '../data/starterGame';
import type { AudioPrefs, JeopardyGame, LiveSessionState } from '../types/game';

export const GAMES_STORAGE_KEY = 'jeopardy_games_v1';
export const SESSION_STORAGE_KEY = 'jeopardy_live_session_v1';
export const AUDIO_PREFS_STORAGE_KEY = 'jeopardy_audio_prefs_v1';

export interface StorageResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  muted: false,
  volume: 0.7,
  target: 'host',
  thinkMusicEnabled: true,
};

function hasStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

const LEGACY_STARTER_IDS = new Set(['starter-classic-showcase', 'ot-doctrinal-mastery-v1']);
const CURRENT_STARTER_ID = 'ot-doctrinal-mastery-v2';

export function loadGames(): JeopardyGame[] {
  if (!hasStorage()) {
    return [createStarterGame()];
  }
  try {
    const raw = window.localStorage.getItem(GAMES_STORAGE_KEY);
    if (!raw) {
      const seeded = [createStarterGame()];
      saveGames(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = [createStarterGame()];
      saveGames(seeded);
      return seeded;
    }

    const games = parsed as JeopardyGame[];
    const hasCurrentStarter = games.some((g) => g.id === CURRENT_STARTER_ID);
    if (!hasCurrentStarter) {
      const starter = createStarterGame();
      const hasLegacyStarter = games.some((g) => LEGACY_STARTER_IDS.has(g.id));
      const migrated = hasLegacyStarter
        ? games.map((g) => (LEGACY_STARTER_IDS.has(g.id) ? starter : g))
        : [starter, ...games];
      saveGames(migrated);
      return migrated;
    }

    return games;
  } catch {
    return [createStarterGame()];
  }
}

export function saveGames(games: JeopardyGame[]): StorageResult<void> {
  if (!hasStorage()) return { ok: true };
  try {
    window.localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(games));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Browser storage quota exceeded. Remove large embedded images or export older boards to JSON and delete them.'
        : 'Unable to save games to browser storage.',
    };
  }
}

export function upsertGame(game: JeopardyGame): StorageResult<JeopardyGame[]> {
  const games = loadGames();
  const nextGame: JeopardyGame = {
    ...game,
    updatedAt: new Date().toISOString(),
  };
  const idx = games.findIndex((g) => g.id === game.id);
  const next = idx >= 0 ? games.map((g, i) => (i === idx ? nextGame : g)) : [nextGame, ...games];
  const saved = saveGames(next);
  if (!saved.ok) {
    return { ok: false, error: saved.error };
  }
  return { ok: true, data: next };
}

export function deleteGameById(gameId: string): StorageResult<JeopardyGame[]> {
  const games = loadGames();
  const next = games.filter((g) => g.id !== gameId);
  const saved = saveGames(next);
  if (!saved.ok) {
    return { ok: false, error: saved.error };
  }
  return { ok: true, data: next };
}

export function loadLiveSession(): LiveSessionState | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as LiveSessionState;
    if (session?.game?.id && LEGACY_STARTER_IDS.has(session.game.id)) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    const teamsLen = Array.isArray(session.teams) ? session.teams.length : 0;
    const rawIdx = typeof session.activeTeamIndex === 'number' ? session.activeTeamIndex : 0;
    return {
      ...session,
      activeTeamIndex: teamsLen > 0 ? Math.max(0, Math.min(teamsLen - 1, rawIdx)) : 0,
      clueTimedOutTeamIds: Array.isArray(session.clueTimedOutTeamIds)
        ? session.clueTimedOutTeamIds
        : [],
      turnNotice: typeof session.turnNotice === 'string' ? session.turnNotice : null,
    };
  } catch {
    return null;
  }
}

export function saveLiveSession(session: LiveSessionState): StorageResult<void> {
  if (!hasStorage()) return { ok: true };
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.code === 22);
    return {
      ok: false,
      error: isQuota
        ? 'Live session exceeds browser storage quota (try using smaller images).'
        : 'Unable to persist live session.',
    };
  }
}

export function loadAudioPrefs(): AudioPrefs {
  if (!hasStorage()) return DEFAULT_AUDIO_PREFS;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.7,
      target: parsed.target === 'projector' ? 'projector' : 'host',
      thinkMusicEnabled: parsed.thinkMusicEnabled !== false,
    };
  } catch {
    return DEFAULT_AUDIO_PREFS;
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Non-critical preference write
  }
}
