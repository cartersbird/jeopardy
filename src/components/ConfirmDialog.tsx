import { useEffect, useId, useRef } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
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
      const value = dialog.returnValue;
      dialog.returnValue = '';
      if (value === 'confirm') {
        onConfirm();
      } else {
        onCancel();
      }
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onConfirm, onCancel]);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}>
      <div className="dialog-head">
        <h1 id={titleId}>{title}</h1>
      </div>
      <div className="dialog-body">
        <p style={{ margin: 0, color: '#cbd5e1' }}>{message}</p>
      </div>
      <form method="dialog" className="dialog-foot">
        <button type="submit" value="cancel" className="btn" autoFocus>
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={danger ? 'btn btn-danger' : 'btn btn-gold'}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
