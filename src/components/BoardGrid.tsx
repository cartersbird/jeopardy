import type { CSSProperties } from 'react';
import { Image as ImageIcon, Music, Video } from 'lucide-react';
import type { RoundBoard } from '../types/game';

interface BoardGridProps {
  board: RoundBoard;
  answeredClueIds: string[];
  interactive: boolean;
  showMediaBadges?: boolean;
  onSelectClue?: (categoryIndex: number, clueIndex: number) => void;
}

export function BoardGrid({
  board,
  answeredClueIds,
  interactive,
  showMediaBadges = false,
  onSelectClue,
}: BoardGridProps) {
  const cols = Math.max(1, board.categories.length);
  const rows = Math.max(1, board.categories[0]?.clues.length ?? 5);

  const gridStyle = {
    '--cols': cols,
    '--rows': rows,
  } as CSSProperties;

  return (
    <div className="tv-board-grid" style={gridStyle} role="grid" aria-label={board.title}>
      {board.categories.map((cat) => (
        <div key={cat.id} className="tv-category-cell" role="columnheader">
          <h2 className="tv-category-title">{cat.title}</h2>
        </div>
      ))}

      {Array.from({ length: rows }, (_, rowIndex) =>
        board.categories.map((cat, colIndex) => {
          const clue = cat.clues[rowIndex];
          if (!clue) {
            return <div key={`${cat.id}-missing-${rowIndex}`} className="tv-clue-tile tv-clue-tile--empty" />;
          }

          const isUsed = answeredClueIds.includes(clue.id);
          const hasContent = Boolean(clue.clue.trim() || clue.media?.url);
          const mediaType = clue.media?.type ?? 'none';

          return (
            <button
              key={clue.id}
              type="button"
              className={`tv-clue-tile ${isUsed ? 'tv-clue-tile--used' : ''} ${
                !hasContent ? 'tv-clue-tile--empty' : ''
              }`}
              disabled={!interactive || !hasContent}
              onClick={() => onSelectClue?.(colIndex, rowIndex)}
              aria-label={`${cat.title} for $${clue.value}${isUsed ? ' (answered)' : ''}`}
            >
              <span className="tv-clue-value">${clue.value}</span>
              {showMediaBadges && !isUsed && mediaType !== 'none' && (
                <span className="tv-clue-badges" aria-hidden="true">
                  {mediaType === 'image' && <ImageIcon size={14} />}
                  {mediaType === 'audio' && <Music size={14} />}
                  {mediaType === 'youtube' && <Video size={14} />}
                </span>
              )}
            </button>
          );
        })
      )}
    </div>
  );
}
