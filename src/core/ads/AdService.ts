import type { AdResult, PlatformService } from '../platform/PlatformService';
import {
  canOfferRewarded,
  canShowMidgame,
  createAdPacing,
  recordMidgame,
  recordOffer,
  recordRewardedWatched,
  startRun,
  type AdMoment,
  type AdPacing,
  type AdRules,
} from './adPolicy';

/** What the game does around an ad. Wired to the engine and the audio system in main.ts. */
export interface AdHooks {
  /** An ad request is in flight (true) or settled (false): block and unblock input. */
  readonly onBusy: (busy: boolean) => void;
  /** The ad really started (true) or ended (false): mute and pause, then resume. */
  readonly onPlaying: (playing: boolean) => void;
}

/**
 * The game's only door to ads. It applies the pacing rules (`adPolicy`), blocks input while a
 * request is open, mutes and pauses only once the ad actually starts, and grants a reward only
 * for an ad that played to the end — never on an error.
 *
 * In builds without ads (`enabled` false) every check says no and nothing is requested.
 */
export class AdService<K extends string> {
  /** Development only: offers ignore time, run and value thresholds (see `AdMoment`). */
  relaxedPacing = false;
  private readonly pacing: AdPacing<K>;
  private busyNow = false;

  constructor(
    private readonly platform: PlatformService,
    readonly enabled: boolean,
    private readonly rules: AdRules<K>,
    private readonly now: () => number,
    private readonly hooks: AdHooks,
  ) {
    this.pacing = createAdPacing<K>(now());
  }

  /** An ad request is open: scenes ignore taps until it settles. */
  get busy(): boolean {
    return this.busyNow;
  }

  /**
   * This build has rewarded features but an ad blocker stops them: show a short notice in
   * place of the button (never a popup).
   */
  get blockedNotice(): boolean {
    return this.enabled && this.platform.adBlocked;
  }

  private get ready(): boolean {
    return this.enabled && this.platform.adsAvailable && !this.busyNow;
  }

  private moment(finishedRuns: number): AdMoment {
    return { now: this.now(), finishedRuns, relaxed: this.relaxedPacing };
  }

  /** Call when a run starts. */
  startRun(): void {
    startRun(this.pacing);
  }

  /** May the rewarded offer `kind` be shown now? */
  canOffer(kind: K, finishedRuns: number, value?: number): boolean {
    return (
      this.ready &&
      canOfferRewarded(this.pacing, this.rules, kind, this.moment(finishedRuns), value)
    );
  }

  /**
   * The offer would be shown now, but an ad blocker stops it: show the notice instead (same
   * pacing as the offer, so it never nags).
   */
  offerBlocked(kind: K, finishedRuns: number, value?: number): boolean {
    return (
      this.blockedNotice &&
      !this.busyNow &&
      canOfferRewarded(this.pacing, this.rules, kind, this.moment(finishedRuns), value)
    );
  }

  /** Call when an offer (or its ad-blocker notice) is shown, whatever the player chooses. */
  markOffered(kind: K): void {
    recordOffer(this.pacing, this.rules, kind, this.now());
  }

  /** Plays a rewarded ad. True only if it played to the end: grant the reward then. */
  async showRewarded(): Promise<boolean> {
    if (!this.ready) return false;
    const result = await this.run((onStart) => this.platform.showRewardedAd(onStart));
    if (result.status !== 'completed') return false;
    recordRewardedWatched(this.pacing, this.now());
    return true;
  }

  /**
   * The run → results break: plays a midgame ad if the pacing allows, and resolves once it is
   * over (or at once if there is none). `finishedRuns` includes the run that just ended.
   */
  async midgameBreak(finishedRuns: number): Promise<void> {
    if (!this.ready || !canShowMidgame(this.pacing, this.rules, this.moment(finishedRuns))) {
      return;
    }
    let played = false;
    await this.run((onStart) =>
      this.platform.showMidgameAd(() => {
        played = true;
        onStart();
      }),
    );
    recordMidgame(this.pacing, this.now(), played);
  }

  private async run(request: (onStart: () => void) => Promise<AdResult>): Promise<AdResult> {
    this.busyNow = true;
    this.hooks.onBusy(true);
    // An object, so the compiler sees that the callback may change it.
    const state = { playing: false };
    try {
      return await request(() => {
        state.playing = true;
        this.hooks.onPlaying(true);
      });
    } catch {
      return { status: 'unavailable', reason: 'other' };
    } finally {
      if (state.playing) this.hooks.onPlaying(false);
      this.busyNow = false;
      this.hooks.onBusy(false);
    }
  }
}
