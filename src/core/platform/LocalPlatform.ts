import { localStoreOrMemory } from '../save/LocalSave';
import type { KeyValueStore } from '../save/SaveService';
import type { AdResult, PlatformService } from './PlatformService';

function trace(event: string): void {
  if (import.meta.env.DEV) console.info(`[platform] ${event}`);
}

const NO_ADS: AdResult = { status: 'unavailable', reason: 'noSdk' };

/** No SDK: used in development and the public demo (GitHub Pages). Never shows ads. */
export class LocalPlatform implements PlatformService {
  readonly id = 'local';
  readonly environment = 'none';
  readonly adsAvailable = false;
  readonly adBlocked = false;
  readonly muted = false;

  init(): Promise<void> {
    return Promise.resolve();
  }

  loadingStart(): void {
    trace('loadingStart');
  }

  loadingStop(): void {
    trace('loadingStop');
  }

  gameplayStart(): void {
    trace('gameplayStart');
  }

  gameplayStop(): void {
    trace('gameplayStop');
  }

  happyTime(): void {
    trace('happyTime');
  }

  reportProgress(percent: number): void {
    trace(`progress ${String(percent)}%`);
  }

  showMidgameAd(): Promise<AdResult> {
    return Promise.resolve(NO_ADS);
  }

  showRewardedAd(): Promise<AdResult> {
    return Promise.resolve(NO_ADS);
  }

  onMutedChange(): void {
    // The local platform never mutes the game.
  }

  createStore(): KeyValueStore {
    return localStoreOrMemory();
  }
}
