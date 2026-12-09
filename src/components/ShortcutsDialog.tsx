import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string; action: string }> = [
  { keys: 'Space', action: 'Reveal / hide answer on active clue' },
  { keys: 'Esc', action: 'Close active clue and mark it answered' },
  { keys: 'T', action: 'Start or pause the countdown timer' },
  { keys: 'N', action: 'Pass turn to next team & reset timer' },
  { keys: '1 – 6', action: 'Award active clue value to Team 1–6' },
  { keys: 'Shift + 1 – 6', action: 'Deduct active clue value from Team 1–6' },
  { keys: 'Z', action: 'Undo last score adjustment' },
  { keys: 'M', action: 'Mute / unmute sound effects & music' },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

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

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}>
      <div className="dialog-head">
        <h1 id={titleId}>Host Keyboard Shortcuts</h1>
        <form method="dialog">
          <button type="submit" value="close" className="btn btn-ghost btn-sm" aria-label="Close">
            <X size={16} />
          </button>
        </form>
      </div>
      <div className="dialog-body">
        <div style={{ display: 'grid', gap: '0.55rem' }}>
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                padding: '0.45rem 0.65rem',
                borderRadius: 8,
                background: 'rgba(255,255,255,0.04)',
              }}
            >
              <span style={{ color: '#e2e8f0', fontSize: '0.9rem' }}>{item.action}</span>
              <kbd
                style={{
                  padding: '0.2rem 0.55rem',
                  borderRadius: 6,
                  background: '#080d22',
                  border: '1px solid rgba(255,204,0,0.4)',
                  color: 'var(--j-gold)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
      <form method="dialog" className="dialog-foot">
        <button type="submit" value="close" className="btn btn-gold" autoFocus>
          Got it
        </button>
      </form>
    </dialog>
  );
}
