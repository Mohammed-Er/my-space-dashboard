export function EmptyState({ message, hint }) {
  return (
    <div className="empty-state">
      <p className="empty-state-message">{message}</p>
      {hint && <p className="empty-state-hint">{hint}</p>}
    </div>
  );
}
