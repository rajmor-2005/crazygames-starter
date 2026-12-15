/**
 * Packages the CrazyGames builds for upload: `npm run package` builds both and writes
 *
 *   release/relic-driller-basic.zip   (Basic Launch: SDK, no ads)
 *   release/relic-driller-full.zip    (Full Launch: SDK and ads)
 *
 * Each zip has index.html at its root and only relative paths. Before zipping, every build is
 * checked against the CrazyGames technical requirements (docs/crazygames-requirements.md):
 * relative paths only, no external scripts except the CrazyGames SDK, at most 1500 files, and
 * our own 5 MB budget (their limit is 50 MB without, 250 MB with the SDK).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync, type Zippable } from 'fflate';
import { GAME_ID } from '../src/config.ts';

const TARGETS = [
  { name: 'basic', dir: 'dist-basic' },
  { name: 'full', dir: 'dist-full' },
] as const;
const RELEASE_DIR = 'release';
const ALLOWED_EXTERNAL = ['https://sdk.crazygames.com/crazygames-sdk-v3.js'];
const MAX_FILES = 1500;
const BUDGET_BYTES = 5 * 1024 * 1024;
/** Fixed timestamps keep the zips byte-identical for identical builds. */
const ZIP_DATE = new Date('2026-01-01T00:00:00Z');

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

/** Everything that would break the upload, as readable messages (empty when fine). */
function problemsWith(dir: string, files: readonly string[]): string[] {
  const problems: string[] = [];
  const index = join(dir, 'index.html');
  if (!existsSync(index)) return [`${dir}: no index.html at the root (run the build first)`];

  const html = readFileSync(index, 'utf8');
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g)) {
    const url = match[1] ?? '';
    if (url.startsWith('data:') || url.startsWith('#')) continue;
    if (/^(https?:)?\/\//.test(url)) {
      if (!ALLOWED_EXTERNAL.includes(url))
        problems.push(`index.html loads an external file: ${url}`);
    } else if (url.startsWith('/')) {
      problems.push(`index.html uses an absolute path (CrazyGames requires relative): ${url}`);
    }
  }
  if (!html.includes(ALLOWED_EXTERNAL[0] ?? '')) {
    problems.push('index.html does not load the CrazyGames SDK (is this a CrazyGames build?)');
  }

  for (const file of files) {
    const rel = relative(dir, file);
    if (rel.endsWith('.map')) problems.push(`source map in the build: ${rel}`);
    if (/\.(js|html|css)$/.test(rel) && readFileSync(file, 'utf8').includes('localhost:51')) {
      problems.push(`dev server address left in ${rel}`);
    }
  }
  if (files.length > MAX_FILES)
    problems.push(`${String(files.length)} files (limit ${String(MAX_FILES)})`);
  const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);
  if (bytes > BUDGET_BYTES) problems.push(`${(bytes / 1048576).toFixed(2)} MB (budget 5 MB)`);
  return problems;
}

mkdirSync(RELEASE_DIR, { recursive: true });
let failed = false;
for (const target of TARGETS) {
  const files = existsSync(target.dir) ? filesIn(target.dir) : [];
  const problems = problemsWith(target.dir, files);
  if (problems.length > 0) {
    failed = true;
    console.error(`✖ ${target.dir}\n  ${problems.join('\n  ')}`);
    continue;
  }
  const entries: Zippable = {};
  for (const file of files) {
    // Zip paths always use forward slashes, whatever the OS.
    const path = relative(target.dir, file).split(sep).join('/');
    entries[path] = [readFileSync(file), { mtime: ZIP_DATE }];
  }
  const zip = zipSync(entries, { level: 9 });
  const out = join(RELEASE_DIR, `${GAME_ID}-${target.name}.zip`);
  writeFileSync(out, zip);
  console.log(`✔ ${out}  ${(zip.length / 1024).toFixed(1)} KB, ${String(files.length)} files:`);
  for (const path of Object.keys(entries)) console.log(`    ${path}`);
}
process.exitCode = failed ? 1 : 0;
