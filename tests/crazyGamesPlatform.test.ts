import { afterEach, describe, expect, it, vi } from 'vitest';
import { copySaveIfMissing, CrazyGamesPlatform } from '../src/core/platform/CrazyGamesPlatform';
import type {
  CrazyGamesAdCallbacks,
  CrazyGamesEnvironment,
  CrazyGamesSdk,
  CrazyGamesSettings,
} from '../src/core/platform/crazyGamesSdk';
import { MemoryStore } from '../src/core/save/SaveService';

const KEYS = ['game:save', 'game:save:backup'] as const;

/** A scriptable stand-in for `window.CrazyGames.SDK`. */
function fakeSdk(
  options: {
    environment?: CrazyGamesEnvironment;
    init?: () => Promise<void>;
    adblock?: boolean;
    muteAudio?: boolean;
    dataDisabled?: boolean;
    onAd?: (type: string, callbacks: CrazyGamesAdCallbacks) => void;
  } = {},
) {
  const calls: string[] = [];
  const data = new MemoryStore();
  let settingsListener: ((settings: CrazyGamesSettings) => void) | null = null;
  const sdk: CrazyGamesSdk = {
    init: options.init ?? (() => Promise.resolve()),
    environment: options.environment ?? 'crazygames',
    game: {
      loadingStart: () => calls.push('loadingStart'),
      loadingStop: () => calls.push('loadingStop'),
      gameplayStart: () => calls.push('gameplayStart'),
      gameplayStop: () => calls.push('gameplayStop'),
      happytime: () => calls.push('happytime'),
      reportGameCompletedPercentage: (p) => calls.push(`progress:${String(p)}`),
      settings: { muteAudio: options.muteAudio ?? false, disableChat: false },
      addSettingsChangeListener: (listener) => {
        settingsListener = listener;
      },
    },
    ad: {
      requestAd: (type, callbacks) => {
        calls.push(`requestAd:${type}`);
        const behave =
          options.onAd ??
          ((_t, cb) => {
            queueMicrotask(() => {
              cb.adFinished();
            });
          });
        behave(type, callbacks);
      },
      hasAdblock: () => Promise.resolve(options.adblock ?? false),
    },
    data: {
      getItem: (key) => {
        if (options.dataDisabled)
          throw Object.assign(new Error('off'), { code: 'dataModuleDisabled' });
        return data.getItem(key);
      },
      setItem: (key, value) => {
        data.setItem(key, value);
      },
      removeItem: (key) => {
        data.removeItem(key);
      },
      clear: () => undefined,
    },
  };
  return {
    sdk,
    calls,
    data,
    changeSettings: (settings: CrazyGamesSettings) => settingsListener?.(settings),
  };
}

