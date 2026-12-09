/** Cute empty / zero-result state: a big emoji, a handwritten title and an optional action. */
function EmptyState({ emoji = "🎀", title, text, children }) {
  return (
    <div className="empty-state">
      <span className="empty-state__emoji" aria-hidden="true">{emoji}</span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export default EmptyState;
