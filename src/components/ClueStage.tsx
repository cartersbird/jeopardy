import {
  Clock,
  Eye,
  EyeOff,
  Music,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  X,
} from 'lucide-react';
import { formatScore } from '../lib/gameReducer';
import type { Clue, Team } from '../types/game';

interface ClueStageProps {
  categoryTitle: string;
  clue: Clue;
  displayValue: number;
  answerRevealed: boolean;
  dailyDoubleRevealed: boolean;
  dailyDoubleWager: number | null;
  timerDuration: number;
  timerRemaining: number;
  timerRunning: boolean;
  thinkMusicActive: boolean;
  teams: Team[];
  activeTeamIndex: number;
  clueTimedOutTeamIds: string[];
  turnNotice: string | null;
  interactive: boolean;
  onRevealAnswer?: () => void;
  onHideAnswer?: () => void;
  onClose?: (markAnswered: boolean) => void;
  onToggleTimer?: () => void;
  onResetTimer?: () => void;
  onNextTeam?: () => void;
  onAdjustScore?: (teamId: string, delta: number) => void;
  onSetDailyDoubleWager?: (wager: number) => void;
  onRevealDailyDouble?: () => void;
}

function renderClueWithBlanks(text: string) {
  const parts = text.split(/(_{3,})/g);
  return parts.map((part, idx) =>
    /^_{3,}$/.test(part) ? (
      <span key={idx} className="clue-blank" aria-label="blank" />
    ) : (
      part
    )
  );
}

