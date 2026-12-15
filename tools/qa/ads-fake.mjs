// Full Launch dev build against a scriptable FAKE CrazyGames SDK (served in place of the CDN
// script) to exercise what the real SDK cannot be forced into: unfilled ads, ad blockers,
// "ads disabled", platform mute, the Data module on and off, a blocked SDK script.
// Needs `npm run dev:full`. Usage: node tools/qa/ads-fake.mjs [devUrl] [scenario]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { buttons, clickButton, launch, OUT_DIR, texts, waitScene } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const out = join(OUT_DIR, 'ads-fake');
mkdirSync(out, { recursive: true });
const SDK_URL = 'https://sdk.crazygames.com/**';

/** A stand-in for window.CrazyGames.SDK. `cfg[type]` is 'finish' or an error code. */
function fakeSdk(cfg) {
  return `(() => {
    const cfg = ${JSON.stringify(cfg)};
    const listeners = [];
    const store = {};
    const calls = [];
    const log = (c) => calls.push(c);
    const SDK = {
      environment: 'uninitialized',
      init() { return new Promise((r) => setTimeout(() => { SDK.environment = 'crazygames'; r(); }, 50)); },
      game: {
        loadingStart() { log('loadingStart'); }, loadingStop() { log('loadingStop'); },
        gameplayStart() { log('gameplayStart'); }, gameplayStop() { log('gameplayStop'); },
        happytime() { log('happytime'); },
        reportGameCompletedPercentage(p) { log('progress:' + p); },
        settings: { muteAudio: Boolean(cfg.muteAudio), disableChat: false },
        addSettingsChangeListener(l) { listeners.push(l); },
      },
      ad: {
        requestAd(type, cb) {
          log('requestAd:' + type);
          const b = cfg[type] || 'finish';
          if (b === 'finish') { setTimeout(() => cb.adStarted(), 100); setTimeout(() => cb.adFinished(), 700); }
          else setTimeout(() => cb.adError({ code: b, message: 'fake' }), 100);
        },
        hasAdblock() { return Promise.resolve(Boolean(cfg.adblock)); },
      },
      data: {
        getItem(k) { if (cfg.dataDisabled) throw Object.assign(new Error('dataModuleDisabled'), { code: 'dataModuleDisabled' }); return k in store ? store[k] : null; },
        setItem(k, v) { if (cfg.dataDisabled) throw new Error('dataModuleDisabled'); store[k] = String(v); log('data.set:' + k); },
        removeItem(k) { delete store[k]; },
        clear() {},
      },
    };
    window.__fakeSdk = {
      calls, store,
      setMute(m) { const s = { muteAudio: m, disableChat: false }; SDK.game.settings = s; listeners.forEach((l) => l(s)); },
    };
    window.CrazyGames = { SDK };
  })();`;
}

const browser = await launch();

