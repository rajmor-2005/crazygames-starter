// The quickest end-to-end check of a dev build: home -> play -> results -> home, a save after
// the run, no errors. Screenshots in tools/qa/out/smoke/. Needs `npm run dev`.
// Usage: node tools/qa/smoke.mjs [devUrl=http://localhost:5173/]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { clickButton, launch, OUT_DIR, readSave, waitScene } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:5173/';
const out = join(OUT_DIR, 'smoke');
mkdirSync(out, { recursive: true });
const VIEWPORTS = [
  { name: 'desktop', width: 1216, height: 684 },
  { name: 'phone-portrait', width: 390, height: 844, isMobile: true, hasTouch: true },
];

const browser = await launch();
const results = {};
for (const vp of VIEWPORTS) {
  const r = { errors: [] };
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.isMobile ? 2 : 1,
    isMobile: vp.isMobile ?? false,
    hasTouch: vp.hasTouch ?? false,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => r.errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') r.errors.push(m.text().slice(0, 200));
  });
  const shot = (name) => page.screenshot({ path: join(out, `${vp.name}-${name}.png`) });
  try {
    await page.goto(`${url}?timescale=4`);
    await waitScene(page, 'Home');
    await page.waitForTimeout(600);
    await shot('1-home');
    await clickButton(page, 'Home', 'PLAY');
    await waitScene(page, 'Play');
    await page.waitForTimeout(1500);
    await shot('2-play');
    await clickButton(page, 'Play', 'Finish');
    await waitScene(page, 'Results', 60000);
    await page.waitForTimeout(2000);
    await shot('3-results');
    r.save = await readSave(page);
    await clickButton(page, 'Results', 'Continue');
    await waitScene(page, 'Home');
    await page.waitForTimeout(500);
    await shot('4-home-again');
    r.ok = r.errors.length === 0 && r.save?.runs === 1;
  } catch (error) {
    r.failure = String(error).slice(0, 300);
    await shot('failure').catch(() => undefined);
  }
  results[vp.name] = r;
  await context.close();
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
process.exit(Object.values(results).every((r) => r.ok) ? 0 : 1);
