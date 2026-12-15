// Startup timing of a production build: cold loads under network and CPU profiles.
// Needs `npm run build && npm run preview`. Usage: node tools/qa/startup.mjs [url] [runs=3]
import { launch, markTime, median, waitForMark } from './lib.mjs';

const [url = 'http://localhost:4173/', runsArg = '3'] = process.argv.slice(2);
const RUNS = Number(runsArg);
const PROFILES = [
  { name: 'local, no throttling' },
  { name: 'broadband 10 Mbps, 40 ms RTT', down: 10e6 / 8, up: 5e6 / 8, latency: 40 },
  {
    name: 'slow 4G 1.6 Mbps, 150 ms RTT, CPU 4x',
    down: 1.6e6 / 8,
    up: 750e3 / 8,
    latency: 150,
    cpu: 4,
  },
];

const browser = await launch();
const results = {};
for (const profile of PROFILES) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const context = await browser.newContext({ viewport: { width: 1216, height: 684 } });
    const page = await context.newPage();
    // When the player pressed PLAY (Space), to measure "press to first play frame".
    await page.addInitScript(() => {
      window.addEventListener('keydown', () => (window.__pressAt ??= performance.now()), {
        capture: true,
      });
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (profile.down) {
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: profile.latency,
        downloadThroughput: profile.down,
        uploadThroughput: profile.up,
      });
    }
    if (profile.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
    await page.goto(url);
    await waitForMark(page, 'game:first-frame', 120000);
    await page.keyboard.press('Space');
    await waitForMark(page, 'game:first-play', 120000);
    const firstPlay = await markTime(page, 'game:first-play');
    const t = await page.evaluate(() => {
      const at = (n) => Math.round(performance.getEntriesByName(n)[0]?.startTime ?? NaN);
      const nav = performance.getEntriesByType('navigation')[0];
      const bytes = performance
        .getEntriesByType('resource')
        .reduce((s, r) => s + (r.transferSize || 0), nav.transferSize || 0);
      return {
        htmlLoaded: Math.round(nav.responseEnd),
        boot: at('game:boot'),
        textures: at('game:textures-ready') - at('game:textures-start'),
        firstFrame: at('game:first-frame'),
        pressToPlay: Math.round(at('game:first-play') - window.__pressAt),
        kbTransferred: Math.round(bytes / 1024),
      };
    });
    runs.push({ ...t, firstPlay });
    await context.close();
  }
  const keys = Object.keys(runs[0]);
  results[profile.name] = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))]));
}
await browser.close();
console.log(JSON.stringify({ unit: 'ms (median)', medians: results }, null, 1));
process.exit(0);
