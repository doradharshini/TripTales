import { useMemo } from "react";

const SHAPES = ["🌸", "✿", "♡", "✦", "🌷"];

/** Gentle falling petals / sparkles (pure CSS animation, hidden for reduced-motion users). */
function Petals({ count = 16 }) {
  const petals = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      id: i,
      shape: SHAPES[i % SHAPES.length],
      left: `${(i * 97) % 100}%`,
      size: 14 + ((i * 7) % 16),
      delay: `${-((i * 1.7) % 12)}s`,
      duration: `${9 + ((i * 3) % 8)}s`,
    })),
    [count],
  );

  return (
    <div className="petals" aria-hidden="true">
      {petals.map((p) => (
        <span key={p.id} style={{ left: p.left, fontSize: p.size, animationDelay: p.delay, animationDuration: p.duration }}>
          {p.shape}
        </span>
      ))}
    </div>
  );
}

export default Petals;
