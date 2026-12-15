// Layout and input matrix on a dev build: iframes from tiny to 4K (nothing clipped, buttons
// reachable, tap targets >= 44 CSS px), touch phones (tap PLAY, steer by dragging), tab
// backgrounding (saved, audio suspended), and a corrupted save (restored, never lost).
// Needs `npm run dev`. Usage: node tools/qa/matrix.mjs [devUrl] [section]
// Sections: iframes, touch, background, saves.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buttonAt, launch, OUT_DIR, readSave, waitScene } from './lib.mjs';

const [url = 'http://localhost:5173/', only] = process.argv.slice(2);
const out = join(OUT_DIR, 'matrix');
mkdirSync(out, { recursive: true });
const browser = await launch();
const results = {};

/** Sizes CrazyGames lists, plus extremes (docs/playbook/06-layout-and-accessibility.md). */
const IFRAMES = [
  // The ten iframe sizes CrazyGames lists for readable content (requirements/gameplay).
  [907, 510],
  [1216, 684],
  [1077, 606],
  [821, 462],
  [1366, 768],
  [1920, 1080],
  [1536, 864],
  [1280, 720],
  [800, 450],
  [1080, 607],
  // Extremes and odd shapes.
  [320, 180],
  [480, 270],
  [2560, 1440],
  [3840, 2160],
  [600, 600],
  [360, 640],
  [1080, 1920],
];

