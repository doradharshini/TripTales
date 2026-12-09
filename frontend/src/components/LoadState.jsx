/** Shimmering placeholders shown during the first load. */
export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="skeleton-grid" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <div className="skeleton skeleton--card" key={i} />)}
    </div>
  );
}

export function SkeletonRows({ count = 4 }) {
  return (
    <div aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => <div className="skeleton skeleton--row" key={i} />)}
    </div>
  );
}

/** Error box with a Retry button. */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="status-message status-message--error" role="alert">
      <p>{message}</p>
      {onRetry && <button className="retry-button" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}
