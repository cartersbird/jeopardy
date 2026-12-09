import { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { BoardGrid } from '../components/BoardGrid';
import { ClueStage } from '../components/ClueStage';
import { Scoreboard } from '../components/Scoreboard';
import { getActiveClueObject, getActiveClueValue } from '../lib/gameReducer';
import { shouldPlayThinkMusic, soundEngine } from '../lib/sound';
import { loadAudioPrefs, loadLiveSession } from '../lib/storage';
import {
  createSyncChannel,
  postSyncMessage,
  subscribeStorageAudioPrefsSync,
  subscribeStorageSessionSync,
  type SyncMessage,
} from '../lib/sync';
import type { AudioPrefs, LiveSessionState } from '../types/game';

export function ProjectorView() {
  const [session, setSession] = useState<LiveSessionState | null>(() => loadLiveSession());
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => loadAudioPrefs());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    soundEngine.setMuted(audioPrefs.muted);
    soundEngine.setVolume(audioPrefs.volume);
  }, [audioPrefs]);

  const thinkMusicDesired =
    Boolean(session && shouldPlayThinkMusic(session)) &&
    audioPrefs.thinkMusicEnabled &&
    !audioPrefs.muted;

  useEffect(() => {
    if (thinkMusicDesired && audioPrefs.target === 'projector') {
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

  useEffect(() => {
    const channel = createSyncChannel();

    if (channel) {
      channel.onmessage = (event: MessageEvent<SyncMessage>) => {
        const msg = event.data;
        if (!msg) return;
        if (msg.type === 'STATE_SYNC') {
          setSession(msg.payload);
        } else if (msg.type === 'AUDIO_PREFS_SYNC') {
          setAudioPrefs(msg.payload);
        } else if (msg.type === 'SOUND_CUE') {
          const prefs = loadAudioPrefs();
          soundEngine.setMuted(prefs.muted);
          soundEngine.setVolume(prefs.volume);
          if (prefs.target === 'projector') {
            soundEngine.play(msg.cue);
          }
        } else if (msg.type === 'HOST_PING') {
          postSyncMessage(channel, { type: 'PROJECTOR_HELLO', timestamp: Date.now() });
        }
      };
    }

    const sendHello = () => {
      postSyncMessage(channel, { type: 'PROJECTOR_HELLO', timestamp: Date.now() });
    };
    sendHello();
    const helloInterval = window.setInterval(sendHello, 2000);

    const unsubStorage = subscribeStorageSessionSync((next) => {
      setSession(next);
    });
    const unsubAudio = subscribeStorageAudioPrefsSync((nextPrefs) => {
      setAudioPrefs(nextPrefs);
    });

    return () => {
      window.clearInterval(helloInterval);
      unsubStorage();
      unsubAudio();
      channel?.close();
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    soundEngine.unlock();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  if (!session) {
    return (
      <main className="tv-stage tv-stage--projector" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: 460 }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--j-gold)',
              fontSize: '3rem',
              margin: '0 0 0.5rem',
              letterSpacing: '0.06em',
            }}
          >
            JEOPARDY!
          </h1>
          <p style={{ color: '#cbd5e1', margin: 0 }}>
            Projector window ready. Start or select a game in the Host window to display the live board.
          </p>
        </div>
      </main>
    );
  }

  const board = session.currentRound === 'round2' ? session.game.round2 : session.game.round1;
  const activeClue = getActiveClueObject(session);
  const activeCategory =
    session.activeClue && activeClue
      ? (session.activeClue.round === 'round1'
          ? session.game.round1
          : session.game.round2
        ).categories[session.activeClue.categoryIndex]
      : null;

  return (
    <main
      className="tv-stage tv-stage--projector"
      onClick={() => soundEngine.unlock()}
    >
      <button
        type="button"
        className="btn btn-sm projector-fs-btn"
        onClick={() => void toggleFullscreen()}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
      >
        {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
      </button>

      <div className="tv-board-shell">
        {session.currentRound === 'final' ? (
          <section className="final-stage" aria-label="Final Jeopardy">
            <div className="final-stage-badge">Final Jeopardy!</div>
            <div className="final-stage-category">{session.game.finalJeopardy.category}</div>
            {session.game.finalJeopardy.clue && (
              <p className="clue-stage-text">{session.game.finalJeopardy.clue}</p>
            )}
            {session.finalRevealed && (
              <div className="clue-stage-answer-box">
                <span className="clue-stage-answer-label">Correct Response</span>
                <p className="clue-stage-answer-text">
                  {session.game.finalJeopardy.answer || 'No answer entered'}
                </p>
              </div>
            )}
          </section>
        ) : (
          <BoardGrid
            board={board}
            answeredClueIds={session.answeredClueIds}
            interactive={false}
          />
        )}

        {activeClue && activeCategory && session.currentRound !== 'final' && (
          <ClueStage
            categoryTitle={activeCategory.title}
            clue={activeClue}
            displayValue={getActiveClueValue(session)}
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
            interactive={false}
          />
        )}
      </div>

      <Scoreboard
        teams={session.teams}
        activeTeamIndex={session.activeTeamIndex}
        stepAmount={getActiveClueValue(session) || (session.currentRound === 'round2' ? 400 : 200)}
        interactive={false}
      />
    </main>
  );
}
