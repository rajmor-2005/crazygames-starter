/**
 * Startup timing marks (the standard User Timing API), kept in production builds so the QA
 * scripts measure the real thing: `performance.getEntriesByName('game:first-frame')`.
 * Each costs nothing measurable and records no personal data.
 */
export const PerfMark = {
  /** main() starts: the bundle has downloaded and parsed. */
  boot: 'game:boot',
  texturesStart: 'game:textures-start',
  texturesReady: 'game:textures-ready',
  /** The home screen (with the PLAY button) has been drawn once. */
  firstFrame: 'game:first-frame',
  /** The first frame of actual play has been drawn. */
  firstPlay: 'game:first-play',
} as const;

/** Records `name` the first time only. Never throws (old browsers, odd embeds). */
export function markOnce(name: string): void {
  try {
    if (performance.getEntriesByName(name).length === 0) performance.mark(name);
  } catch {
    // Timing is diagnostics only.
  }
}
