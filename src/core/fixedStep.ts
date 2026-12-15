const STEP_EPSILON = 1e-9;

/**
 * Turns variable frame times into a whole number of fixed simulation steps (the classic
 * accumulator loop). Physics then behaves identically at 30, 60, 144 or 165 fps.
 */
export class FixedStepRunner {
  private accumulator = 0;

  /**
   * @param step     Simulation step in seconds.
   * @param maxFrame Longest frame we catch up on. A tab that resumes after a long pause
   *                 must not run a burst of hundreds of steps.
   */
  constructor(
    readonly step: number,
    readonly maxFrame = 0.25,
  ) {}

  /**
   * Runs as many steps as `frameSeconds` covers and returns the interpolation factor (0–1)
   * between the previous and the current step, for smooth rendering.
   */
  advance(frameSeconds: number, onStep: (dt: number) => void): number {
    this.accumulator += Math.min(Math.max(frameSeconds, 0), this.maxFrame);
    // The epsilon stops floating-point drift (0.25 - 24 × 0.01 = 0.00999…) from dropping steps.
    while (this.accumulator >= this.step - STEP_EPSILON) {
      onStep(this.step);
      this.accumulator -= this.step;
    }
    return Math.max(0, this.accumulator) / this.step;
  }

  reset(): void {
    this.accumulator = 0;
  }
}
