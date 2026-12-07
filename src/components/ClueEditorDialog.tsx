import { useEffect, useId, useRef, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import { compressImageFile, sanitizeMediaUrl } from '../lib/media';
import type { Clue, MediaType } from '../types/game';

interface ClueEditorDialogProps {
  open: boolean;
  categoryTitle: string;
  clue: Clue | null;
  onSave: (updated: Clue) => void;
  onClose: () => void;
}

export function ClueEditorDialog({
  open,
  categoryTitle,
  clue,
  onSave,
  onClose,
}: ClueEditorDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState(200);
  const [clueText, setClueText] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaAlt, setMediaAlt] = useState('');
  const [dailyDouble, setDailyDouble] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clue) return;
    setValue(clue.value);
    setClueText(clue.clue);
    setAnswerText(clue.answer);
    setQuoteText(clue.quote ?? '');
    setMediaType(clue.media?.type ?? 'none');
    setMediaUrl(clue.media?.url ?? '');
    setMediaAlt(clue.media?.alt ?? '');
    setDailyDouble(Boolean(clue.dailyDouble));
    setError(null);
  }, [clue, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleImageFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, WebP, GIF, or SVG).');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setMediaType('image');
      setMediaUrl(dataUrl);
      if (!mediaAlt.trim()) {
        setMediaAlt(file.name.replace(/\.[^.]+$/, ''));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process uploaded image.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clue) return;

    const mediaCheck = sanitizeMediaUrl(mediaType, mediaUrl, mediaAlt);
    if (!mediaCheck.valid) {
      setError(mediaCheck.error ?? 'Invalid media URL.');
      return;
    }

    onSave({
      ...clue,
      value: Math.max(0, Math.round(Number.isFinite(value) ? value : 200)),
      clue: clueText.trim(),
      answer: answerText.trim(),
      quote: quoteText.trim() || undefined,
      media: mediaCheck.media,
      dailyDouble,
    });
    onClose();
  };

  const previewCheck = sanitizeMediaUrl(mediaType, mediaUrl, mediaAlt);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} style={{ inlineSize: 'min(94dvw, 640px)' }}>
      <div className="dialog-head">
        <h1 id={titleId}>
          Edit Clue — {categoryTitle} (${value})
        </h1>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div className="dialog-body">
          <div className="form-grid">
            {error && <div className="alert-banner">{error}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', alignItems: 'end' }}>
              <div className="field">
                <label htmlFor="clue-value-input">Dollar Value ($)</label>
                <input
                  id="clue-value-input"
                  type="number"
                  min={0}
                  step={100}
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                />
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.55rem 0.75rem',
                  borderRadius: 8,
                  border: '1px solid var(--studio-border)',
                  background: '#080d22',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={dailyDouble}
                  onChange={(e) => setDailyDouble(e.target.checked)}
                />
                Daily Double (optional)
              </label>
            </div>

            <div className="field">
              <label htmlFor="clue-text-input">Clue (Prompt shown to players)</label>
              <textarea
                id="clue-text-input"
                autoFocus
                placeholder="Write the clue text..."
                value={clueText}
                onChange={(e) => setClueText(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="clue-answer-input">Correct Response</label>
              <input
                id="clue-answer-input"
                type="text"
                placeholder="e.g., What is..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="clue-quote-input">Optional Quote / Excerpt Block</label>
              <input
                id="clue-quote-input"
                type="text"
                placeholder="Optional highlighted quote shown above the clue..."
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="clue-media-type">Rich Media Attachment</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <select
                  id="clue-media-type"
                  value={mediaType}
                  onChange={(e) => {
                    const nextType = e.target.value as MediaType;
                    setMediaType(nextType);
                    if (nextType === 'none') {
                      setMediaUrl('');
                      setMediaAlt('');
                    }
                    setError(null);
                  }}
                >
                  <option value="none">None</option>
                  <option value="image">Image (Upload or URL)</option>
                  <option value="audio">Audio URL</option>
                  <option value="youtube">YouTube Video URL</option>
                </select>

                {mediaType !== 'none' && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setMediaType('none');
                      setMediaUrl('');
                      setMediaAlt('');
                    }}
                  >
                    <Trash2 size={14} />
                    Remove Media
                  </button>
                )}
              </div>
            </div>

            {mediaType === 'image' && (
              <div
                className={`dropzone ${dragActive ? 'dropzone--active' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  void handleImageFiles(e.dataTransfer.files);
                }}
              >
                <Upload size={18} color="var(--j-gold)" />
                <span>Drag & drop an image here (auto-compressed for export), or</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose Image File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => void handleImageFiles(e.target.files)}
                />
              </div>
            )}

            {mediaType !== 'none' && (
              <>
                <div className="field">
                  <label htmlFor="clue-media-url">
                    {mediaType === 'youtube'
                      ? 'YouTube Link (watch, share, or shorts URL)'
                      : mediaType === 'audio'
                        ? 'Audio File URL (https://...mp3)'
                        : 'Image URL (or auto-filled data URL from upload)'}
                  </label>
                  <input
                    id="clue-media-url"
                    type="text"
                    placeholder="https://..."
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                  />
                </div>

                {mediaType === 'image' && (
                  <div className="field">
                    <label htmlFor="clue-media-alt">Image Alt Text (optional)</label>
                    <input
                      id="clue-media-alt"
                      type="text"
                      placeholder="Describe the image for accessibility"
                      value={mediaAlt}
                      onChange={(e) => setMediaAlt(e.target.value)}
                    />
                  </div>
                )}

                {previewCheck.valid && previewCheck.media && (
                  <div
                    style={{
                      padding: '0.65rem',
                      borderRadius: 8,
                      background: '#05091d',
                      border: '1px solid var(--studio-border)',
                      display: 'flex',
                      justifyContent: 'center',
                    }}
                  >
                    {previewCheck.media.type === 'image' && (
                      <img
                        src={previewCheck.media.url}
                        alt={previewCheck.media.alt || 'Preview'}
                        style={{ maxHeight: 160, maxWidth: '100%', objectFit: 'contain', borderRadius: 6 }}
                      />
                    )}
                    {previewCheck.media.type === 'audio' && (
                      <audio controls src={previewCheck.media.url} style={{ width: '100%' }} />
                    )}
                    {previewCheck.media.type === 'youtube' && (
                      <div style={{ width: '100%', maxWidth: 320, aspectRatio: '16 / 9' }}>
                        <iframe
                          src={previewCheck.media.url}
                          title="Video preview"
                          style={{ width: '100%', height: '100%', border: 0, borderRadius: 6 }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="dialog-foot">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-gold">
            Save Clue
          </button>
        </div>
      </form>
    </dialog>
  );
}
