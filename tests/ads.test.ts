import { describe, expect, it, vi } from 'vitest';
import {
  canOfferRewarded,
  canShowMidgame,
  createAdPacing,
  recordMidgame,
  recordOffer,
  recordRewardedWatched,
  startRun,
  type AdRules,
} from '../src/core/ads/adPolicy';
import { AdService } from '../src/core/ads/AdService';
import type { AdResult, PlatformService } from '../src/core/platform/PlatformService';
import { MemoryStore } from '../src/core/save/SaveService';

type Kind = 'double' | 'revive';
const MIN = 60_000;
const RULES: AdRules<Kind> = {
  midgame: { minTotalRuns: 3, minSessionMs: 3 * MIN, minIntervalMs: 3 * MIN },
  rewarded: {
    double: { minTotalRuns: 2, minIntervalMs: 4 * MIN, minValue: 10 },
    revive: { minTotalRuns: 2, minIntervalMs: 5 * MIN, duringRun: true },
  },
};
const T0 = 1_000_000;

describe('ad pacing rules', () => {
  it('shows no midgame ad early in the session or before enough runs', () => {
    const p = createAdPacing<Kind>(T0);
    expect(canShowMidgame(p, RULES, { now: T0 + 10 * MIN, finishedRuns: 2 })).toBe(false);
    expect(canShowMidgame(p, RULES, { now: T0 + 2 * MIN, finishedRuns: 9 })).toBe(false);
    expect(canShowMidgame(p, RULES, { now: T0 + 3 * MIN, finishedRuns: 3 })).toBe(true);
  });

  it('keeps 3 minutes between ads of any kind', () => {
    const p = createAdPacing<Kind>(T0);
    recordMidgame(p, T0 + 5 * MIN, true);
    startRun(p);
    expect(canShowMidgame(p, RULES, { now: T0 + 7 * MIN, finishedRuns: 9 })).toBe(false);
    expect(canShowMidgame(p, RULES, { now: T0 + 8 * MIN, finishedRuns: 9 })).toBe(true);
    recordRewardedWatched(p, T0 + 8 * MIN);
    expect(canShowMidgame(p, RULES, { now: T0 + 9 * MIN, finishedRuns: 9 })).toBe(false);
  });

  it('never pairs a midgame ad with a reward offer on the same break', () => {
    const p = createAdPacing<Kind>(T0);
    const moment = { now: T0 + 20 * MIN, finishedRuns: 9 };
    recordMidgame(p, moment.now, true);
    expect(canOfferRewarded(p, RULES, 'double', moment, 50)).toBe(false);
    startRun(p);
    expect(canOfferRewarded(p, RULES, 'double', moment, 50)).toBe(true);
  });

  it('blocks the midgame ad after a during-run offer, and allows one such offer per run', () => {
    const p = createAdPacing<Kind>(T0);
    const moment = { now: T0 + 20 * MIN, finishedRuns: 9 };
    expect(canOfferRewarded(p, RULES, 'revive', moment)).toBe(true);
    recordOffer(p, RULES, 'revive', moment.now);
    expect(canOfferRewarded(p, RULES, 'revive', moment)).toBe(false);
    expect(canShowMidgame(p, RULES, moment)).toBe(false);
    expect(canOfferRewarded(p, RULES, 'double', moment, 50)).toBe(false);
  });

  it('respects minimum runs, value and the gap between offers', () => {
    const p = createAdPacing<Kind>(T0);
    expect(canOfferRewarded(p, RULES, 'double', { now: T0, finishedRuns: 1 }, 50)).toBe(false);
    expect(canOfferRewarded(p, RULES, 'double', { now: T0, finishedRuns: 2 }, 9)).toBe(false);
    expect(canOfferRewarded(p, RULES, 'double', { now: T0, finishedRuns: 2 }, 10)).toBe(true);
    recordOffer(p, RULES, 'double', T0);
    startRun(p);
    expect(canOfferRewarded(p, RULES, 'double', { now: T0 + MIN, finishedRuns: 3 }, 50)).toBe(
      false,
    );
    expect(canOfferRewarded(p, RULES, 'double', { now: T0 + 4 * MIN, finishedRuns: 3 }, 50)).toBe(
      true,
    );
  });

  it('relaxed (dev) pacing skips thresholds but never the one-moment rule or empty rewards', () => {
    const p = createAdPacing<Kind>(T0);
    const relaxed = { now: T0, finishedRuns: 0, relaxed: true };
    expect(canShowMidgame(p, RULES, relaxed)).toBe(true);
    expect(canOfferRewarded(p, RULES, 'double', relaxed, 1)).toBe(true);
    expect(canOfferRewarded(p, RULES, 'double', relaxed, 0)).toBe(false);
    recordMidgame(p, T0, true);
    expect(canOfferRewarded(p, RULES, 'double', relaxed, 1)).toBe(false);
  });
});

