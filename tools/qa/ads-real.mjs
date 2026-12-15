// Full Launch dev build against the REAL CrazyGames SDK in its localhost test mode (it shows a
// test ad instead of a real one): a midgame ad at the run -> results break, with the game
// paused and muted while it plays, and no errors. Uses relaxed ad pacing via the dev hooks.
// When your game adds rewarded offers, add a run here that clicks one.
// Needs `npm run dev:full`. Usage: node tools/qa/ads-real.mjs [devUrl]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { clickButton, launch, OUT_DIR, waitScene } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const out = join(OUT_DIR, 'ads-real');
mkdirSync(out, { recursive: true });

const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 1216, height: 684 } })).newPage();
const logs = [];
const errors = [];
page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`.slice(0, 500)));
page.on('pageerror', (e) => errors.push(e.message));
const r = {};
try {
  await page.goto(url);
  await waitScene(page, 'Home');
  await page.waitForFunction(() => window.__dev.platform.environment !== 'none', null, {
    timeout: 30000,
  });
  r.environment = await page.evaluate(() => window.__dev.platform.environment);
  r.adsAvailable = await page.evaluate(() => window.__dev.platform.adsAvailable);
  await page.evaluate(() => (window.__dev.ads.relaxedPacing = true));

  // Watch pause/mute while an ad is open (sampled from Node, as the game loop is paused).
  const during = [];
  const sample = setInterval(() => {
    page
      .evaluate(() => ({
        busy: window.__dev.ads.busy,
        paused: window.__dev.game.isPaused,
        muted: window.__dev.audio.platformMuted,
      }))
      .then((s) => s.busy && during.push(s))
      .catch(() => undefined);
  }, 150);

  // A run ends (Finish) -> the midgame break -> the results.
  await page.keyboard.press('Space');
  await waitScene(page, 'Play');
  await page.waitForTimeout(500);
  await clickButton(page, 'Play', 'Finish');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, '1-midgame.png') });
  await waitScene(page, 'Results', 60000);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, '2-results.png') });
  r.reachedResults = true;
  clearInterval(sample);
  r.whileAdOpen = {
    samples: during.length,
    alwaysPausedOnceStarted: during.filter((s) => s.paused).every((s) => s.muted),
    sawPaused: during.some((s) => s.paused),
  };
  // The SDK styles its console lines; keep the words only.
  r.sdkLog = logs
    .map((l) => l.replace(/%c|(background-)?color:[^;]*;|border-radius:[^;]*;|padding:[^;]*;/g, ''))
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => /Requesting|ad (started|finished|error)|\[crazygames\]/i.test(l))
    .slice(0, 20);
} catch (error) {
  r.failure = String(error).slice(0, 400);
}
r.errors = errors;
await browser.close();
console.log(JSON.stringify(r, null, 1));
process.exit(0);
