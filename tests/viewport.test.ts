import { describe, expect, it } from 'vitest';
import { COMPACT_SHORT_SIDE, DESIGN_SHORT_SIDE, VIEWPORT_OPTIONS } from '../src/config';
import { computeViewport, sameViewport } from '../src/core/viewport';

const options = VIEWPORT_OPTIONS;

/** Iframe sizes CrazyGames lists under "readable content" (requirements/gameplay). */
const CRAZYGAMES_SIZES: readonly (readonly [number, number])[] = [
  [907, 510],
  [1216, 684],
  [1077, 606],
  [821, 462],
  [1366, 768],
  [1920, 1080],
  [1536, 864],
  [1280, 720],
  [800, 450],
  [1080, 607],
];

describe('computeViewport', () => {
  it('maps a roomy 16:9 iframe to 960×540 design units', () => {
    const vp = computeViewport(1216, 684, 1, options);
    expect(vp.orientation).toBe('landscape');
    expect(vp.height).toBeCloseTo(DESIGN_SHORT_SIDE);
    expect(vp.width).toBeCloseTo(960, 0);
    expect(vp.pixelWidth).toBe(1216);
  });

  it('gives phones fewer design units, so the UI is bigger', () => {
    const vp = computeViewport(390, 844, 3, options);
    expect(vp.orientation).toBe('portrait');
    expect(vp.dpr).toBe(2);
    expect([vp.pixelWidth, vp.pixelHeight]).toEqual([780, 1688]);
    expect(vp.width).toBeCloseTo(COMPACT_SHORT_SIDE);
    expect(vp.cssPerUnit).toBeCloseTo(390 / COMPACT_SHORT_SIDE);
  });

  it('keeps body text (20 DU) at 16+ CSS px on every listed CrazyGames iframe', () => {
    for (const [w, h] of CRAZYGAMES_SIZES) {
      const vp = computeViewport(w, h, 1, options);
      expect(20 * vp.cssPerUnit, `${String(w)}x${String(h)}`).toBeGreaterThanOrEqual(16);
    }
  });

  it('keeps text readable on phones down to 360 px wide', () => {
    for (const [w, h] of [
      [360, 640],
      [375, 667],
      [390, 844],
      [640, 360],
    ] as const) {
      const vp = computeViewport(w, h, 2, options);
      // Body text (20 DU) about 16 px; the smallest secondary text (16 DU) at least 12 px.
      expect(20 * vp.cssPerUnit, `${String(w)}x${String(h)}`).toBeGreaterThanOrEqual(15.5);
      expect(16 * vp.cssPerUnit, `${String(w)}x${String(h)}`).toBeGreaterThanOrEqual(12);
      // Tap targets of 58 DU stay at or above the 44 px guideline.
      expect(58 * vp.cssPerUnit, `${String(w)}x${String(h)}`).toBeGreaterThanOrEqual(44);
    }
  });

  it('zooms near-square windows out so the long side keeps room for the layout', () => {
    const square = computeViewport(700, 700, 1, options);
    expect(square.width).toBeCloseTo(options.minLongSide);
    expect(square.height).toBeCloseTo(options.minLongSide);
    const tablet = computeViewport(768, 1024, 2, options);
    expect(tablet.height).toBeCloseTo(options.minLongSide);
    expect(tablet.width).toBeCloseTo((options.minLongSide * 768) / 1024);
    // Wide screens and tall phones already have the room and are unaffected.
    expect(computeViewport(1216, 684, 1, options).height).toBeCloseTo(DESIGN_SHORT_SIDE);
    expect(computeViewport(390, 844, 3, options).width).toBeCloseTo(COMPACT_SHORT_SIDE);
  });

  it('survives degenerate input', () => {
    for (const [w, h, dpr] of [
      [0, 0, 0],
      [-5, 10, Number.NaN],
      [Number.POSITIVE_INFINITY, 300, 1],
    ] as const) {
      const vp = computeViewport(w, h, dpr, options);
      expect(vp.pixelWidth).toBeGreaterThanOrEqual(1);
      expect(vp.pixelHeight).toBeGreaterThanOrEqual(1);
      expect(Number.isFinite(vp.zoom)).toBe(true);
      expect(vp.zoom).toBeGreaterThan(0);
    }
  });

  it('never renders below 1× density', () => {
    expect(computeViewport(800, 600, 0.75, options).dpr).toBe(1);
  });

  it('detects identical viewports', () => {
    expect(
      sameViewport(computeViewport(800, 600, 1, options), computeViewport(800, 600, 1, options)),
    ).toBe(true);
    expect(
      sameViewport(computeViewport(800, 600, 1, options), computeViewport(800, 601, 1, options)),
    ).toBe(false);
  });
});
