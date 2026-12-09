import { useEffect } from "react";

/** Small modal replacement for window.confirm. Escape / backdrop click cancels. */
function ConfirmDialog({ title, message, confirmLabel = "Delete", busy = false, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  return (
    <div className="confirm-backdrop" onClick={() => !busy && onCancel()}>
      <div className="confirm-card" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="confirm-card__actions">
          <button className="ghost-button" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="danger-solid" type="button" onClick={onConfirm} disabled={busy} autoFocus>
            {busy ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
