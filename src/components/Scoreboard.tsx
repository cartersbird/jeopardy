import { formatScore } from '../lib/gameReducer';
import type { Team } from '../types/game';

interface ScoreboardProps {
  teams: Team[];
  stepAmount: number;
  interactive: boolean;
  onAdjustScore?: (teamId: string, delta: number) => void;
}

export function Scoreboard({
  teams,
  stepAmount,
  interactive,
  onAdjustScore,
}: ScoreboardProps) {
  const step = stepAmount > 0 ? stepAmount : 200;

  return (
    <section className="podium-strip" aria-label="Team Scoreboard">
      {teams.map((team) => (
        <div key={team.id} className="podium-card">
          <div className="podium-name" title={team.name}>
            {team.name}
          </div>
          <div className={`podium-score ${team.score < 0 ? 'podium-score--negative' : ''}`}>
            {formatScore(team.score)}
          </div>
          {interactive && (
            <div className="podium-actions">
              <button
                type="button"
                className="podium-step-btn podium-step-btn--minus"
                onClick={() => onAdjustScore?.(team.id, -step)}
                aria-label={`Subtract $${step} from ${team.name}`}
              >
                -${step}
              </button>
              <button
                type="button"
                className="podium-step-btn podium-step-btn--plus"
                onClick={() => onAdjustScore?.(team.id, step)}
                aria-label={`Add $${step} to ${team.name}`}
              >
                +${step}
              </button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
