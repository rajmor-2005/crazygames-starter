/**
 * Store cover layout rules, engine-free. CrazyGames overlays labels ("NEW", "HOT", …) on the
 * top-left corner of covers. The zones were measured from the Developer Portal's "Show label
 * zone" preview (2026-12-13), with a small safety margin. Re-measure if the portal changes.
 * Keep the title (and anything important) out of the zone.
 */
export const LABEL_ZONES = {
  landscape: { w: 0.41, h: 0.21 },
  square: { w: 0.36, h: 0.31 },
  portrait: { w: 0.42, h: 0.11 },
} as const;

export type CoverShape = keyof typeof LABEL_ZONES;

/** The cover sizes CrazyGames asks for (docs/playbook/09-store-assets.md). */
export const COVER_SIZES = [
  { name: 'landscape', width: 1920, height: 1080 },
  { name: 'portrait', width: 800, height: 1200 },
  { name: 'square', width: 800, height: 800 },
] as const;

export function coverShape(width: number, height: number): CoverShape {
  const aspect = width / height;
  return aspect >= 1.15 ? 'landscape' : aspect >= 0.8 ? 'square' : 'portrait';
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The label zone of a `width` × `height` cover, in the same units. */
export function labelZone(width: number, height: number): Rect {
  const zone = LABEL_ZONES[coverShape(width, height)];
  return { x: 0, y: 0, width: width * zone.w, height: height * zone.h };
}

/**
 * Where the title may go: right of the label zone on wide and square covers (in the top band),
 * below it on portrait covers. `margin` is kept from every edge and from the zone.
 */
export function titleArea(width: number, height: number, margin: number): Rect {
  const zone = labelZone(width, height);
  if (coverShape(width, height) === 'portrait') {
    return {
      x: margin,
      y: zone.height + margin,
      width: width - 2 * margin,
      height: height * 0.25,
    };
  }
  return {
    x: zone.width + margin,
    y: margin,
    width: width - zone.width - 2 * margin,
    height: Math.max(zone.height, height * 0.2) - margin,
  };
}

/** True when two rectangles overlap (to check that nothing important sits in the label zone). */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
