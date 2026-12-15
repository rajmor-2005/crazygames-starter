// Shared helpers for the QA scripts (see tools/qa/README.md).
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

/** Screenshots and generated files go here (git-ignored). */
export const OUT_DIR = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });

/** Installed browser to drive: msedge (default) or chrome. Override with QA_BROWSER. */
export const CHANNEL = process.env.QA_BROWSER ?? 'msedge';

export function launch(options = {}) {
  return chromium.launch({
    channel: CHANNEL,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
    ...options,
  });
}

/** Waits for a startup timing mark (src/core/perf.ts) in a page or frame. */
export function waitForMark(target, name, timeout = 60000) {
  return target.waitForFunction((n) => performance.getEntriesByName(n).length > 0, name, {
    timeout,
    polling: 50,
  });
}

/** Milliseconds from navigation start to a timing mark (NaN if missing). */
export function markTime(target, name) {
  return target.evaluate(
    (n) => Math.round(performance.getEntriesByName(n)[0]?.startTime ?? NaN),
    name,
  );
}

/** Dev builds only: waits until a Phaser scene is active. */
export function waitScene(page, key, timeout = 60000) {
  return page.waitForFunction((k) => window.__dev?.game.scene.isActive(k), key, {
    timeout,
    polling: 100,
  });
}

/** Walks a scene's display list (including containers) and calls `visit` for each object. */
const WALK = `(scene, visit) => {
  const walk = (o) => {
    if (!o || o.visible === false) return;
    visit(o);
    const kids = o.list ?? null;
    if (Array.isArray(kids)) for (const k of kids) walk(k);
  };
  for (const o of scene.children.list) walk(o);
}`;

/** Dev builds only: CSS position of the button labelled `label` in scene `sceneKey`. */
export function buttonAt(page, sceneKey, label) {
  return page.evaluate(
    ([key, text, walkSrc]) => {
      const walk = new Function(`return ${walkSrc}`)();
      const { game, scaler } = window.__dev;
      let found = null;
      walk(game.scene.getScene(key), (o) => {
        if (found || o.type !== 'Container' || !o.input) return;
        if ((o.list ?? []).some((c) => c.type === 'Text' && c.text === text)) {
          const m = o.getWorldTransformMatrix();
          found = { x: m.tx * scaler.viewport.cssPerUnit, y: m.ty * scaler.viewport.cssPerUnit };
        }
      });
      return found;
    },
    [sceneKey, label, WALK],
  );
}

/** Dev builds only: presses and releases the button labelled `label` (like a player). */
export async function clickButton(page, sceneKey, label) {
  const pos = await buttonAt(page, sceneKey, label);
  if (!pos) throw new Error(`button "${label}" not found in ${sceneKey}`);
  await page.mouse.move(pos.x, pos.y);
  await page.mouse.down();
  await page.mouse.up();
  return pos;
}

/** Dev builds only: labels of the visible buttons of a scene. */
export function buttons(page, sceneKey) {
  return page.evaluate(
    ([key, walkSrc]) => {
      const walk = new Function(`return ${walkSrc}`)();
      const out = [];
      walk(window.__dev.game.scene.getScene(key), (o) => {
        if (o.type !== 'Container' || !o.input) return;
        const label = (o.list ?? []).find((c) => c.type === 'Text')?.text;
        if (label) out.push(label);
      });
      return out;
    },
    [sceneKey, WALK],
  );
}

/** Dev builds only: every visible text in a scene. */
export function texts(page, sceneKey) {
  return page.evaluate(
    ([key, walkSrc]) => {
      const walk = new Function(`return ${walkSrc}`)();
      const out = [];
      walk(window.__dev.game.scene.getScene(key), (o) => {
        if (o.type === 'Text' && o.text) out.push(o.text);
      });
      return out;
    },
    [sceneKey, WALK],
  );
}

/** The game's save, from localStorage (any `<id>:save` key). */
export function readSave(page) {
  return page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith(':save'));
    return key ? JSON.parse(localStorage.getItem(key)) : null;
  });
}

export function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Frame-time statistics from requestAnimationFrame intervals (ms). */
export function frameStats(frames) {
  const sorted = [...frames].sort((a, b) => a - b);
  const q = (p) => +sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))].toFixed(1);
  const total = frames.reduce((a, b) => a + b, 0);
  return {
    frames: frames.length,
    avgFps: +((frames.length * 1000) / total).toFixed(1),
    p50ms: q(0.5),
    p95ms: q(0.95),
    worstMs: +sorted[sorted.length - 1].toFixed(1),
  };
}

/** Records requestAnimationFrame intervals in the page for `count` frames. */
export function sampleFrames(page, count = 300) {
  return page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const frames = [];
        let last = performance.now();
        const tick = (now) => {
          frames.push(now - last);
          last = now;
          if (frames.length < n) requestAnimationFrame(tick);
          else resolve(frames);
        };
        requestAnimationFrame(tick);
      }),
    count,
  );
}
