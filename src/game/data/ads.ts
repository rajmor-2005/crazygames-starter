import type { AdRules } from '../../core/ads/adPolicy';

/**
 * Ad pacing for the Full Launch build (ads are compiled out of every other build). The rules
 * behind these numbers are in docs/playbook/05-ads.md. Rewarded offers in this game:
 * - `doubleCoins`: on the results screen, "watch a video to double the coins of this run";
 * - `extraLife`: during a run, when the last life is lost, "watch a video to keep going".
 */
export type RewardedKind = 'doubleCoins' | 'extraLife';

export const AD_RULES: AdRules<RewardedKind> = {
  midgame: {
    minTotalRuns: 3,
    minSessionMs: 3 * 60_000,
    minIntervalMs: 3 * 60_000,
  },
  rewarded: {
    doubleCoins: { minTotalRuns: 2, minIntervalMs: 3 * 60_000, minValue: 10 },
    // A second chance, not a way past your limits: once per run, and not too often.
    extraLife: { minTotalRuns: 2, minIntervalMs: 5 * 60_000, duringRun: true },
  },
};
