/**
 * When the Full Launch build may show or offer an ad. Pure rules over a small pacing record,
 * so they are unit-tested and a balance simulator can apply exactly the same ones. The numbers
 * live in the game (src/game/data/ads.ts); the reasons are in docs/playbook/05-ads.md:
 *
 * - midgame (interstitial) ads only at natural breaks, never during play, and not before a
 *   reasonable amount of play; at most one every 3 minutes (the SDK enforces this too);
 * - rewarded offers are optional, not shown every time, never chained;
 * - one break never gets more than one ad moment, and a "keep playing" offer during a run is
 *   never followed by a midgame ad at that run's break.
 */

export interface MidgameRules {
  /** No midgame ads until the player has finished this many runs in total… */
  readonly minTotalRuns: number;
  /** …and has played this long in the current visit, so a session never opens with an ad. */
  readonly minSessionMs: number;
  /** Gap since the last ad of any kind (the SDK's own minimum is 3 minutes). */
  readonly minIntervalMs: number;
}

export interface RewardedOfferRules {
  /** Offers start once the core loop is familiar. */
  readonly minTotalRuns: number;
  /** Gap between two offers of this kind, so it is not on every screen. */
  readonly minIntervalMs: number;
  /** Smallest reward worth offering (for example coins to double). */
  readonly minValue?: number;
  /**
   * Offered during play (a "continue?" or "refill" offer) rather than at the break. At most one
   * per run, and that run's break then gets no midgame ad.
   */
  readonly duringRun?: boolean;
}

export interface AdRules<K extends string> {
  readonly midgame: MidgameRules;
  readonly rewarded: Readonly<Record<K, RewardedOfferRules>>;
}

export interface AdPacing<K extends string> {
  /** Start of the current visit (ms). */
  readonly sessionStartAt: number;
  /** Last midgame request (whatever its outcome) or completed rewarded ad (ms). */
  lastAdAt: number | null;
  lastOfferAt: Partial<Record<K, number>>;
  /** A during-run offer was made in the current run (accepted or not). */
  offeredDuringRun: boolean;
  /** A break-time offer was made at the current break. */
  offeredThisBreak: boolean;
  /** A midgame ad played at the current break. */
  midgameThisBreak: boolean;
}

export function createAdPacing<K extends string>(now: number): AdPacing<K> {
  return {
    sessionStartAt: now,
    lastAdAt: null,
    lastOfferAt: {},
    offeredDuringRun: false,
    offeredThisBreak: false,
    midgameThisBreak: false,
  };
}

/** What a pacing check needs to know about the moment. */
export interface AdMoment {
  readonly now: number;
  /** Finished runs, including the one that just ended when called at its break. */
  readonly finishedRuns: number;
  /**
   * Development only: skip the time, run-count and value thresholds so every offer can be
   * tried at once. The one-ad-moment-per-break rules still apply.
   */
  readonly relaxed?: boolean;
}

function elapsedSince(at: number | null | undefined, now: number): number {
  return at === null || at === undefined ? Number.POSITIVE_INFINITY : now - at;
}

/** A new run starts: per-run and per-break flags reset. */
export function startRun<K extends string>(pacing: AdPacing<K>): void {
  pacing.offeredDuringRun = false;
  pacing.offeredThisBreak = false;
  pacing.midgameThisBreak = false;
}

/** The break after a run (run → results). */
export function canShowMidgame<K extends string>(
  pacing: Readonly<AdPacing<K>>,
  rules: AdRules<K>,
  moment: AdMoment,
): boolean {
  if (pacing.offeredDuringRun) return false;
  if (moment.relaxed) return true;
  const r = rules.midgame;
  return (
    moment.finishedRuns >= r.minTotalRuns &&
    moment.now - pacing.sessionStartAt >= r.minSessionMs &&
    elapsedSince(pacing.lastAdAt, moment.now) >= r.minIntervalMs
  );
}

/**
 * May the rewarded offer `kind` be shown now? `value` is what the reward is worth (coins to
 * double, for instance); leave it out for offers without a value.
 */
export function canOfferRewarded<K extends string>(
  pacing: Readonly<AdPacing<K>>,
  rules: AdRules<K>,
  kind: K,
  moment: AdMoment,
  value?: number,
): boolean {
  const r = rules.rewarded[kind];
  if (r.duringRun === true) {
    if (pacing.offeredDuringRun) return false;
  } else if (pacing.offeredDuringRun || pacing.offeredThisBreak || pacing.midgameThisBreak) {
    return false;
  }
  if (value !== undefined && value <= 0) return false;
  if (moment.relaxed) return true;
  return (
    moment.finishedRuns >= r.minTotalRuns &&
    (r.minValue === undefined || (value ?? 0) >= r.minValue) &&
    elapsedSince(pacing.lastOfferAt[kind], moment.now) >= r.minIntervalMs
  );
}

/** Call when an offer is shown, whatever the player then chooses. */
export function recordOffer<K extends string>(
  pacing: AdPacing<K>,
  rules: AdRules<K>,
  kind: K,
  now: number,
): void {
  pacing.lastOfferAt[kind] = now;
  if (rules.rewarded[kind].duringRun === true) pacing.offeredDuringRun = true;
  else pacing.offeredThisBreak = true;
}

/** A midgame ad was requested. `played` is true if it actually started. */
export function recordMidgame<K extends string>(
  pacing: AdPacing<K>,
  now: number,
  played: boolean,
): void {
  pacing.lastAdAt = now;
  if (played) pacing.midgameThisBreak = true;
}

/** A rewarded ad played to the end (it also counts towards the midgame interval). */
export function recordRewardedWatched<K extends string>(pacing: AdPacing<K>, now: number): void {
  pacing.lastAdAt = now;
}
