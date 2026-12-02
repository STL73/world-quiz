// The same rule as the backend's scoring.js: every 100 stars is a level
const STARS_PER_LEVEL = 100;

// A player's level, the stars still needed for the next, and the share of this level done, 0 to 100
export function levelProgress(starTokens) {
  const into = starTokens % STARS_PER_LEVEL;
  return {
    level: Math.floor(starTokens / STARS_PER_LEVEL) + 1,
    needed: STARS_PER_LEVEL - into,
    percent: (into / STARS_PER_LEVEL) * 100,
  };
}
