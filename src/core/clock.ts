/**
 * The game's notion of "now". Everything time-based (offline earnings, daily bonus, login
 * streak, ad pacing) reads this instead of Date.now(), so the dev-only debug menu can skip time.
 * The offset is always 0 in production builds.
 */
let offsetMs = 0;

export const clock = {
  now(): number {
    return Date.now() + offsetMs;
  },
  /** Dev tools only: pretend `ms` milliseconds have passed. */
  advance(ms: number): void {
    offsetMs += Math.max(0, ms);
  },
  get offsetMs(): number {
    return offsetMs;
  },
};
