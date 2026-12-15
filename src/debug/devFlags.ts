/**
 * Development-only switches read from the URL. Every flag is inert in production builds.
 * - `?timescale=3` runs play 3× faster (quick playtests; the simulation stays fixed-step).
 * - `?cover=1` shows the store cover art instead of the game (tools/store/assets.mjs);
 *   add `&zones=1` to outline CrazyGames' label zone.
 * - `?demo=1` attract mode for recordings: the game presses its own buttons (and, in your game,
 *   an autopilot should play) for tools/store/videos.mjs.
 */
function readNumber(name: string, fallback: number, min: number, max: number): number {
  if (!import.meta.env.DEV) return fallback;
  const raw = new URLSearchParams(window.location.search).get(name);
  const value = raw === null ? Number.NaN : Number(raw);
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export const DEV_TIME_SCALE = readNumber('timescale', 1, 0.1, 10);
export const DEV_COVER = readNumber('cover', 0, 0, 1) === 1;
export const DEV_DEMO = readNumber('demo', 0, 0, 1) === 1;
