import type { AdRules } from '../../core/ads/adPolicy';

/**
 * Ad pacing for the Full Launch build (ads are compiled out of every other build). The rules
 * behind these numbers are in docs/playbook/05-ads.md; they are starting points to tune.
 *
 * The empty starting game has one ad moment: a midgame ad at the break between a run and the
 * results (`PlayScene.endRun`). To add rewarded offers, name them here and give them rules:
 *
 *   export type RewardedKind = 'doubleReward' | 'extraLife';
 *   rewarded: {
 *     // On the results screen: "watch a video to double this run's reward".
 *     doubleReward: { minTotalRuns: 2, minIntervalMs: 3 * 60_000, minValue: 10 },
 *     // During a run, when it is lost: "watch a video to keep going". Once per run.
 *     extraLife: { minTotalRuns: 2, minIntervalMs: 5 * 60_000, duringRun: true },
 *   },
 *
 * then use `ads.canOffer(kind, runs, value)`, `ads.markOffered(kind)` and
 * `await ads.showRewarded()` (true only if the ad played to the end) in your scenes.
 */
export type RewardedKind = never;

export const AD_RULES: AdRules<RewardedKind> = {
  midgame: {
    minTotalRuns: 3,
    minSessionMs: 3 * 60_000,
    minIntervalMs: 3 * 60_000,
  },
  rewarded: {},
};
