// Renders the CrazyGames cover images and README screenshots from the dev build.
// Needs `npm run dev`. Usage: node tools/store/assets.mjs [devUrl] [covers|screenshots]
// Add `zones` as a third argument to outline the label zone on the covers (for checking only).
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, waitScene } from '../qa/lib.mjs';

const [url = 'http://localhost:5173/', only, zonesArg] = process.argv.slice(2);
const root = fileURLToPath(new URL('../../', import.meta.url));
const COVER_DIR = `${root}store-assets/`;
const SHOT_DIR = `${root}docs/images/`;
mkdirSync(COVER_DIR, { recursive: true });
mkdirSync(SHOT_DIR, { recursive: true });

/** The cover sizes CrazyGames requires (docs/playbook/09-store-assets.md). */
const COVERS = [
  { name: 'landscape', width: 1920, height: 1080 },
  { name: 'portrait', width: 800, height: 1200 },
  { name: 'square', width: 800, height: 800 },
  // Opening frame of the portrait preview video (1080×1620, 2:3).
  { name: 'video-portrait', width: 1080, height: 1620 },
];

const browser = await launch();
const report = [];

async function covers() {
  const zones = zonesArg === 'zones' ? '&zones=1' : '';
  for (const cover of COVERS) {
    const page = await (
      await browser.newContext({
        viewport: { width: cover.width, height: cover.height },
        deviceScaleFactor: 1,
      })
    ).newPage();
    await page.goto(`${url}?cover=1${zones}`);
    await waitScene(page, 'Cover');
    await page.waitForTimeout(800);
    const suffix = zones ? '-zones' : '';
    const path = `${COVER_DIR}cover-${cover.name}-${cover.width}x${cover.height}${suffix}.png`;
    await page.screenshot({ path });
    report.push(path);
    await page.close();
  }
}

/** Removes the dev-only DEV button so screenshots show the game as players see it. */
const hideDevMenu = (page) =>
  page.evaluate(() => {
    for (const el of document.querySelectorAll('body > button, body > div:not(#game)')) el.remove();
  });

async function screenshots() {
  for (const vp of [
    { name: 'desktop', width: 1216, height: 684, scale: 1 },
    { name: 'phone', width: 390, height: 844, scale: 2 },
  ]) {
    const page = await (
      await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: vp.scale,
      })
    ).newPage();
    await page.goto(`${url}?demo=1`);
    await waitScene(page, 'Home');
    await page.waitForTimeout(400);
    await hideDevMenu(page);
    const shot = async (name) => {
      const path = `${SHOT_DIR}${vp.name}-${name}.jpg`;
      await page.screenshot({ path, type: 'jpeg', quality: 85 });
      report.push(path);
    };
    await shot('home');
    await waitScene(page, 'Play');
    await page.waitForTimeout(6000);
    await shot('play');
    await waitScene(page, 'Results', 90000);
    await page.waitForTimeout(1800);
    await shot('results');
    await page.close();
  }
}

if (!only || only === 'covers') await covers();
if (!only || only === 'screenshots') await screenshots();
await browser.close();
console.log(report.join('\n'));
process.exit(0);
