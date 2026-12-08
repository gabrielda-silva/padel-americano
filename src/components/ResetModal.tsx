interface ResetModalProps {
  onKeepPlayers: () => void;
  onFullReset: () => void;
  onCancel: () => void;
}

export function ResetModal({ onKeepPlayers, onFullReset, onCancel }: ResetModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="modal-card">
        <h3 id="reset-modal-title">Reset Tournament?</h3>
        <p className="modal-body-text">
          All current scores, matchups, and timer progress will be cleared. This cannot be undone.
        </p>
        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onKeepPlayers}>
            Reset &amp; Keep Player Names
          </button>
          <button type="button" className="btn-danger" onClick={onFullReset}>
            Full Reset (Defaults)
          </button>
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