export function ClueStage({
  categoryTitle,
  clue,
  displayValue,
  answerRevealed,
  dailyDoubleRevealed,
  dailyDoubleWager,
  timerDuration,
  timerRemaining,
  timerRunning,
  thinkMusicActive,
  teams,
  activeTeamIndex,
  clueTimedOutTeamIds,
  turnNotice,
  interactive,
  onRevealAnswer,
  onHideAnswer,
  onClose,
  onToggleTimer,
  onResetTimer,
  onNextTeam,
  onAdjustScore,
  onSetDailyDoubleWager,
  onRevealDailyDouble,
}: ClueStageProps) {
  const timerPct = timerDuration > 0 ? Math.max(0, (timerRemaining / timerDuration) * 100) : 0;
  const hasMedia = Boolean(clue.media && clue.media.type !== 'none' && clue.media.url);
  const showDailyDoubleSplash = Boolean(clue.dailyDouble && !dailyDoubleRevealed);
  const activeTeam = teams[activeTeamIndex] ?? teams[0];

  return (
    <section className="clue-stage" aria-label={`Active clue: ${categoryTitle} for $${displayValue}`}>
      <header className="clue-stage-header">
        <div className="clue-stage-meta">
          <span className="clue-stage-cat">{categoryTitle}</span>
          <span className="clue-stage-val">{formatScore(displayValue)}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {activeTeam && (
            <span className="clue-stage-turn-badge" aria-live="polite">
              Up now: <strong>{activeTeam.name}</strong>
            </span>
          )}

          {thinkMusicActive && (
            <span className="clue-stage-music-pill" title="Jeopardy Think! music playing">
              <Music size={14} />
              <span>Think!</span>
            </span>
          )}

          <div
            className={`clue-stage-timer-pill ${
              timerRemaining <= 5 && timerRemaining > 0 ? 'clue-stage-timer-pill--low' : ''
            }`}
            aria-live="polite"
          >
            <Clock size={16} />
            <span>{timerRemaining}s</span>
          </div>
        </div>
      </header>

      <div className="clue-stage-body">
        {showDailyDoubleSplash ? (
          <div className="clue-stage-dd-splash">
            <div className="clue-stage-dd-banner">
              <Sparkles size={32} style={{ verticalAlign: 'middle', marginInlineEnd: 8 }} />
              Daily Double
            </div>
            <p style={{ margin: 0, color: '#dbeafe', fontSize: '1.15rem' }}>
              Wager set to <strong style={{ color: 'var(--j-gold)' }}>{formatScore(displayValue)}</strong>
            </p>
            {interactive && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center' }}>
                <input
                  type="number"
                  min={0}
                  step={100}
                  aria-label="Daily Double wager"
                  value={dailyDoubleWager ?? clue.value}
                  onChange={(e) => onSetDailyDoubleWager?.(Number(e.target.value))}
                  style={{
                    padding: '0.45rem 0.7rem',
                    borderRadius: 8,
                    border: '1px solid var(--j-gold)',
                    background: '#050924',
                    width: 140,
                    fontWeight: 700,
                    textAlign: 'center',
                  }}
                />
                <button type="button" className="btn btn-gold" onClick={onRevealDailyDouble}>
                  Reveal Clue
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {clue.quote && <blockquote className="clue-stage-quote">{clue.quote}</blockquote>}

            <p className={`clue-stage-text ${hasMedia ? 'clue-stage-text--compact' : ''}`}>
              {renderClueWithBlanks(clue.clue)}
            </p>

            {clue.media && clue.media.type === 'image' && clue.media.url && (
              <div className="clue-stage-media">
                <img src={clue.media.url} alt={clue.media.alt || 'Clue visual'} />
              </div>
            )}

            {clue.media && clue.media.type === 'audio' && clue.media.url && (
              <div className="clue-stage-media">
                <audio controls src={clue.media.url} preload="metadata" />
              </div>
            )}

            {clue.media && clue.media.type === 'youtube' && clue.media.url && (
              <div className="clue-stage-media">
                <div className="clue-stage-youtube">
                  <iframe
                    src={clue.media.url}
                    title={clue.media.alt || 'Clue video'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            {answerRevealed && (
              <div className="clue-stage-answer-box" aria-live="polite">
                <span className="clue-stage-answer-label">Correct Response</span>
                <p className="clue-stage-answer-text">{clue.answer || 'No answer entered'}</p>
              </div>
            )}
          </>
        )}
      </div>

      <footer className="clue-stage-footer">
        {turnNotice && (
          <div className="clue-stage-turn-notice" role="status" aria-live="polite">
            {turnNotice}
          </div>
        )}

        <div className="clue-timer-track" aria-hidden="true">
          <div className="clue-timer-fill" style={{ inlineSize: `${timerPct}%` }} />
        </div>

        {interactive && (
          <div className="clue-stage-controls">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {!showDailyDoubleSplash && (
                <>
                  {!answerRevealed ? (
                    <button type="button" className="btn btn-gold" onClick={onRevealAnswer}>
                      <Eye size={16} />
                      Reveal Answer (Space)
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={onHideAnswer}>
                      <EyeOff size={16} />
                      Hide Answer
                    </button>
                  )}

                  <button type="button" className="btn" onClick={onToggleTimer}>
                    {timerRunning ? <Pause size={16} /> : <Play size={16} />}
                    {timerRunning ? 'Pause' : 'Timer'} (T)
                  </button>

                  <button type="button" className="btn btn-sm" onClick={onResetTimer} title="Reset timer">
                    <RotateCcw size={14} />
                  </button>

                  {!answerRevealed && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={onNextTeam}
                      title="Pass turn to next team and reset timer (N)"
                    >
                      <SkipForward size={14} />
                      Next Team (N)
                    </button>
                  )}
                </>
              )}
            </div>

            {!showDailyDoubleSplash && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', alignItems: 'center' }}>
                {teams.map((team, idx) => {
                  const isCurrent = idx === activeTeamIndex;
                  const timedOut = clueTimedOutTeamIds.includes(team.id);
                  return (
                    <div
                      key={team.id}
                      className={`clue-team-chip ${isCurrent ? 'clue-team-chip--active' : ''} ${
                        timedOut ? 'clue-team-chip--missed' : ''
                      }`}
                    >
                      <span style={{ fontSize: '0.74rem', fontWeight: 600, paddingInline: '0.2rem' }}>
                        {idx + 1}. {team.name}
                      </span>
                      <button
                        type="button"
                        className="podium-step-btn podium-step-btn--plus"
                        onClick={() => onAdjustScore?.(team.id, displayValue)}
                        title={`Award $${displayValue} to ${team.name}`}
                      >
                        +${displayValue}
                      </button>
                      <button
                        type="button"
                        className="podium-step-btn podium-step-btn--minus"
                        onClick={() => onAdjustScore?.(team.id, -displayValue)}
                        title={`Deduct $${displayValue} from ${team.name}`}
                      >
                        -${displayValue}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onClose?.(false)}
                title="Return to board without marking used"
              >
                Keep Open
              </button>
              <button type="button" className="btn btn-blue" onClick={() => onClose?.(true)}>
                <X size={16} />
                Close Clue (Esc)
              </button>
            </div>
          </div>
        )}
      </footer>
    </section>
  );
}
