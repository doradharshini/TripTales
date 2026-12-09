/** Bouncing bow shown while a page is loading. */
function BowLoader({ text = "Tying the ribbon…" }) {
  return (
    <div className="bow-loader" role="status" aria-live="polite">
      <span className="bow-loader__bow" aria-hidden="true">🎀</span>
      <span className="bow-loader__shadow" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}

export default BowLoader;
