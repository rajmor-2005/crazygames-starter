import type { KeyValueStore } from '../save/SaveService';
import type { CrazyGamesAdError, CrazyGamesSdk, CrazyGamesSettings } from './crazyGamesSdk';
import type { AdResult, AdUnavailableReason, PlatformService } from './PlatformService';

export interface CrazyGamesPlatformOptions {
  /** Build flag: only the Full Launch build requests ads. */
  readonly adsEnabled: boolean;
  /** Finds the SDK. Undefined when its script did not load (blocked, offline…). */
  readonly findSdk: () => CrazyGamesSdk | undefined;
  /** Storage used whenever the Data module is not available: localStorage, else memory. */
  readonly localStore: () => KeyValueStore;
  /** Keys of a save to copy from local storage into the Data module once (main key first). */
  readonly migrateKeys: readonly string[];
  /** Give up on `SDK.init()` after this long (it takes 7 s to resolve off CrazyGames). */
  readonly initTimeoutMs?: number;
  /** Give up on an ad request that gets no answer at all within this long. */
  readonly adAnswerTimeoutMs?: number;
  readonly log?: (message: string, detail?: unknown) => void;
}

const SDK_ERROR_CODES: readonly AdUnavailableReason[] = [
  'adsDisabled',
  'unfilled',
  'adblock',
  'adCooldown',
  'other',
];

function reasonFor(error: CrazyGamesAdError | undefined): AdUnavailableReason {
  const code = error?.code as AdUnavailableReason | undefined;
  return code && SDK_ERROR_CODES.includes(code) ? code : 'other';
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`timed out after ${String(ms)} ms`));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/**
 * Copies an existing save (for example from a Basic Launch build that saved locally) into the
 * Data module, once: only when the Data module has no save yet. The local copy is kept.
 */
export function copySaveIfMissing(
  from: KeyValueStore,
  to: KeyValueStore,
  keys: readonly string[],
): boolean {
  const [main] = keys;
  if (main === undefined || to.getItem(main) !== null || from.getItem(main) === null) return false;
  for (const key of keys) {
    const value = from.getItem(key);
    if (value !== null) to.setItem(key, value);
  }
  return true;
}

/**
 * CrazyGames HTML5 SDK v3 behind `PlatformService`. Defensive by design: if the SDK script was
 * blocked, `init` fails or times out, or the environment is `disabled` (off CrazyGames), the
 * game runs exactly like the local build — no ads, local saves — and never throws.
 */
export class CrazyGamesPlatform implements PlatformService {
  readonly id = 'crazygames';
  private sdk: CrazyGamesSdk | null = null;
  private env = 'none';
  private blocked = false;
  /** The SDK said ads are off for this session (Basic Launch, kids mode, offline). */
  private disabledForSession = false;
  private adInProgress = false;
  private mutedNow = false;
  private readonly muteListeners: ((muted: boolean) => void)[] = [];
  private readonly log: (message: string, detail?: unknown) => void;

  constructor(private readonly options: CrazyGamesPlatformOptions) {
    this.log =
      options.log ??
      ((message, detail) => {
        console.info(`[crazygames] ${message}`, detail ?? '');
      });
  }

  get environment(): string {
    return this.env;
  }

  async init(): Promise<void> {
    const sdk = this.options.findSdk();
    if (!sdk) {
      this.log('SDK script not loaded: running without it');
      return;
    }
    try {
      await withTimeout(sdk.init(), this.options.initTimeoutMs ?? 20_000);
    } catch (error) {
      this.log('SDK init failed: running without it', error);
      return;
    }
    this.env = sdk.environment;
    if (sdk.environment !== 'crazygames' && sdk.environment !== 'local') {
      // `disabled`: every SDK call would throw outside CrazyGames.
      this.log(`SDK environment "${sdk.environment}": running without it`);
      return;
    }
    this.sdk = sdk;
    this.safely('settings', () => {
      this.applySettings(sdk.game.settings);
      sdk.game.addSettingsChangeListener((settings) => {
        this.applySettings(settings);
      });
    });
    if (this.options.adsEnabled) {
      // Checked in the background so it never delays the first frame.
      sdk.ad.hasAdblock().then(
        (blocked) => {
          this.blocked = blocked;
        },
        () => undefined,
      );
    }
  }

  loadingStart(): void {
    this.call('loadingStart', (sdk) => {
      sdk.game.loadingStart();
    });
  }

  loadingStop(): void {
    this.call('loadingStop', (sdk) => {
      sdk.game.loadingStop();
    });
  }

  gameplayStart(): void {
    this.call('gameplayStart', (sdk) => {
      sdk.game.gameplayStart();
    });
  }

