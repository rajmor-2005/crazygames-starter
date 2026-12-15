import type { KeyValueStore } from '../save/SaveService';

/**
 * Why an ad did not play. The SDK's codes (`adsDisabled`, `unfilled`, `adblock`, `adCooldown`,
 * `other`) plus our own: `noSdk` (no SDK in this build or it failed to load), `notEnabled`
 * (this build has no ads), `timeout` (the SDK never answered).
 */
export type AdUnavailableReason =
  | 'adsDisabled'
  | 'unfilled'
  | 'adblock'
  | 'adCooldown'
  | 'other'
  | 'noSdk'
  | 'notEnabled'
  | 'timeout';

export type AdResult =
  | { readonly status: 'completed' }
  /** Nothing played (or it failed). The game simply carries on, and never grants a reward. */
  | { readonly status: 'unavailable'; readonly reason: AdUnavailableReason };

/**
 * Everything platform-specific. Game code only talks to this interface and never to an SDK
 * directly. Implementations: `LocalPlatform` (development and the public demo, no SDK) and
 * `CrazyGamesPlatform` (the Basic and Full Launch builds), chosen at build time.
 */
export interface PlatformService {
  readonly id: 'local' | 'crazygames';
  /** Where the SDK runs after `init`: `crazygames`, `local` (localhost test mode) or `none`. */
  readonly environment: string;
  init(): Promise<void>;
  loadingStart(): void;
  loadingStop(): void;
  /** Player starts or resumes active play (a run starts or continues after a break). */
  gameplayStart(): void;
  /** Any break in play: run ended, a "continue?" offer, results screen, menus. */
  gameplayStop(): void;
  /** Celebrate a rare, big moment. Use sparingly (docs/playbook/04-sdk-integration.md). */
  happyTime(): void;
  /** Overall completion, 0–100 (only ever moves forward). */
  reportProgress(percent: number): void;

  /** Ads can be requested now: the build has ads, the SDK is up and nothing blocks them. */
  readonly adsAvailable: boolean;
  /** An ad blocker was detected. Rewarded features then show a short notice instead. */
  readonly adBlocked: boolean;
  /** `onStart` fires when the ad really starts playing: mute and pause at that moment. */
  showMidgameAd(onStart?: () => void): Promise<AdResult>;
  showRewardedAd(onStart?: () => void): Promise<AdResult>;

  /** The platform asks for silence (CrazyGames `muteAudio`). It overrides in-game toggles. */
  readonly muted: boolean;
  onMutedChange(listener: (muted: boolean) => void): void;

  /** Persistent storage used by the save system. */
  createStore(): KeyValueStore;
}
