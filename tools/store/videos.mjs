// Renders the two CrazyGames preview videos (MP4, H.264, no audio) from the game itself, in the
// dev build's attract mode (?demo=1). Needs `npm run dev`, and the covers rendered first
// (node tools/store/assets.mjs <url> covers): the cover is the opening frame.
// Usage: node tools/store/videos.mjs [devUrl] [landscape|portrait]
//
// CrazyGames rules (docs/playbook/09-store-assets.md): 15-20 s, landscape 16:9 and portrait 2:3
// at 1080p, the cover as the opening frame, no cursor, no fast-forwarding. Phaser's own loop is
// stopped and the game is stepped by exactly 1/30 s per recorded frame, so every recorded second
// is one second of gameplay; moments in between are skipped off camera, which makes cuts, not
// fast-forward. Frames are encoded in the browser with WebCodecs (needs a secure context:
// localhost is fine) and muxed by mediabunny.
//
// For a new game, edit the SHOT LIST inside record() below.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, waitScene } from '../qa/lib.mjs';

const [url = 'http://localhost:5173/', only] = process.argv.slice(2);
const ASSETS = fileURLToPath(new URL('../../store-assets/', import.meta.url));
const VIDEOS = [
  { name: 'landscape', width: 1920, height: 1080, cover: 'cover-landscape-1920x1080.png' },
  { name: 'portrait', width: 1080, height: 1620, cover: 'cover-video-portrait-1080x1620.png' },
];
const FPS = 30;

/** Runs in the page: records the shot list and hands the MP4 back in base64 pieces. */
async function record({ coverDataUrl, fps }) {
  const mb = await import('/node_modules/mediabunny/dist/bundles/mediabunny.min.mjs');
  const game = window.__dev.game;
  game.loop.stop(); // from here on, game time only moves when we step it
  const view = game.canvas;
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = view.width;
  frameCanvas.height = view.height;
  const ctx = frameCanvas.getContext('2d');
  const output = new mb.Output({
    format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }),
    target: new mb.BufferTarget(),
  });
  const source = new mb.CanvasSource(frameCanvas, {
    codec: 'avc',
    bitrate: 8_000_000,
    keyFrameInterval: 1,
  });
  output.addVideoTrack(source, { frameRate: fps });
  await output.start();

  const dt = 1000 / fps;
  let time = performance.now();
  let frame = 0;
  const step = () => {
    time += dt;
    game.step(time, dt);
  };
  const emit = async () => {
    await source.add(frame / fps, 1 / fps);
    frame += 1;
  };
  /** Plays `seconds` of game time, recording every frame; `onFrame(i)` runs before each. */
  const shoot = async (seconds, onFrame) => {
    const frames = Math.round(seconds * fps);
    for (let i = 0; i < frames; i++) {
      onFrame?.(i);
      step();
      ctx.drawImage(view, 0, 0); // same task as the render: the WebGL frame is still there
      await emit();
    }
  };
  /**
   * Plays off camera until `done()` (at most `maxSeconds` of game time). Yields after each step
   * so the game's pending promise callbacks run (the play -> results hand-over awaits the ad
   * break, even when there is no ad).
   */
  const skipUntil = async (done, maxSeconds, what) => {
    for (let i = 0; i < maxSeconds * fps && !done(); i++) {
      step();
      await null;
    }
    if (!done()) throw new Error(`never reached: ${what}`);
  };
  const scene = (key) => game.scene.getScene(key);
  const active = (key) => game.scene.isActive(key);

  // ---- SHOT LIST (edit per game; keep the total at 15-20 s) ----
  // 1. The cover as the opening frame (required), for one second.
  const cover = new Image();
  cover.src = coverDataUrl;
  await cover.decode();
  for (let i = 0; i < fps; i++) {
    ctx.drawImage(cover, 0, 0, frameCanvas.width, frameCanvas.height);
    await emit();
  }
  // 2. The home screen: PLAY presses itself, the run starts.
  await skipUntil(() => active('Home'), 5, 'home');
  await shoot(5);
  // 3. Later in the run: faster items, more hazards, the autopilot catching.
  await skipUntil(() => active('Play') && scene('Play').sim.time >= 16, 60, 'mid-run');
  await shoot(6);
  // 4. The results: the score and coins count up.
  await skipUntil(() => active('Results'), 90, 'results');
  await shoot(3);
  // 5. Back home: an upgrade is bought on camera.
  await skipUntil(() => active('Home'), 30, 'home again');
  await shoot(1.5, (i) => {
    if (i === 6) scene('Home').buyUpgrade();
  });
  // ---- END OF SHOT LIST ----

  source.close();
  await output.finalize();
  const bytes = new Uint8Array(output.target.buffer);
  const piece = 2 * 1024 * 1024;
  for (let i = 0; i < bytes.length; i += piece) {
    const b64 = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.readAsDataURL(new Blob([bytes.subarray(i, i + piece)]));
    });
    await window.__videoPart(b64);
  }
  return { frames: frame, seconds: frame / fps, bytes: bytes.length };
}

const browser = await launch();
for (const video of VIDEOS) {
  if (only && only !== video.name) continue;
  const context = await browser.newContext({
    viewport: { width: video.width, height: video.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const parts = [];
  await page.exposeFunction('__videoPart', (b64) => {
    parts.push(Buffer.from(b64, 'base64'));
  });
  await page.goto(`${url}?demo=1`);
  await waitScene(page, 'Home');
  const coverDataUrl = `data:image/png;base64,${readFileSync(ASSETS + video.cover).toString('base64')}`;
  const stats = await page.evaluate(record, { coverDataUrl, fps: FPS });
  const path = `${ASSETS}preview-${video.name}-${String(video.width)}x${String(video.height)}.mp4`;
  writeFileSync(path, Buffer.concat(parts));
  console.log(
    `${path}: ${stats.seconds.toFixed(1)} s, ${String(stats.frames)} frames, ${(stats.bytes / 1048576).toFixed(1)} MB`,
    errors.length ? errors : '',
  );
  await context.close();
}
await browser.close();
process.exit(0);
