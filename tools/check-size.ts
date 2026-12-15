/**
 * Build size budget: reports every build folder (raw and gzip) and fails if one exceeds the
 * budget. Run after building: `npm run build && npm run size`.
 *
 * Budgets: our target is under 5 MB in total (design brief). CrazyGames' limits are far above
 * that (20 MB to qualify for the mobile homepage, 1500 files; docs/crazygames-requirements.md).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUILDS = ['dist', 'dist-basic', 'dist-full'];
const BUDGET_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 1500;

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
let failed = false;
let found = 0;
for (const dir of BUILDS) {
  if (!existsSync(dir)) continue;
  found += 1;
  const files = filesIn(dir);
  let raw = 0;
  let gzip = 0;
  const rows = files.map((file) => {
    const bytes = readFileSync(file);
    const zipped = gzipSync(bytes, { level: 9 }).length;
    raw += bytes.length;
    gzip += zipped;
    return `  ${relative(dir, file).padEnd(36)} ${kb(bytes.length).padStart(11)} ${kb(zipped).padStart(11)} gzip`;
  });
  const ok = raw <= BUDGET_BYTES && files.length <= MAX_FILES;
  failed ||= !ok;
  console.log(
    `${ok ? 'OK  ' : 'OVER'} ${dir}: ${kb(raw)} (${kb(gzip)} gzip), ${String(files.length)} files` +
      ` - budget ${kb(BUDGET_BYTES)}, ${String(MAX_FILES)} files`,
  );
  console.log(rows.join('\n'));
}
if (found === 0) {
  console.log('No build found: run npm run build (or build:basic / build:full) first.');
  process.exitCode = 1;
} else if (failed) {
  process.exitCode = 1;
}
