/**
 * The part of the CrazyGames HTML5 SDK v3 that the kit uses, typed from the official
 * docs (https://docs.crazygames.com/sdk/intro/, /sdk/game/, /sdk/video-ads/, /sdk/data/).
 * The SDK itself is loaded by a script tag that the Basic and Full builds add to index.html;
 * only `CrazyGamesPlatform` touches it.
 */

export type CrazyGamesEnvironment = 'uninitialized' | 'local' | 'crazygames' | 'disabled';

export interface CrazyGamesSettings {
  /** The player muted the game on the site: takes priority over in-game audio toggles. */
  readonly muteAudio: boolean;
  readonly disableChat: boolean;
}

/** `adError` argument. Codes: adsDisabled, unfilled, adblock, adCooldown, other. */
export interface CrazyGamesAdError {
  readonly code: string;
  readonly message?: string;
}

export interface CrazyGamesAdCallbacks {
  adStarted(): void;
  adFinished(): void;
  /** Always passed: without it the SDK calls `adFinished`, which would wrongly reward. */
  adError(error: CrazyGamesAdError): void;
}

export interface CrazyGamesSdk {
  init(): Promise<void>;
  readonly environment: CrazyGamesEnvironment;
  readonly game: {
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    reportGameCompletedPercentage(percent: number): void;
    readonly settings: CrazyGamesSettings;
    addSettingsChangeListener(listener: (settings: CrazyGamesSettings) => void): void;
  };
  readonly ad: {
    requestAd(type: 'midgame' | 'rewarded', callbacks: CrazyGamesAdCallbacks): void;
    hasAdblock(): Promise<boolean>;
  };
  /** localStorage-like and synchronous after `init`. Throws `dataModuleDisabled` if off. */
  readonly data: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    clear(): void;
  };
}

declare global {
  interface Window {
    CrazyGames?: { readonly SDK: CrazyGamesSdk };
  }
}

/** The SDK if its script loaded (an ad blocker may block it), else undefined. */
export function findCrazyGamesSdk(): CrazyGamesSdk | undefined {
  return typeof window === 'undefined' ? undefined : window.CrazyGames?.SDK;
}