  gameplayStop(): void {
    this.call('gameplayStop', (sdk) => {
      sdk.game.gameplayStop();
    });
  }

  happyTime(): void {
    this.call('happytime', (sdk) => {
      sdk.game.happytime();
    });
  }

  reportProgress(percent: number): void {
    const value = Math.max(0, Math.min(100, Math.floor(percent)));
    this.call('reportGameCompletedPercentage', (sdk) => {
      sdk.game.reportGameCompletedPercentage(value);
    });
  }

  get adsAvailable(): boolean {
    return (
      this.options.adsEnabled && this.sdk !== null && !this.blocked && !this.disabledForSession
    );
  }

  get adBlocked(): boolean {
    return this.options.adsEnabled && this.blocked;
  }

  showMidgameAd(onStart?: () => void): Promise<AdResult> {
    return this.requestAd('midgame', onStart);
  }

  showRewardedAd(onStart?: () => void): Promise<AdResult> {
    return this.requestAd('rewarded', onStart);
  }

  get muted(): boolean {
    return this.mutedNow;
  }

  onMutedChange(listener: (muted: boolean) => void): void {
    this.muteListeners.push(listener);
  }

  /**
   * The Data module when it is available (so progress follows a logged-in player across
   * devices), otherwise local storage. Per the docs, on CrazyGames we rely on the Data module
   * alone and never mix the two.
   */
  createStore(): KeyValueStore {
    const sdk = this.sdk;
    const local = this.options.localStore();
    if (!sdk) return local;
    const data = sdk.data;
    try {
      // Throws `dataModuleDisabled` when progress saving was not enabled at submission.
      data.getItem(this.options.migrateKeys[0] ?? '');
    } catch (error) {
      this.log('Data module unavailable: saving locally', error);
      return local;
    }
    const store: KeyValueStore = {
      getItem: (key) => data.getItem(key),
      setItem: (key, value) => {
        data.setItem(key, value);
      },
      removeItem: (key) => {
        data.removeItem(key);
      },
    };
    try {
      if (copySaveIfMissing(local, store, this.options.migrateKeys)) {
        this.log('Copied the existing local save into the Data module');
      }
    } catch (error) {
      this.log('Could not copy the local save into the Data module', error);
    }
    return store;
  }

  private requestAd(type: 'midgame' | 'rewarded', onStart?: () => void): Promise<AdResult> {
    const unavailable = (reason: AdUnavailableReason): AdResult => ({
      status: 'unavailable',
      reason,
    });
    const sdk = this.sdk;
    if (!this.options.adsEnabled) return Promise.resolve(unavailable('notEnabled'));
    if (!sdk) return Promise.resolve(unavailable('noSdk'));
    if (this.disabledForSession) return Promise.resolve(unavailable('adsDisabled'));
    if (this.adInProgress) return Promise.resolve(unavailable('other'));

    this.adInProgress = true;
    return new Promise<AdResult>((resolve) => {
      let settled = false;
      let started = false;
      const settle = (result: AdResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        this.adInProgress = false;
        resolve(result);
      };
      // If the SDK never answers, carry on rather than leave the game blocked. Once an ad has
      // started there is no limit: it ends with adFinished or adError.
      const watchdog = setTimeout(() => {
        if (!started) {
          this.log(`${type} ad: no answer from the SDK`);
          settle(unavailable('timeout'));
        }
      }, this.options.adAnswerTimeoutMs ?? 12_000);
      try {
        sdk.ad.requestAd(type, {
          adStarted: () => {
            if (settled || started) return;
            started = true;
            onStart?.();
          },
          adFinished: () => {
            settle({ status: 'completed' });
          },
          adError: (error) => {
            const reason = reasonFor(error);
            if (reason === 'adsDisabled') this.disabledForSession = true;
            if (reason === 'adblock') this.blocked = true;
            this.log(`${type} ad: ${reason}`, error);
            settle(unavailable(reason));
          },
        });
      } catch (error) {
        this.log(`${type} ad request threw`, error);
        settle(unavailable('other'));
      }
    });
  }

  private applySettings(settings: CrazyGamesSettings | undefined): void {
    const muted = settings?.muteAudio === true;
    if (muted === this.mutedNow) return;
    this.mutedNow = muted;
    for (const listener of this.muteListeners) listener(muted);
  }

  private call(name: string, fn: (sdk: CrazyGamesSdk) => void): void {
    const sdk = this.sdk;
    if (!sdk) return;
    this.safely(name, () => {
      fn(sdk);
    });
  }

  private safely(name: string, fn: () => void): void {
    try {
      fn();
    } catch (error) {
      this.log(`${name} failed`, error);
    }
  }
}
