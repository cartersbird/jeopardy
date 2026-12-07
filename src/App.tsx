import { useState } from 'react';
import { createSession, syncGameIntoSession } from './lib/gameReducer';
import {
  deleteGameById,
  loadGames,
  loadLiveSession,
  saveLiveSession,
  upsertGame,
} from './lib/storage';
import { EditorView } from './views/EditorView';
import { LibraryView } from './views/LibraryView';
import { PlayView } from './views/PlayView';
import { ProjectorView } from './views/ProjectorView';
import type { JeopardyGame, LiveSessionState } from './types/game';

type RouteState =
  | { view: 'library' }
  | { view: 'play'; subMode: 'single' | 'host' }
  | { view: 'editor'; gameId: string };

function isProjectorQuery(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'projector';
}

export function App() {
  if (isProjectorQuery()) {
    return <ProjectorView />;
  }

  return <StudioApp />;
}

function StudioApp() {
  const [games, setGames] = useState<JeopardyGame[]>(() => loadGames());
  const [route, setRoute] = useState<RouteState>({ view: 'library' });
  const [session, setSession] = useState<LiveSessionState | null>(() => loadLiveSession());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const handleSaveGame = (updated: JeopardyGame) => {
    const res = upsertGame(updated);
    if (!res.ok) {
      setStorageWarning(res.error ?? 'Failed to save changes.');
      return;
    }
    setStorageWarning(null);
    if (res.data) setGames(res.data);
    if (session && session.game.id === updated.id) {
      const nextSession = syncGameIntoSession(session, updated);
      setSession(nextSession);
      saveLiveSession(nextSession);
    }
  };

  const handleCreateGame = (created: JeopardyGame) => {
    const res = upsertGame(created);
    if (!res.ok) {
      setStorageWarning(res.error ?? 'Failed to save new game.');
      return;
    }
    setStorageWarning(null);
    if (res.data) setGames(res.data);
  };

  const handleDeleteGame = (gameId: string) => {
    const res = deleteGameById(gameId);
    if (res.ok && res.data) {
      setGames(res.data);
    }
  };

  const handlePlayGame = (game: JeopardyGame, subMode: 'single' | 'host') => {
    const newSession = createSession(game);
    setSession(newSession);
    saveLiveSession(newSession);
    setRoute({ view: 'play', subMode });
  };

  if (route.view === 'play' && session) {
    return (
      <PlayView
        session={session}
        initialSubMode={route.subMode}
        onSessionChange={(next) => setSession(next)}
        onBackToLibrary={() => setRoute({ view: 'library' })}
        onEditGame={(gameId) => setRoute({ view: 'editor', gameId })}
      />
    );
  }

  if (route.view === 'editor') {
    const target = games.find((g) => g.id === route.gameId) ?? games[0];
    if (target) {
      return (
        <EditorView
          game={target}
          storageWarning={storageWarning}
          onSaveGame={handleSaveGame}
          onPlayGame={(g) => handlePlayGame(g, 'single')}
          onBackToLibrary={() => setRoute({ view: 'library' })}
        />
      );
    }
  }

  return (
    <LibraryView
      games={games}
      onPlayGame={handlePlayGame}
      onEditGame={(game) => setRoute({ view: 'editor', gameId: game.id })}
      onCreateGame={handleCreateGame}
      onDeleteGame={handleDeleteGame}
    />
  );
}

export default App;
