import { useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileSpreadsheet,
  Monitor,
  Pencil,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { createBlankGame, createStarterGame } from '../data/starterGame';
import {
  exportGameToCsv,
  exportGameToJson,
  generateBlankCsvTemplate,
  importGameFromCsv,
  importGameFromJson,
} from '../lib/serialization';
import type { JeopardyGame } from '../types/game';

interface LibraryViewProps {
  games: JeopardyGame[];
  onPlayGame: (game: JeopardyGame, subMode: 'single' | 'host') => void;
  onEditGame: (game: JeopardyGame) => void;
  onCreateGame: (game: JeopardyGame) => void;
  onDeleteGame: (gameId: string) => void;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'jeopardy-board'
  );
}

function countFilledClues(game: JeopardyGame): number {
  const countBoard = (cats: JeopardyGame['round1']['categories']) =>
    cats.reduce(
      (sum, c) => sum + c.clues.filter((cl) => cl.clue.trim() || cl.media?.url).length,
      0
    );
  return countBoard(game.round1.categories) + countBoard(game.round2.categories);
}

export function LibraryView({
  games,
  onPlayGame,
  onEditGame,
  onCreateGame,
  onDeleteGame,
}: LibraryViewProps) {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<JeopardyGame | null>(null);

  const handleImportFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const baseTitle = file.name.replace(/\.(json|csv)$/i, '').replace(/[_-]+/g, ' ');
      const res = isCsv
        ? importGameFromCsv(text, baseTitle || 'Imported CSV Board')
        : importGameFromJson(text);

      if (!res.ok || !res.game) {
        setNotice({ kind: 'err', text: res.error ?? 'Failed to import file.' });
        return;
      }

      onCreateGame(res.game);
      const warnText =
        res.warnings && res.warnings.length > 0 ? ` (${res.warnings.length} warning(s))` : '';
      setNotice({
        kind: 'ok',
        text: `Imported "${res.game.title}" successfully${warnText}.`,
      });
    } catch {
      setNotice({ kind: 'err', text: 'Could not read the selected file.' });
    } finally {
      if (importInputRef.current) {
        importInputRef.current.value = '';
      }
    }
  };

  const handleDuplicate = (game: JeopardyGame) => {
    const copy: JeopardyGame = {
      ...structuredClone(game),
      id: `game-${crypto.randomUUID()}`,
      title: `${game.title} (Copy)`,
      updatedAt: new Date().toISOString(),
    };
    onCreateGame(copy);
    setNotice({ kind: 'ok', text: `Created copy "${copy.title}".` });
  };

  return (
    <div className="page-shell">
      <div className="page-container">
        <header className="hero-header">
          <div className="brand-lockup">
            <h1 className="brand-wordmark">JEOPARDY! STUDIO</h1>
            <p className="brand-subtitle">
              Classic TV board, dual-window Host &amp; Projector sync, rich media clues, and CSV/JSON board builder.
            </p>
          </div>

          <div className="library-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => {
                const blank = createBlankGame('Untitled Jeopardy Board');
                onCreateGame(blank);
                onEditGame(blank);
              }}
            >
              <Plus size={16} />
              New Blank Board
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => importInputRef.current?.click()}
            >
              <Upload size={16} />
              Import JSON / CSV
            </button>

            <button
              type="button"
              className="btn"
              onClick={() =>
                downloadTextFile(
                  'jeopardy-template.csv',
                  generateBlankCsvTemplate(),
                  'text/csv;charset=utf-8'
                )
              }
            >
              <FileSpreadsheet size={16} />
              CSV Template
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              hidden
              onChange={(e) => void handleImportFile(e.target.files)}
            />
          </div>
        </header>

        {notice && (
          <div
            className={`alert-banner ${notice.kind === 'ok' ? 'alert-banner--ok' : ''}`}
            role="status"
          >
            {notice.text}
          </div>
        )}

        <section className="library-grid" aria-label="Saved Jeopardy Games">
          {games.map((game) => {
            const filledCount = countFilledClues(game);
            const r1Cats = game.round1.categories.length;
            const r1Rows = game.round1.categories[0]?.clues.length ?? 5;

            return (
              <article key={game.id} className="game-card">
                <div>
                  <h2>{game.title}</h2>
                  <p className="game-card-desc">
                    {game.description || 'Custom 2-round Jeopardy board'}
                  </p>
                  <div className="game-card-stats">
                    <span className="stat-chip">
                      {r1Cats}×{r1Rows} Grid
                    </span>
                    <span className="stat-chip">2 Rounds</span>
                    <span className="stat-chip">{filledCount} Clues Ready</span>
                    <span className="stat-chip">{game.defaultTeams.length} Teams</span>
                  </div>
                </div>

                <div className="game-card-actions">
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => onPlayGame(game, 'single')}
                  >
                    <Play size={14} />
                    Play Single Screen
                  </button>
                  <button
                    type="button"
                    className="btn btn-blue btn-sm"
                    onClick={() => onPlayGame(game, 'host')}
                  >
                    <Monitor size={14} />
                    Host + Projector
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onEditGame(game)}
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleDuplicate(game)}
                    title="Duplicate board"
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      downloadTextFile(
                        `${slugify(game.title)}.json`,
                        exportGameToJson(game),
                        'application/json'
                      )
                    }
                    title="Export JSON (includes embedded images)"
                  >
                    <Download size={14} />
                    JSON
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      downloadTextFile(
                        `${slugify(game.title)}.csv`,
                        exportGameToCsv(game),
                        'text/csv;charset=utf-8'
                      )
                    }
                    title="Export CSV"
                  >
                    <FileSpreadsheet size={14} />
                    CSV
                  </button>
                  {games.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setPendingDelete(game)}
                      aria-label={`Delete ${game.title}`}
                      title="Delete board"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>

        {games.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => onCreateGame(createStarterGame())}
            >
              Restore Starter Demo Board
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Saved Board?"
        message={
          pendingDelete
            ? `Delete "${pendingDelete.title}" from this browser's library? Export JSON first if you want a backup.`
            : ''
        }
        confirmLabel="Delete Board"
        danger={true}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteGame(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
