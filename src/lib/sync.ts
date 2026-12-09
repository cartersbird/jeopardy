import { AUDIO_PREFS_STORAGE_KEY, SESSION_STORAGE_KEY } from './storage';
import type { AudioPrefs, LiveSessionState, SoundCue } from '../types/game';

export const SYNC_CHANNEL_NAME = 'jeopardy-live-sync-v1';

export type SyncMessage =
  | { type: 'STATE_SYNC'; payload: LiveSessionState }
  | { type: 'AUDIO_PREFS_SYNC'; payload: AudioPrefs }
  | { type: 'PROJECTOR_HELLO'; timestamp: number }
  | { type: 'HOST_PING'; timestamp: number }
  | { type: 'SOUND_CUE'; cue: SoundCue; timestamp: number };

export function createSyncChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  return new BroadcastChannel(SYNC_CHANNEL_NAME);
}

export function postSyncMessage(
  channel: BroadcastChannel | null,
  message: SyncMessage
): void {
  try {
    channel?.postMessage(message);
  } catch {
    // Channel closed or unavailable; storage fallback still handles STATE_SYNC
  }
}

export function subscribeStorageSessionSync(
  onSession: (session: LiveSessionState) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: StorageEvent) => {
    if (event.key !== SESSION_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as LiveSessionState;
      onSession(parsed);
    } catch {
      // Ignore malformed storage values
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

export function subscribeStorageAudioPrefsSync(
  onPrefs: (prefs: AudioPrefs) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (event: StorageEvent) => {
    if (event.key !== AUDIO_PREFS_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as AudioPrefs;
      onPrefs(parsed);
    } catch {
      // Ignore malformed storage values
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

export function getProjectorUrl(): string {
  if (typeof window === 'undefined') return '?mode=projector';
  const url = new URL(window.location.href);
  url.search = '?mode=projector';
  url.hash = '';
  return url.toString();
}

export function openProjectorWindow(): { opened: boolean; url: string } {
  const url = getProjectorUrl();
  if (typeof window === 'undefined') return { opened: false, url };
  const win = window.open(
    url,
    'jeopardy-projector-window',
    'popup=yes,width=1280,height=760,menubar=no,toolbar=no,location=no,status=no'
  );
  if (win) {
    win.focus();
    return { opened: true, url };
  }
  return { opened: false, url };
}
