import { describe, expect, it } from 'vitest';
import { FixedStepRunner } from '../src/core/fixedStep';
import { createRng, pickWeighted } from '../src/core/random';

describe('FixedStepRunner', () => {
  it('runs a whole number of steps and returns the interpolation factor', () => {
    const runner = new FixedStepRunner(0.01);
    let steps = 0;
    const alpha = runner.advance(0.025, () => steps++);
    expect(steps).toBe(2);
    expect(alpha).toBeCloseTo(0.5);
  });

  it('caps long frames so a resumed tab does not fast-forward', () => {
    const runner = new FixedStepRunner(0.01, 0.25);
    let steps = 0;
    runner.advance(30, () => steps++);
    expect(steps).toBe(25);
  });

  it('gives the same number of steps at 60, 144 and 165 Hz', () => {
    for (const hz of [60, 144, 165]) {
      const runner = new FixedStepRunner(1 / 60);
      let steps = 0;
      for (let frame = 0; frame < hz * 2; frame++) runner.advance(1 / hz, () => steps++);
      expect(steps, `${String(hz)} Hz`).toBe(120);
    }
  });
});

describe('seeded random', () => {
  it('repeats exactly for the same seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const seqA = Array.from({ length: 5 }, () => a.next());
    const seqB = Array.from({ length: 5 }, () => b.next());
    expect(seqA).toEqual(seqB);
    expect(new Set(seqA).size).toBe(5);
  });

  it('keeps ranges and integers in bounds', () => {
    const rng = createRng(1);
    for (let i = 0; i < 1000; i++) {
      const r = rng.range(2, 3);
      const n = rng.int(1, 6);
      expect(r).toBeGreaterThanOrEqual(2);
      expect(r).toBeLessThan(3);
      expect(Number.isInteger(n) && n >= 1 && n <= 6).toBe(true);
    }
  });

  it('picks by weight and never picks a zero weight', () => {
    const rng = createRng(3);
    const counts = { a: 0, b: 0, c: 0 };
    const weights = { a: 1, b: 3, c: 0 };
    for (let i = 0; i < 4000; i++) {
      counts[pickWeighted(['a', 'b', 'c'] as const, (k) => weights[k], rng)] += 1;
    }
    expect(counts.c).toBe(0);
    expect(counts.b / counts.a).toBeGreaterThan(2.5);
    expect(counts.b / counts.a).toBeLessThan(3.5);
  });
});
