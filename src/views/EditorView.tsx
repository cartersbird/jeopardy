import { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Music,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { ClueEditorDialog } from '../components/ClueEditorDialog';
import {
  exportGameToCsv,
  exportGameToJson,
  importGameFromCsv,
  importGameFromJson,
} from '../lib/serialization';
import type { Clue, JeopardyGame, RoundBoard } from '../types/game';

interface EditorViewProps {
  game: JeopardyGame;
  storageWarning: string | null;
  onSaveGame: (updated: JeopardyGame) => void;
  onPlayGame: (game: JeopardyGame) => void;
  onBackToLibrary: () => void;
}

function resizeBoard(
  board: RoundBoard,
  nextCols: number,
  nextRows: number,
  baseValue: number,
  prefix: string
): RoundBoard {
  const categories = Array.from({ length: nextCols }, (_, cIdx) => {
    const existingCat = board.categories[cIdx];
    const clues = Array.from({ length: nextRows }, (__, rIdx) => {
      const existingClue = existingCat?.clues[rIdx];
      if (existingClue) return existingClue;
      return {
        id: `${prefix}-c${cIdx + 1}-r${rIdx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        value: baseValue * (rIdx + 1),
        clue: '',
        answer: '',
        dailyDouble: false,
      };
    });
    return {
      id: existingCat?.id ?? `${prefix}-c${cIdx + 1}-${crypto.randomUUID().slice(0, 6)}`,
      title: existingCat?.title ?? `CATEGORY ${cIdx + 1}`,
      clues,
    };
  });

  return { ...board, categories };
}

function downloadFile(filename: string, content: string, mime: string) {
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

export function EditorView({
  game,
  storageWarning,
  onSaveGame,
  onPlayGame,
  onBackToLibrary,
}: EditorViewProps) {
  const [activeTab, setActiveTab] = useState<'round1' | 'round2' | 'final'>('round1');
  const [editingCell, setEditingCell] = useState<{
    round: 'round1' | 'round2';
    catIdx: number;
    clueIdx: number;
  } | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const currentRoundBoard = activeTab === 'round2' ? game.round2 : game.round1;
  const colCount = currentRoundBoard.categories.length;
  const rowCount = currentRoundBoard.categories[0]?.clues.length ?? 5;

  const updateGame = (updater: (prev: JeopardyGame) => JeopardyGame) => {
    onSaveGame({
      ...updater(game),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleGridResize = (cols: number, rows: number) => {
    const safeCols = Math.min(6, Math.max(3, cols));
    const safeRows = Math.min(5, Math.max(3, rows));
    updateGame((prev) => ({
      ...prev,
      round1: resizeBoard(prev.round1, safeCols, safeRows, 200, 'r1'),
      round2: resizeBoard(prev.round2, safeCols, safeRows, 400, 'r2'),
    }));
  };

  const handleImportReplace = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const isCsv = file.name.toLowerCase().endsWith('.csv');
      const res = isCsv
        ? importGameFromCsv(text, game.title)
        : importGameFromJson(text);
      if (!res.ok || !res.game) {
        setImportNotice(res.error ?? 'Failed to import file.');
        return;
      }
      onSaveGame({
        ...res.game,
        id: game.id,
        title: game.title,
        updatedAt: new Date().toISOString(),
      });
      setImportNotice(null);
    } catch {
      setImportNotice('Could not read the selected file.');
    } finally {
      if (importInputRef.current) {
        importInputRef.current.value = '';
      }
    }
  };

  const editingClueObj: Clue | null =
    editingCell &&
    (editingCell.round === 'round1' ? game.round1 : game.round2).categories[
      editingCell.catIdx
    ]?.clues[editingCell.clueIdx]
      ? (editingCell.round === 'round1' ? game.round1 : game.round2).categories[
          editingCell.catIdx
        ].clues[editingCell.clueIdx]
      : null;

  const editingCategoryTitle =
    editingCell
      ? (editingCell.round === 'round1' ? game.round1 : game.round2).categories[
          editingCell.catIdx
        ]?.title ?? ''
      : '';

  return (
    <div className="page-shell">
      <header className="editor-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={onBackToLibrary}>
            <ArrowLeft size={15} />
            Library
          </button>
          <input
            type="text"
            aria-label="Game title"
            className="editor-title-input"
            value={game.title}
            onChange={(e) =>
              updateGame((prev) => ({ ...prev, title: e.target.value }))
            }
          />
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.8rem',
              color: '#86efac',
            }}
          >
            <CheckCircle2 size={14} />
            Auto-saved
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={14} />
            Import Into Board
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadFile(
                `${game.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'board'}.json`,
                exportGameToJson(game),
                'application/json'
              )
            }
          >
            <Download size={14} />
            JSON
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              downloadFile(
                `${game.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'board'}.csv`,
                exportGameToCsv(game),
                'text/csv;charset=utf-8'
              )
            }
          >
            <FileSpreadsheet size={14} />
            CSV
          </button>
          <button
            type="button"
            className="btn btn-gold btn-sm"
            onClick={() => onPlayGame(game)}
          >
            <Play size={14} />
            Play This Board
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            hidden
            onChange={(e) => void handleImportReplace(e.target.files)}
          />
        </div>
      </header>

      <div className="page-container">
        {(storageWarning || importNotice) && (
          <div className="alert-banner">{storageWarning || importNotice}</div>
        )}

        <div className="editor-meta-bar">
          <div className="segmented" role="tablist" aria-label="Round editor tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'round1'}
              aria-pressed={activeTab === 'round1'}
              onClick={() => setActiveTab('round1')}
            >
              Round 1: Jeopardy! ($200–$1000)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'round2'}
              aria-pressed={activeTab === 'round2'}
              onClick={() => setActiveTab('round2')}
            >
              Round 2: Double Jeopardy! ($400–$2000)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'final'}
              aria-pressed={activeTab === 'final'}
              onClick={() => setActiveTab('final')}
            >
              Final Jeopardy ({game.finalJeopardy.enabled ? 'On' : 'Off'})
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}>
              Categories:
              <select
                value={colCount}
                onChange={(e) => handleGridResize(Number(e.target.value), rowCount)}
                style={{
                  background: '#080d22',
                  border: '1px solid var(--studio-border)',
                  borderRadius: 6,
                  padding: '0.28rem 0.5rem',
                }}
              >
                <option value={3}>3</option>
                <option value={4}>4</option>
                <option value={5}>5</option>
                <option value={6}>6</option>
              </select>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem' }}>
              Rows:
              <select
                value={rowCount}
                onChange={(e) => handleGridResize(colCount, Number(e.target.value))}
                style={{
                  background: '#080d22',
                  border: '1px solid var(--studio-border)',
                  borderRadius: 6,
                  padding: '0.28rem 0.5rem',
                }}
              >
                <option value={3}>3</option>
                <option value={4}>4</option>
                <option value={5}>5</option>
              </select>
            </label>
          </div>
        </div>

        {activeTab === 'final' ? (
          <section className="host-panel" style={{ maxWidth: 680 }}>
            <div className="host-panel-head">
              <h2>Optional Final Jeopardy Round</h2>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={game.finalJeopardy.enabled}
                  onChange={(e) =>
                    updateGame((prev) => ({
                      ...prev,
                      finalJeopardy: { ...prev.finalJeopardy, enabled: e.target.checked },
                    }))
                  }
                />
                Enable Final Jeopardy tab while playing
              </label>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="final-cat">Final Category</label>
                <input
                  id="final-cat"
                  type="text"
                  value={game.finalJeopardy.category}
                  onChange={(e) =>
                    updateGame((prev) => ({
                      ...prev,
                      finalJeopardy: { ...prev.finalJeopardy, category: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="final-clue">Final Clue</label>
                <textarea
                  id="final-clue"
                  value={game.finalJeopardy.clue}
                  onChange={(e) =>
                    updateGame((prev) => ({
                      ...prev,
                      finalJeopardy: { ...prev.finalJeopardy, clue: e.target.value },
                    }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="final-answer">Final Correct Response</label>
                <input
                  id="final-answer"
                  type="text"
                  value={game.finalJeopardy.answer}
                  onChange={(e) =>
                    updateGame((prev) => ({
                      ...prev,
                      finalJeopardy: { ...prev.finalJeopardy, answer: e.target.value },
                    }))
                  }
                />
              </div>
            </div>
          </section>
        ) : (
          <section
            className="editor-grid"
            style={{ '--cols': colCount } as React.CSSProperties}
            aria-label="Board Grid Editor"
          >
            {currentRoundBoard.categories.map((cat, catIdx) => (
              <input
                key={cat.id}
                type="text"
                aria-label={`Category ${catIdx + 1}`}
                className="editor-cat-input"
                value={cat.title}
                onChange={(e) => {
                  const title = e.target.value;
                  const roundKey = activeTab;
                  updateGame((prev) => ({
                    ...prev,
                    [roundKey]: {
                      ...prev[roundKey],
                      categories: prev[roundKey].categories.map((c, i) =>
                        i === catIdx ? { ...c, title } : c
                      ),
                    },
                  }));
                }}
              />
            ))}

            {Array.from({ length: rowCount }, (_, clueIdx) =>
              currentRoundBoard.categories.map((cat, catIdx) => {
                const clue = cat.clues[clueIdx];
                if (!clue) return <div key={`${cat.id}-${clueIdx}`} />;
                const isEmpty = !clue.clue.trim() && !clue.media?.url;
                const mediaType = clue.media?.type ?? 'none';

                return (
                  <button
                    key={clue.id}
                    type="button"
                    className={`editor-clue-cell ${isEmpty ? 'editor-clue-cell--empty' : ''}`}
                    onClick={() =>
                      setEditingCell({ round: activeTab, catIdx, clueIdx })
                    }
                  >
                    <div className="editor-clue-top">
                      <span className="editor-clue-val">${clue.value}</span>
                      <span style={{ display: 'inline-flex', gap: '0.25rem', color: 'var(--j-gold)' }}>
                        {clue.dailyDouble && <Sparkles size={14} aria-label="Daily Double" />}
                        {mediaType === 'image' && <ImageIcon size={14} aria-label="Image" />}
                        {mediaType === 'audio' && <Music size={14} aria-label="Audio" />}
                        {mediaType === 'youtube' && <Video size={14} aria-label="Video" />}
                      </span>
                    </div>
                    <span className="editor-clue-preview">
                      {clue.clue.trim() || 'Click to add clue & answer...'}
                    </span>
                  </button>
                );
              })
            )}
          </section>
        )}

        <section className="host-panel">
          <div className="host-panel-head">
            <h2>Default Starting Teams (2–6)</h2>
            <button
              type="button"
              className="btn btn-sm"
              disabled={game.defaultTeams.length >= 6}
              onClick={() =>
                updateGame((prev) => ({
                  ...prev,
                  defaultTeams: [
                    ...prev.defaultTeams,
                    `Team ${prev.defaultTeams.length + 1}`,
                  ],
                }))
              }
            >
              <Plus size={14} />
              Add Team
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            {game.defaultTeams.map((teamName, idx) => (
              <div
                key={`default-team-${idx}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.3rem 0.5rem',
                  borderRadius: 8,
                  background: '#080d22',
                  border: '1px solid var(--studio-border)',
                }}
              >
                <input
                  type="text"
                  aria-label={`Default team ${idx + 1}`}
                  value={teamName}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateGame((prev) => ({
                      ...prev,
                      defaultTeams: prev.defaultTeams.map((t, i) => (i === idx ? val : t)),
                    }));
                  }}
                  style={{
                    background: 'transparent',
                    border: 0,
                    width: 120,
                  }}
                />
                {game.defaultTeams.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() =>
                      updateGame((prev) => ({
                        ...prev,
                        defaultTeams: prev.defaultTeams.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label={`Remove ${teamName}`}
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      <ClueEditorDialog
        open={Boolean(editingCell && editingClueObj)}
        categoryTitle={editingCategoryTitle}
        clue={editingClueObj}
        onClose={() => setEditingCell(null)}
        onSave={(updatedClue) => {
          if (!editingCell) return;
          const { round, catIdx, clueIdx } = editingCell;
          updateGame((prev) => ({
            ...prev,
            [round]: {
              ...prev[round],
              categories: prev[round].categories.map((cat, cI) =>
                cI !== catIdx
                  ? cat
                  : {
                      ...cat,
                      clues: cat.clues.map((cl, rI) =>
                        rI !== clueIdx ? cl : updatedClue
                      ),
                    }
              ),
            },
          }));
        }}
      />
    </div>
  );
}