async function open(name, cfg, { blockSdk = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1216, height: 684 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(SDK_URL, (r) =>
    blockSdk ? r.abort() : r.fulfill({ contentType: 'application/javascript', body: fakeSdk(cfg) }),
  );
  await page.goto(url);
  await waitScene(page, 'Home');
  await page.waitForTimeout(300);
  return {
    page,
    errors,
    eval: (fn, arg) => page.evaluate(fn, arg),
    shot: (shotName) => page.screenshot({ path: join(out, `${name}-${shotName}.png`) }),
    calls: () => page.evaluate(() => window.__fakeSdk?.calls ?? []),
    close: () => context.close(),
  };
}

/** Dev only: every offer is allowed at once (thresholds skipped, one-moment rules kept). */
const relax = (t) => t.eval(() => (window.__dev.ads.relaxedPacing = true));

/** Starts a run and ends it on time with `score` points (no extra-life offer involved). */
async function runToResults(t, score = 20) {
  await t.page.keyboard.press('Space');
  await waitScene(t.page, 'Play');
  await t.page.waitForTimeout(300);
  await t.eval((s) => {
    const sim = window.__dev.game.scene.getScene('Play').sim;
    sim.score = s;
    sim.time = 1e6;
  }, score);
  await waitScene(t.page, 'Results', 30000);
  await t.page.waitForTimeout(1800);
}

const scenarios = {
  async doubleCoins() {
    // The midgame ad is unfilled, so the results screen may offer the rewarded "2× coins".
    const t = await open('double', { midgame: 'unfilled' });
    await relax(t);
    await runToResults(t);
    const r = { buttons: await buttons(t.page, 'Results') };
    await t.shot('1-offer');
    const before = await t.eval(() => window.__dev.session.data.coins);
    await clickButton(t.page, 'Results', '2× coins');
    await t.page.waitForTimeout(300);
    r.duringAd = await t.eval(() => ({
      paused: window.__dev.game.isPaused,
      muted: window.__dev.audio.platformMuted,
      inputBlocked: !window.__dev.game.input.enabled,
    }));
    await t.page.waitForFunction(() => !window.__dev.ads.busy);
    await t.page.waitForTimeout(800);
    r.coins = { before, after: await t.eval(() => window.__dev.session.data.coins) };
    r.ok =
      r.buttons.includes('2× coins') &&
      r.duringAd.paused &&
      r.duringAd.muted &&
      r.coins.after === r.coins.before + 20;
    r.sdkCalls = (await t.calls()).filter((c) => !c.startsWith('data.'));
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async extraLife() {
    const t = await open('extra-life', {});
    await relax(t);
    await t.page.keyboard.press('Space');
    await waitScene(t.page, 'Play');
    await t.page.waitForTimeout(300);
    await t.eval(() => (window.__dev.game.scene.getScene('Play').sim.lives = 0));
    await t.page.waitForTimeout(500);
    const r = { phase: await t.eval(() => window.__dev.game.scene.getScene('Play').phase) };
    await t.shot('1-offer');
    await clickButton(t.page, 'Play', '+1 life');
    await t.page.waitForFunction(() => !window.__dev.ads.busy);
    await t.page.waitForTimeout(300);
    r.after = await t.eval(() => {
      const play = window.__dev.game.scene.getScene('Play');
      return { phase: play.phase, lives: play.sim.lives, over: play.sim.over };
    });
    r.sdkCalls = (await t.calls()).filter(
      (c) => !c.startsWith('data.') && !c.startsWith('progress'),
    );
    r.ok =
      r.phase === 'offer' &&
      r.after.phase === 'playing' &&
      r.after.lives === 1 &&
      r.sdkCalls.join(',').endsWith('gameplayStop,requestAd:rewarded,gameplayStart');
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async rewardedError() {
    const t = await open('rewarded-error', { midgame: 'unfilled', rewarded: 'unfilled' });
    await relax(t);
    await runToResults(t);
    const before = await t.eval(() => window.__dev.session.data.coins);
    await clickButton(t.page, 'Results', '2× coins');
    await t.page.waitForFunction(() => !window.__dev.ads.busy);
    await t.page.waitForTimeout(400);
    const r = {
      coinsUnchanged: before === (await t.eval(() => window.__dev.session.data.coins)),
      buttons: await buttons(t.page, 'Results'),
      notice: (await texts(t.page, 'Results')).filter((s) => /video/i.test(s)),
      inputEnabled: await t.eval(() => window.__dev.game.input.enabled),
    };
    r.ok = r.coinsUnchanged && r.inputEnabled && !r.buttons.includes('2× coins');
    await t.shot('1-no-video');
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async adblock() {
    const t = await open('adblock', { adblock: true });
    await relax(t);
    await runToResults(t);
    const r = {
      adBlocked: await t.eval(() => window.__dev.platform.adBlocked),
      buttons: await buttons(t.page, 'Results'),
      notice: (await texts(t.page, 'Results')).filter((s) => /blocker/i.test(s)),
      adRequests: (await t.calls()).filter((c) => c.startsWith('requestAd')),
    };
    r.ok = r.adBlocked && r.notice.length === 1 && r.adRequests.length === 0;
    await t.shot('1-notice');
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async mute() {
    const t = await open('mute', { muteAudio: true });
    await t.page.mouse.click(5, 300); // a gesture, so audio may start
    const r = { mutedAtStart: await t.eval(() => window.__dev.audio.platformMuted) };
    await t.eval(() => window.__fakeSdk.setMute(false));
    r.afterUnmute = await t.eval(() => window.__dev.audio.platformMuted);
    await t.eval(() => window.__fakeSdk.setMute(true));
    // The in-game toggle cannot override the platform.
    await t.page.keyboard.press('KeyM');
    await t.page.keyboard.press('KeyM');
    r.afterInGameToggle = await t.eval(() => window.__dev.audio.platformMuted);
    r.ok = r.mutedAtStart && !r.afterUnmute && r.afterInGameToggle;
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async dataModule() {
    const on = await open('data-on', {});
    const r = {
      savedToDataModule: (await on.calls()).some((c) => /^data\.set:.*:save$/.test(c)),
      localStorageUntouched: await on.eval(
        () => !Object.keys(localStorage).some((k) => k.endsWith(':save')),
      ),
    };
    await on.close();
    const off = await open('data-off', { dataDisabled: true });
    r.fallbackToLocalStorage = await off.eval(() =>
      Object.keys(localStorage).some((k) => k.endsWith(':save')),
    );
    r.ok = r.savedToDataModule && r.localStorageUntouched && r.fallbackToLocalStorage;
    r.errors = [...off.errors];
    await off.close();
    return r;
  },

  async sdkBlocked() {
    const t = await open('blocked', {}, { blockSdk: true });
    const r = await t.eval(() => ({
      env: window.__dev.platform.environment,
      adsAvailable: window.__dev.platform.adsAvailable,
    }));
    await t.page.keyboard.press('Space');
    await waitScene(t.page, 'Play', 10000);
    r.playWorks = true;
    r.ok = r.env === 'none' && !r.adsAvailable;
    r.errors = t.errors;
    await t.close();
    return r;
  },

  async adsDisabledForSession() {
    const t = await open('ads-disabled', { midgame: 'adsDisabled', rewarded: 'adsDisabled' });
    await relax(t);
    await runToResults(t); // the midgame request answers adsDisabled
    const r = {
      adsAvailable: await t.eval(() => window.__dev.platform.adsAvailable),
      buttons: await buttons(t.page, 'Results'),
      requests: (await t.calls()).filter((c) => c.startsWith('requestAd')),
    };
    r.ok = !r.adsAvailable && !r.buttons.includes('2× coins') && r.requests.length === 1;
    r.errors = t.errors;
    await t.close();
    return r;
  },
};

const only = process.argv[3];
const results = {};
for (const [name, run] of Object.entries(scenarios)) {
  if (only && only !== name) continue;
  try {
    results[name] = await run();
  } catch (error) {
    results[name] = { ok: false, failure: String(error).slice(0, 400) };
  }
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
const failed = Object.entries(results).filter(([, r]) => !r.ok);
console.log(failed.length ? `FAILED: ${failed.map(([n]) => n).join(', ')}` : 'all scenarios ok');
process.exit(failed.length ? 1 : 0);
