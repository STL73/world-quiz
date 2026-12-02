// The same rule as the backend's scoring.js: every 100 stars is a level
const STARS_PER_LEVEL = 100;

// How far a player is through their level: the stars still needed and the share done, 0 to 100
export function levelProgress(starTokens) {
  const into = starTokens % STARS_PER_LEVEL;
  return { needed: STARS_PER_LEVEL - into, percent: (into / STARS_PER_LEVEL) * 100 };
}
