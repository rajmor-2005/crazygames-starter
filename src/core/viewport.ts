/**
 * Responsive viewport maths. Engine-free so it can be unit-tested.
 *
 * - The canvas backing store is rendered at device resolution (CSS size × DPR, capped), so
 *   text and vector art stay crisp on high-DPI phones.
 * - Scenes never think in device pixels. They lay out in *design units* (DU): the viewport's
 *   short side is `designShortSide` DU on roomy screens and `compactShortSide` DU on phones,
 *   so phones get proportionally bigger text and tap targets. The long side grows with the
 *   aspect ratio: a 1216×684 iframe is 960×540 DU; a portrait phone is about 460×1000 DU.
 * - Near-square windows would leave too little room along the long side for the layouts, so
 *   the long side never drops below `minLongSide` DU: such windows zoom out a little instead.
 * - A camera zoom of `zoom` maps DU to canvas pixels.
 */

export interface ViewportOptions {
  /** Design units along the short side on roomy screens (tablets, desktop iframes). */
  readonly designShortSide: number;
  /** Design units along the short side on small screens: fewer units make the UI bigger. */
  readonly compactShortSide?: number;
  /** Short side (CSS px) at or below which `compactShortSide` is used… */
  readonly compactBelowCss?: number;
  /** …and at or above which `designShortSide` is used (linear blend in between). */
  readonly fullAboveCss?: number;
  /** Fewest design units along the long side (near-square windows zoom out to fit this). */
  readonly minLongSide?: number;
  /** Upper bound for the device pixel ratio used for the backing store. */
  readonly maxDpr: number;
}

/** Design units for a short side of `cssShort` CSS pixels. */
export function designUnitsForShortSide(cssShort: number, options: ViewportOptions): number {
  const full = options.designShortSide;
  const compact = options.compactShortSide ?? full;
  const lo = options.compactBelowCss ?? 0;
  const hi = options.fullAboveCss ?? 0;
  if (compact === full || hi <= lo) return full;
  const t = clamp((cssShort - lo) / (hi - lo), 0, 1);
  return compact + (full - compact) * t;
}

export type Orientation = 'landscape' | 'portrait';

export interface Viewport {
  /** Size of the game container in CSS pixels. */
  readonly cssWidth: number;
  readonly cssHeight: number;
  /** Effective device pixel ratio (clamped to [1, maxDpr]). */
  readonly dpr: number;
  /** Canvas backing-store size in device pixels. */
  readonly pixelWidth: number;
  readonly pixelHeight: number;
  /** Canvas pixels per design unit (the UI camera zoom). */
  readonly zoom: number;
  /** CSS pixels per design unit: use it to check tap-target and font sizes. */
  readonly cssPerUnit: number;
  /** Visible size in design units (see `designUnitsForShortSide` and `minLongSide`). */
  readonly width: number;
  readonly height: number;
  readonly orientation: Orientation;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeViewport(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  options: ViewportOptions,
): Viewport {
  const w = Math.max(1, Math.floor(finiteOr(cssWidth, 1)));
  const h = Math.max(1, Math.floor(finiteOr(cssHeight, 1)));
  const dpr = clamp(finiteOr(devicePixelRatio, 1), 1, Math.max(1, options.maxDpr));

  const pixelWidth = Math.max(1, Math.round(w * dpr));
  const pixelHeight = Math.max(1, Math.round(h * dpr));
  const shortCss = Math.min(w, h);
  const aspect = Math.max(w, h) / shortCss;
  const shortUnits = Math.max(
    designUnitsForShortSide(shortCss, options),
    (options.minLongSide ?? 0) / aspect,
  );
  const zoom = Math.min(pixelWidth, pixelHeight) / shortUnits;

  return {
    cssWidth: w,
    cssHeight: h,
    dpr,
    pixelWidth,
    pixelHeight,
    zoom,
    cssPerUnit: zoom / dpr,
    width: pixelWidth / zoom,
    height: pixelHeight / zoom,
    orientation: w >= h ? 'landscape' : 'portrait',
  };
}

/** True when two viewports would render identically (used to skip redundant resizes). */
export function sameViewport(a: Viewport, b: Viewport): boolean {
  return a.pixelWidth === b.pixelWidth && a.pixelHeight === b.pixelHeight && a.dpr === b.dpr;
}
