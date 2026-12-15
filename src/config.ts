/**
 * A game's global constants (`npm run init-game` sets the title and id). Values here are
 * placeholders until a game is created from the kit. Keep this module free of
 * `import.meta.env` and Phaser so it can also be imported by `vite.config.ts` and Node tools.
 */

/**
 * Player-facing title: the HTML `<title>`, the cover and the home screen.
 * Before submitting, search CrazyGames to make sure the name is not already taken.
 */
export const GAME_TITLE = 'My Game';

/**
 * Stable machine id: save keys (`<id>:save`) and release zip names. Never change it after
 * launch, or every player loses their progress.
 */
export const GAME_ID = 'my-game';

/** Page and canvas clear colour (keep in step with index.html). */
export const BACKGROUND_COLOR = '#14213d';

/**
 * Layout is done in "design units" (DU). The viewport's short side is DESIGN_SHORT_SIDE DU on
 * roomy screens and COMPACT_SHORT_SIDE DU on phones (fewer units = bigger UI), blending in
 * between. See `src/core/viewport.ts`.
 */
export const DESIGN_SHORT_SIDE = 540;
export const COMPACT_SHORT_SIDE = 460;

/** Highest device-pixel-ratio we render at; beyond 2× phones pay fill-rate for little gain. */
export const MAX_DEVICE_PIXEL_RATIO = 2;

/** Options for `computeViewport`, shared by the game and its tests. */
export const VIEWPORT_OPTIONS = {
  designShortSide: DESIGN_SHORT_SIDE,
  compactShortSide: COMPACT_SHORT_SIDE,
  compactBelowCss: 420,
  fullAboveCss: 600,
  minLongSide: 820,
  maxDpr: MAX_DEVICE_PIXEL_RATIO,
} as const;

/** Our own build budget. CrazyGames allows far more, but small builds load faster. */
export const BUILD_BUDGET_BYTES = 5 * 1024 * 1024;
