// Checks a rendered preview video by DECODING it (mediabunny) into a grid of frames, saved as a
// PNG next to the video. Do not trust <video> seeking in headless browsers: it can show stale
// frames. Needs `npm run dev` (any localhost page gives the secure context WebCodecs needs).
// Usage: node tools/store/contact-sheet.mjs <video.mp4> [devUrl] [frames=12]
import { readFileSync, writeFileSync } from 'node:fs';
import { launch } from '../qa/lib.mjs';

const [file, url = 'http://localhost:5173/', countArg = '12'] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node tools/store/contact-sheet.mjs <video.mp4> [devUrl] [frames]');
  process.exit(1);
}
const browser = await launch();
const page = await browser.newPage();
await page.route(`${url}__contact-sheet.mp4`, (r) =>
  r.fulfill({ contentType: 'video/mp4', body: readFileSync(file) }),
);
await page.goto(url);
const result = await page.evaluate(
  async ({ src, count }) => {
    const mb = await import('/node_modules/mediabunny/dist/bundles/mediabunny.min.mjs');
    const blob = await (await fetch(src)).blob();
    const input = new mb.Input({ source: new mb.BlobSource(blob), formats: mb.ALL_FORMATS });
    const duration = await input.computeDuration();
    const track = await input.getPrimaryVideoTrack();
    const thumbW = 320;
    const thumbH = Math.round((thumbW * track.displayHeight) / track.displayWidth);
    // `fit` is required when both width and height are given.
    const sink = new mb.CanvasSink(track, { width: thumbW, height: thumbH, fit: 'fill' });
    const cols = 4;
    const rows = Math.ceil(count / cols);
    const sheet = document.createElement('canvas');
    sheet.width = cols * thumbW;
    sheet.height = rows * (thumbH + 20);
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    ctx.font = '14px sans-serif';
    const times = Array.from({ length: count }, (_, i) => (duration * (i + 0.5)) / count);
    let i = 0;
    for await (const frame of sink.canvasesAtTimestamps(times)) {
      const x = (i % cols) * thumbW;
      const y = Math.floor(i / cols) * (thumbH + 20);
      if (frame) ctx.drawImage(frame.canvas, x, y + 20);
      ctx.fillStyle = '#fff';
      ctx.fillText(`${times[i].toFixed(1)} s`, x + 6, y + 15);
      i += 1;
    }
    return {
      duration,
      size: [track.displayWidth, track.displayHeight],
      png: sheet.toDataURL('image/png').split(',')[1],
    };
  },
  { src: `${url}__contact-sheet.mp4`, count: Number(countArg) },
);
const out = file.replace(/\.mp4$/i, '-contact-sheet.png');
writeFileSync(out, Buffer.from(result.png, 'base64'));
console.log(`${out}: ${result.duration.toFixed(1)} s, ${result.size.join('x')}`);
await browser.close();
process.exit(0);