function platformWith(
  sdk: CrazyGamesSdk | undefined,
  adsEnabled = true,
  local = new MemoryStore(),
) {
  return new CrazyGamesPlatform({
    adsEnabled,
    findSdk: () => sdk,
    localStore: () => local,
    migrateKeys: KEYS,
    initTimeoutMs: 1_000,
    adAnswerTimeoutMs: 5_000,
    log: () => undefined,
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('CrazyGamesPlatform without a usable SDK', () => {
  it('runs like the local build when the SDK script did not load', async () => {
    const local = new MemoryStore();
    const platform = platformWith(undefined, true, local);
    await platform.init();
    platform.gameplayStart();
    expect(platform.environment).toBe('none');
    expect(platform.adsAvailable).toBe(false);
    expect(platform.createStore()).toBe(local);
    expect(await platform.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'noSdk' });
  });

  it('falls back when init rejects, or never resolves', async () => {
    const rejected = platformWith(fakeSdk({ init: () => Promise.reject(new Error('x')) }).sdk);
    await rejected.init();
    expect(rejected.adsAvailable).toBe(false);

    vi.useFakeTimers();
    const hanging = fakeSdk({ init: () => new Promise<void>(() => undefined) });
    const platform = platformWith(hanging.sdk);
    const done = platform.init();
    await vi.advanceTimersByTimeAsync(1_000);
    await done;
    platform.gameplayStart();
    expect(hanging.calls).toEqual([]);
  });

  it('ignores the SDK off CrazyGames (environment "disabled"), where every call throws', async () => {
    const fake = fakeSdk({ environment: 'disabled' });
    const platform = platformWith(fake.sdk);
    await platform.init();
    platform.gameplayStart();
    platform.happyTime();
    expect(platform.environment).toBe('disabled');
    expect(fake.calls).toEqual([]);
  });
});

describe('CrazyGamesPlatform on CrazyGames', () => {
  it('forwards loading, gameplay, happytime and progress events', async () => {
    const fake = fakeSdk();
    const platform = platformWith(fake.sdk);
    await platform.init();
    platform.loadingStart();
    platform.loadingStop();
    platform.gameplayStart();
    platform.gameplayStop();
    platform.happyTime();
    platform.reportProgress(42.7);
    platform.reportProgress(250);
    expect(fake.calls).toEqual([
      'loadingStart',
      'loadingStop',
      'gameplayStart',
      'gameplayStop',
      'happytime',
      'progress:42',
      'progress:100',
    ]);
  });

  it('never requests an ad in a build without ads (Basic Launch)', async () => {
    const fake = fakeSdk();
    const platform = platformWith(fake.sdk, false);
    await platform.init();
    expect(platform.adsAvailable).toBe(false);
    expect(await platform.showMidgameAd()).toEqual({ status: 'unavailable', reason: 'notEnabled' });
    expect(fake.calls).toEqual([]);
  });

  it('completes an ad that finishes, calling onStart when it starts', async () => {
    const fake = fakeSdk({
      onAd: (_type, cb) => {
        queueMicrotask(() => {
          cb.adStarted();
          cb.adFinished();
        });
      },
    });
    const platform = platformWith(fake.sdk);
    await platform.init();
    const onStart = vi.fn();
    expect(await platform.showRewardedAd(onStart)).toEqual({ status: 'completed' });
    expect(onStart).toHaveBeenCalledOnce();
    expect(fake.calls).toEqual(['requestAd:rewarded']);
  });

  it('maps SDK errors and stops offering ads when they are disabled or blocked', async () => {
    let code = 'unfilled';
    const fake = fakeSdk({
      onAd: (_type, cb) => {
        queueMicrotask(() => {
          cb.adError({ code, message: 'nope' });
        });
      },
    });
    const platform = platformWith(fake.sdk);
    await platform.init();
    expect(await platform.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'unfilled' });
    expect(platform.adsAvailable).toBe(true);

    code = 'adblock';
    expect(await platform.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'adblock' });
    expect(platform.adBlocked).toBe(true);
    expect(platform.adsAvailable).toBe(false);

    const basic = fakeSdk({
      onAd: (_type, cb) => {
        cb.adError({ code: 'adsDisabled' });
      },
    });
    const disabled = platformWith(basic.sdk);
    await disabled.init();
    expect(await disabled.showMidgameAd()).toEqual({
      status: 'unavailable',
      reason: 'adsDisabled',
    });
    expect(disabled.adsAvailable).toBe(false);
    expect(await disabled.showMidgameAd()).toEqual({
      status: 'unavailable',
      reason: 'adsDisabled',
    });
    expect(basic.calls).toEqual(['requestAd:midgame']); // not asked again
  });

  it('treats unknown error codes and a throwing request as "other"', async () => {
    const odd = platformWith(
      fakeSdk({
        onAd: (_t, cb) => {
          cb.adError({ code: 'mystery' });
        },
      }).sdk,
    );
    await odd.init();
    expect(await odd.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'other' });

    const throwing = platformWith(
      fakeSdk({
        onAd: () => {
          throw new Error('boom');
        },
      }).sdk,
    );
    await throwing.init();
    expect(await throwing.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'other' });
  });

  it('gives up on an ad request the SDK never answers, but not on a playing ad', async () => {
    vi.useFakeTimers();
    let callbacks: CrazyGamesAdCallbacks | null = null;
    const fake = fakeSdk({
      onAd: (_t, cb) => {
        callbacks = cb;
      },
    });
    const platform = platformWith(fake.sdk);
    await platform.init();

    const silent = platform.showRewardedAd();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await silent).toEqual({ status: 'unavailable', reason: 'timeout' });

    const long = platform.showRewardedAd();
    (callbacks as CrazyGamesAdCallbacks | null)?.adStarted();
    await vi.advanceTimersByTimeAsync(60_000);
    (callbacks as CrazyGamesAdCallbacks | null)?.adFinished();
    expect(await long).toEqual({ status: 'completed' });
  });

  it('refuses a second ad while one is open', async () => {
    const fake = fakeSdk({ onAd: () => undefined });
    const platform = platformWith(fake.sdk);
    await platform.init();
    void platform.showMidgameAd();
    expect(await platform.showRewardedAd()).toEqual({ status: 'unavailable', reason: 'other' });
  });

  it('reports the ad blocker found at start-up', async () => {
    const platform = platformWith(fakeSdk({ adblock: true }).sdk);
    await platform.init();
    await Promise.resolve();
    expect(platform.adBlocked).toBe(true);
    expect(platform.adsAvailable).toBe(false);
  });

  it('follows the platform mute setting, which overrides in-game toggles', async () => {
    const fake = fakeSdk({ muteAudio: true });
    const platform = platformWith(fake.sdk);
    await platform.init();
    expect(platform.muted).toBe(true);
    const changes: boolean[] = [];
    platform.onMutedChange((muted) => changes.push(muted));
    fake.changeSettings({ muteAudio: false, disableChat: false });
    fake.changeSettings({ muteAudio: false, disableChat: true });
    fake.changeSettings({ muteAudio: true, disableChat: true });
    expect(changes).toEqual([false, true]);
  });
});

describe('Data module saves', () => {
  it('saves through the Data module, copying an existing local save in once', async () => {
    const local = new MemoryStore();
    local.setItem('game:save', 'local-save');
    local.setItem('game:save:backup', 'local-backup');
    const fake = fakeSdk();
    const platform = platformWith(fake.sdk, false, local);
    await platform.init();

    const store = platform.createStore();
    expect(store.getItem('game:save')).toBe('local-save');
    expect(fake.data.getItem('game:save:backup')).toBe('local-backup');
    store.setItem('game:save', 'cloud-save');
    expect(fake.data.getItem('game:save')).toBe('cloud-save');
    expect(local.getItem('game:save')).toBe('local-save'); // the local copy is left alone
  });

  it('never overwrites an existing Data module save', () => {
    const from = new MemoryStore();
    const to = new MemoryStore();
    from.setItem('game:save', 'old');
    to.setItem('game:save', 'newer');
    expect(copySaveIfMissing(from, to, KEYS)).toBe(false);
    expect(to.getItem('game:save')).toBe('newer');
    expect(copySaveIfMissing(new MemoryStore(), new MemoryStore(), KEYS)).toBe(false);
  });

  it('saves locally when the Data module is not enabled for the game', async () => {
    const local = new MemoryStore();
    const platform = platformWith(fakeSdk({ dataDisabled: true }).sdk, false, local);
    await platform.init();
    expect(platform.createStore()).toBe(local);
  });
});
