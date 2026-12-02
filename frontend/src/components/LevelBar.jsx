import { levelProgress } from "../lib/levels.js";

// The bar to the next level and the stars still needed, for a number of stars
function LevelBar({ starTokens }) {
  const { level, needed, percent } = levelProgress(starTokens);

  return (
    <>
      <div
        role="progressbar"
        aria-label={`Progress to level ${level + 1}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-teal" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted">
        {needed} stars to level {level + 1}
      </p>
    </>
  );
}

export default LevelBar;