const sections = {
  async iframes() {
    const host = join(out, 'host.html');
    const rows = [];
    for (const [w, h] of IFRAMES) {
      const page = await (
        await browser.newContext({ viewport: { width: w + 40, height: h + 40 } })
      ).newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      writeFileSync(
        host,
        `<body style="margin:20px;background:#333"><iframe src="${url}" width="${w}" height="${h}" style="border:0" allow="autoplay"></iframe></body>`,
      );
      await page.goto(`file:///${host.replace(/\\/g, '/')}`);
      const frame = page.frames()[1];
      await frame.waitForFunction(() => window.__dev?.game.scene.isActive('Home'), null, {
        timeout: 60000,
      });
      await page.waitForTimeout(500);
      const info = await frame.evaluate(() => {
        const { scaler, game } = window.__dev;
        const vp = scaler.viewport;
        const canvas = game.canvas.getBoundingClientRect();
        return {
          canvas: [Math.round(canvas.width), Math.round(canvas.height)],
          designUnits: [Math.round(vp.width), Math.round(vp.height)],
          cssPerUnit: +vp.cssPerUnit.toFixed(3),
        };
      });
      const play = await frame.evaluate(() => {
        const { scaler, game } = window.__dev;
        let found = null;
        const walk = (o) => {
          if (found || !o || o.visible === false) return;
          if (o.type === 'Container' && o.input && (o.list ?? []).some((c) => c.text === 'PLAY')) {
            const m = o.getWorldTransformMatrix();
            found = {
              x: m.tx * scaler.viewport.cssPerUnit,
              y: m.ty * scaler.viewport.cssPerUnit,
              h: o.height * scaler.viewport.cssPerUnit,
            };
          }
          for (const c of o.list ?? []) walk(c);
        };
        for (const o of game.scene.getScene('Home').children.list) walk(o);
        return found;
      });
      const inside = play && play.x > 0 && play.x < w && play.y > 0 && play.y < h;
      await page.screenshot({ path: join(out, `iframe-${w}x${h}.png`) });
      rows.push({
        size: `${w}x${h}`,
        ...info,
        playButtonInside: Boolean(inside),
        playButtonCssHeight: play ? Math.round(play.h) : null,
        fills: info.canvas[0] === w && info.canvas[1] === h,
        errors,
      });
      await page.context().close();
    }
    return rows;
  },

  async touch() {
    const phones = [
      { name: 'phone portrait', width: 390, height: 844 },
      { name: 'phone landscape', width: 844, height: 390 },
      { name: 'small phone', width: 360, height: 640 },
    ];
    const rows = [];
    for (const phone of phones) {
      const context = await browser.newContext({
        viewport: { width: phone.width, height: phone.height },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      const page = await context.newPage();
      await page.goto(url);
      await waitScene(page, 'Home');
      const pos = await buttonAt(page, 'Home', 'PLAY');
      await page.touchscreen.tap(pos.x, pos.y);
      await waitScene(page, 'Play', 10000);
      // Drag to steer: the basket must follow the finger.
      const before = await page.evaluate(
        () => window.__dev.game.scene.getScene('Play').sim.basketX,
      );
      const cdp = await context.newCDPSession(page);
      const y = phone.height * 0.7;
      const touch = (type, x) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
        });
      await touch('touchStart', phone.width * 0.5);
      for (let i = 1; i <= 10; i++) await touch('touchMove', phone.width * (0.5 + i * 0.04));
      await page.waitForTimeout(400);
      await touch('touchEnd');
      const after = await page.evaluate(() => window.__dev.game.scene.getScene('Play').sim.basketX);
      await page.screenshot({ path: join(out, `touch-${phone.width}x${phone.height}.png`) });
      rows.push({ ...phone, tappedPlay: true, steered: after > before + 0.1 });
      await context.close();
    }
    return rows;
  },

  async background() {
    const context = await browser.newContext({ viewport: { width: 1216, height: 684 } });
    const page = await context.newPage();
    await page.goto(url);
    await waitScene(page, 'Home');
    await page.mouse.click(5, 5); // a gesture, so audio is allowed to start
    await page.evaluate(() => window.__dev.session.debugAddCoins(7));
    const hide = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, 'visibilityState', {
          value: h ? 'hidden' : 'visible',
          configurable: true,
        });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await hide(true);
    await page.waitForTimeout(300);
    const r = {
      savedWhenHidden: (await readSave(page))?.coins === 7,
      audioSuspended: await page.evaluate(() => !window.__dev.audio.isRunning),
    };
    await hide(false);
    await page.waitForTimeout(300);
    r.audioResumed = await page.evaluate(() => window.__dev.audio.isRunning);
    await context.close();
    return r;
  },

  async saves() {
    const context = await browser.newContext({ viewport: { width: 1216, height: 684 } });
    const first = await context.newPage();
    await first.goto(url);
    await waitScene(first, 'Home');
    await first.evaluate(() => {
      window.__dev.session.debugAddCoins(5);
      window.__dev.session.debugAddCoins(6);
    });
    // Closing saves the good state (pagehide). Then the main save is broken before the next
    // load, as a crash mid-write would: the backup must come back, with a notice.
    await first.close();
    const page = await context.newPage();
    await page.addInitScript(() => {
      if (sessionStorage.getItem('qa:corrupted')) return;
      sessionStorage.setItem('qa:corrupted', '1');
      const key = Object.keys(localStorage).find((k) => k.endsWith(':save'));
      if (key) localStorage.setItem(key, '{"version":2,"coins":');
    });
    await page.goto(url);
    await waitScene(page, 'Home');
    await page.waitForTimeout(400);
    const r = {
      loadStatus: await page.evaluate(() => window.__dev.session.loadStatus),
      coinsAfterRestore: (await readSave(page))?.coins,
      corruptCopyKept: await page.evaluate(() =>
        Object.keys(localStorage).some((k) => k.endsWith(':save:corrupt')),
      ),
    };
    r.ok = r.loadStatus === 'restoredFromBackup' && r.coinsAfterRestore >= 5 && r.corruptCopyKept;
    await page.screenshot({ path: join(out, 'save-restored.png') });
    await context.close();
    return r;
  },
};

for (const [name, run] of Object.entries(sections)) {
  if (only && only !== name) continue;
  try {
    results[name] = await run();
  } catch (error) {
    results[name] = { failure: String(error).slice(0, 400) };
  }
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
process.exit(0);