/** A platform whose ads behave as scripted. */
function fakePlatform(answer: () => Promise<AdResult>, available = true): PlatformService {
  return {
    id: 'crazygames',
    environment: 'local',
    init: () => Promise.resolve(),
    loadingStart: () => undefined,
    loadingStop: () => undefined,
    gameplayStart: () => undefined,
    gameplayStop: () => undefined,
    happyTime: () => undefined,
    reportProgress: () => undefined,
    adsAvailable: available,
    adBlocked: !available,
    showMidgameAd: (onStart) => {
      onStart?.();
      return answer();
    },
    showRewardedAd: (onStart) => {
      onStart?.();
      return answer();
    },
    muted: false,
    onMutedChange: () => undefined,
    createStore: () => new MemoryStore(),
  };
}

function adService(platform: PlatformService, enabled = true) {
  const events: string[] = [];
  const clock = { now: T0 };
  const service = new AdService<Kind>(platform, enabled, RULES, () => clock.now, {
    onBusy: (busy) => events.push(busy ? 'busy' : 'idle'),
    onPlaying: (playing) => events.push(playing ? 'pause+mute' : 'resume'),
  });
  return { service, events, clock };
}

describe('AdService', () => {
  it('grants a reward only for an ad that played to the end', async () => {
    const done = adService(fakePlatform(() => Promise.resolve({ status: 'completed' })));
    expect(await done.service.showRewarded()).toBe(true);
    expect(done.events).toEqual(['busy', 'pause+mute', 'resume', 'idle']);

    const failed = adService(
      fakePlatform(() => Promise.resolve({ status: 'unavailable', reason: 'unfilled' })),
    );
    expect(await failed.service.showRewarded()).toBe(false);

    const threw = adService(fakePlatform(() => Promise.reject(new Error('boom'))));
    expect(await threw.service.showRewarded()).toBe(false);
    expect(threw.events.at(-1)).toBe('idle');
  });

  it('does nothing in a build without ads', async () => {
    const answer = vi.fn(() => Promise.resolve<AdResult>({ status: 'completed' }));
    const { service, events } = adService(fakePlatform(answer), false);
    expect(service.canOffer('double', 9, 50)).toBe(false);
    expect(await service.showRewarded()).toBe(false);
    await service.midgameBreak(9);
    expect(answer).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('shows the ad-blocker notice instead of the offer, with the same pacing', () => {
    const { service } = adService(
      fakePlatform(() => Promise.resolve({ status: 'completed' }), false),
    );
    expect(service.canOffer('double', 9, 50)).toBe(false);
    expect(service.offerBlocked('double', 9, 50)).toBe(true);
    service.markOffered('double');
    expect(service.offerBlocked('double', 9, 50)).toBe(false);
  });

  it('plays a midgame ad at the break only when the pacing allows', async () => {
    const answer = vi.fn(() => Promise.resolve<AdResult>({ status: 'completed' }));
    const { service, clock } = adService(fakePlatform(answer));
    clock.now += 10 * MIN;
    await service.midgameBreak(1);
    expect(answer).not.toHaveBeenCalled();
    await service.midgameBreak(5);
    expect(answer).toHaveBeenCalledOnce();
    expect(service.canOffer('double', 5, 50)).toBe(false); // one ad moment per break
  });
});
