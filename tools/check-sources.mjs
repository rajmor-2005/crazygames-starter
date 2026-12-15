// Keeps the playbook honest: fetches every CrazyGames docs page listed in
// docs/playbook/sources.json, hashes its main text and reports pages that CHANGED since they
// were last verified, pages that are STALE (verified longer ago than `maxAgeDays`) and pages
// that FAILED to load. Node built-ins only (runs in CI without `npm ci`).
//
//   npm run docs:check            report; exit code 1 if anything needs a human
//   node tools/check-sources.mjs --markdown   the same report as Markdown (GitHub issue body)
//   npm run docs:check:update     after you re-read the changed pages and fixed the playbook:
//                                 stores the new hashes and marks them verified today
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../docs/playbook/sources.json', import.meta.url));
const args = new Set(process.argv.slice(2));
const UPDATE = args.has('--update');
const MARKDOWN = args.has('--markdown');
const today = new Date().toISOString().slice(0, 10);
const manifest = JSON.parse(readFileSync(FILE, 'utf8'));
const maxAgeDays = manifest.maxAgeDays ?? 90;

/** The page's readable text: the <article> (or <main>, or <body>) without markup. */
function mainText(html) {
  const pick = (tag) => html.match(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`, 'i'))?.[0];
  const part = pick('article') ?? pick('main') ?? pick('body') ?? html;
  return part
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, (e) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>' })[e] ?? e)
    .replace(/\s+/g, ' ')
    .trim();
}

function daysSince(date) {
  return date ? Math.floor((Date.now() - Date.parse(date)) / 86_400_000) : Infinity;
}

const rows = [];
for (const source of manifest.sources) {
  const row = { id: source.id, url: source.url, usedIn: source.usedIn ?? [] };
  try {
    const response = await fetch(source.url, {
      headers: { 'user-agent': 'crazygames-starter docs check', accept: 'text/html' },
      redirect: 'follow',
    });
    if (!response.ok) throw new Error(`HTTP ${String(response.status)}`);
    const text = mainText(await response.text());
    const hash = createHash('sha256').update(text).digest('hex').slice(0, 16);
    row.hash = hash;
    row.status =
      source.hash === null || source.hash === undefined
        ? 'new'
        : source.hash === hash
          ? 'unchanged'
          : 'changed';
  } catch (error) {
    row.status = 'failed';
    row.error = String(error.message ?? error);
  }
  row.age = daysSince(source.verified ?? manifest.verified);
  row.stale = row.age > maxAgeDays;
  rows.push(row);
  if (UPDATE && row.hash) {
    // A first hash only records the baseline; anything else means a human re-read the page.
    if (row.status !== 'new') source.verified = today;
    source.hash = row.hash;
  }
}

const needsHuman = rows.filter((r) => r.status === 'changed' || r.status === 'failed' || r.stale);
const baseline = rows.filter((r) => r.status === 'new');
if (UPDATE) {
  if (rows.some((r) => r.status !== 'new' && r.hash)) manifest.verified = today;
  writeFileSync(FILE, `${JSON.stringify(manifest, null, 2)}\n`);
}

if (MARKDOWN) {
  const lines = [
    `CrazyGames docs check, ${today}. Pages listed in \`docs/playbook/sources.json\`.`,
    '',
    '| Page | Status | Last verified | Playbook chapters |',
    '| --- | --- | --- | --- |',
    ...rows.map(
      (r) =>
        `| [${r.id}](${r.url}) | ${r.status}${r.stale ? ', stale' : ''}${r.error ? ` (${r.error})` : ''} | ${Number.isFinite(r.age) ? `${String(r.age)} days ago` : 'never'} | ${r.usedIn.join(', ')} |`,
    ),
    '',
    '**What to do** (the "Update the kit" procedure, docs/playbook/00-overview.md):',
    '',
    '1. Re-read every page marked changed, failed or stale.',
    '2. Fix the playbook chapters listed, the code and the skill; move outdated rules to `docs/playbook/deprecated.md`.',
    '3. Add an entry to `docs/playbook/CHANGELOG.md`.',
    '4. Run `npm run check`, then `npm run docs:check:update` and `npm run skill:install`, and commit.',
  ];
  console.log(lines.join('\n'));
} else {
  for (const r of rows) {
    const flag = r.status === 'unchanged' && !r.stale ? 'ok  ' : 'CHECK';
    console.log(
      `${flag} ${r.status.padEnd(9)} ${String(Number.isFinite(r.age) ? r.age : '-').padStart(4)} d  ${r.url}${r.error ? `  (${r.error})` : ''}`,
    );
  }
  if (baseline.length > 0 && !UPDATE) {
    console.log(
      `\n${String(baseline.length)} page(s) have no stored hash yet: run npm run docs:check:update to record the baseline.`,
    );
  }
  console.log(
    needsHuman.length === 0
      ? `\nNothing changed, failed or stale (pages verified within ${String(maxAgeDays)} days).`
      : `\n${String(needsHuman.length)} page(s) need a human: re-read them and update the playbook.`,
  );
}
process.exitCode = !UPDATE && needsHuman.length > 0 ? 1 : 0;
