// Cross-browser smoke test of a production build: first frame, PLAY -> play, frame rate, errors,
// save after a run. Firefox and WebKit need Playwright's own browsers
// (npx playwright-core install firefox webkit); one that cannot start is reported as "not run".
// Needs `npm run build && npm run preview`. Usage: node tools/qa/browsers.mjs [url]
import { chromium, firefox, webkit } from 'playwright-core';
import { frameStats, markTime, OUT_DIR, readSave, sampleFrames, waitForMark } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:4173/';
const ENGINES = [
  { name: 'Google Chrome', type: chromium, opts: { channel: 'chrome' } },
  { name: 'Microsoft Edge', type: chromium, opts: { channel: 'msedge' } },
  { name: 'Firefox (Playwright build)', type: firefox, opts: {} },
  { name: 'WebKit (Playwright build)', type: webkit, opts: {} },
];
const results = {};
for (const engine of ENGINES) {
  const r = { errors: [], warnings: [] };
  const tag = engine.name.split(' ')[0];
  let browser;
  try {
    browser = await engine.type.launch({ headless: true, ...engine.opts });
    r.version = browser.version();
    const page = await (
      await browser.newContext({ viewport: { width: 1216, height: 684 } })
    ).newPage();
    page.on('pageerror', (e) => r.errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') r.errors.push(m.text().slice(0, 160));
      if (m.type() === 'warning') r.warnings.push(m.text().slice(0, 160));
    });
    await page.goto(url);
    await waitForMark(page, 'game:first-frame');
    r.firstFrameMs = await markTime(page, 'game:first-frame');
    r.renderer = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      return c.getContext('webgl2') ? 'WebGL2' : c.getContext('webgl') ? 'WebGL1' : 'Canvas 2D';
    });
    await page.screenshot({ path: `${OUT_DIR}${tag}-1-home.png` });
    await page.keyboard.press('Space');
    await waitForMark(page, 'game:first-play', 30000);
    r.play = frameStats(await sampleFrames(page, 300));
    await page.screenshot({ path: `${OUT_DIR}${tag}-2-play.png` });
    // End the run (Enter, like the Finish button) and wait for the save.
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () =>
        Object.keys(localStorage).some(
          (k) => k.endsWith(':save') && localStorage.getItem(k).includes('"runs":1'),
        ),
      null,
      { timeout: 90000, polling: 250 },
    );
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT_DIR}${tag}-3-results.png` });
    const save = await readSave(page);
    r.savedAfterRun = save ? { runs: save.runs } : null;
  } catch (error) {
    r.failure = String(error).slice(0, 300);
  }
  await browser?.close();
  results[engine.name] = r;
  console.error(engine.name, JSON.stringify(r));
}
console.log(JSON.stringify(results, null, 1));
process.exit(0);
