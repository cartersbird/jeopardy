import { formatScore } from '../lib/gameReducer';
import type { Team } from '../types/game';

interface ScoreboardProps {
  teams: Team[];
  activeTeamIndex: number;
  stepAmount: number;
  interactive: boolean;
  onAdjustScore?: (teamId: string, delta: number) => void;
  onSelectActiveTeam?: (index: number) => void;
}

export function Scoreboard({
  teams,
  activeTeamIndex,
  stepAmount,
  interactive,
  onAdjustScore,
  onSelectActiveTeam,
}: ScoreboardProps) {
  const step = stepAmount > 0 ? stepAmount : 200;

  return (
    <section className="podium-strip" aria-label="Team Scoreboard">
      {teams.map((team, idx) => {
        const isActive = idx === activeTeamIndex;
        return (
          <div
            key={team.id}
            className={`podium-card ${isActive ? 'podium-card--active' : ''}`}
          >
            {interactive ? (
              <button
                type="button"
                className="podium-name-btn"
                onClick={() => onSelectActiveTeam?.(idx)}
                title={`Click to set ${team.name} as active turn`}
              >
                <span className="podium-name">{team.name}</span>
                {isActive && <span className="podium-turn-pill">UP NOW</span>}
              </button>
            ) : (
              <div className="podium-name-row">
                <span className="podium-name" title={team.name}>
                  {team.name}
                </span>
                {isActive && <span className="podium-turn-pill">UP NOW</span>}
              </div>
            )}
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
        );
      })}
    </section>
  );
}
