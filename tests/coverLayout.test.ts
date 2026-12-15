import { describe, expect, it } from 'vitest';
import {
  COVER_SIZES,
  coverShape,
  labelZone,
  LABEL_ZONES,
  overlaps,
  titleArea,
} from '../src/core/coverLayout';

describe('cover layout', () => {
  it('knows the shape of every required cover size', () => {
    expect(COVER_SIZES.map((c) => coverShape(c.width, c.height))).toEqual([
      'landscape',
      'portrait',
      'square',
    ]);
  });

  it('measures the label zone as a share of the cover', () => {
    expect(labelZone(1920, 1080)).toEqual({
      x: 0,
      y: 0,
      width: 1920 * LABEL_ZONES.landscape.w,
      height: 1080 * LABEL_ZONES.landscape.h,
    });
  });

  it('never puts the title area inside the label zone', () => {
    for (const { width, height } of [...COVER_SIZES, { width: 1080, height: 1620 }]) {
      const area = titleArea(width, height, Math.min(width, height) * 0.025);
      expect(overlaps(area, labelZone(width, height)), `${String(width)}x${String(height)}`).toBe(
        false,
      );
      expect(area.width).toBeGreaterThan(width * 0.5);
      expect(area.x + area.width).toBeLessThanOrEqual(width);
    }
  });
});
