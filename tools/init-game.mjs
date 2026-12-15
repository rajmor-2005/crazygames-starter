// Turns a fresh copy of the kit (GitHub "Use this template", then clone) into a new game project.
//
//   npm run init-game -- "My Game Title" [--id my-game-id] [--dry-run]
//
// It sets the title and id, copies the docs/game templates into docs/, writes the game's
// README, CHANGELOG and CLAUDE.md, keeps docs/playbook as a snapshot, and removes the parts that
// only the kit needs (the skill, the docs checker and its workflow, the placeholder covers and
// screenshots). The placeholder game in src/game stays: replace it step by step.
// Node built-ins only, so it runs before `npm ci`.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const KIT_NAME = 'crazygames-starter';
const at = (...parts) => join(ROOT, ...parts);
const read = (path) => readFileSync(at(path), 'utf8');

function fail(message) {
  console.error(`init-game: ${message}`);
  process.exit(1);
}

// ---- Arguments ----
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
let idArg;
const words = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--id') idArg = args[++i];
  else if (!args[i].startsWith('--')) words.push(args[i]);
}
// Joined, so an unquoted multi-word title works too.
const title = words.join(' ').trim();
if (!title) fail('give the game title: npm run init-game -- "My Game Title" [--id my-game]');
const id =
  idArg ??
  title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
  fail(`"${id}" is not a valid id: use lowercase letters, digits and dashes (--id my-game)`);
}

// ---- Guards: never strip the kit itself ----
const pkg = JSON.parse(read('package.json'));
if (pkg.name !== KIT_NAME) fail(`already initialised (package name is "${pkg.name}")`);
let origin = '';
try {
  origin = execFileSync('git', ['remote', 'get-url', 'origin'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
} catch {
  // No git or no remote: fine for a fresh copy.
}
// Only a hosted remote (https or ssh) can be the kit itself; a local clone's origin is a path.
const hosted = /^(https?:\/\/|git@|ssh:\/\/)/.test(origin.trim());
if (hosted && new RegExp(`[/:]${KIT_NAME}(\\.git)?\\s*$`).test(origin.trim())) {
  fail(
    `this is the kit repository itself (${origin.trim()}). Create a game with "Use this template" first.`,
  );
}
if (basename(ROOT.replace(/[\\/]$/, '')) === KIT_NAME) {
  fail(
    `this folder is named "${KIT_NAME}": run init-game in the game's own folder, not in the kit.`,
  );
}

const kitVersion = pkg.version;
const today = new Date().toISOString().slice(0, 10);
const actions = [];
const written = [];
const write = (path, content) => {
  actions.push(`write  ${path}`);
  written.push(path);
  if (!dryRun) writeFileSync(at(path), content);
};
const remove = (path) => {
  if (!existsSync(at(path))) return;
  actions.push(`remove ${path}`);
  if (!dryRun) rmSync(at(path), { recursive: true, force: true });
};
const fill = (text) =>
  text
    .replaceAll('`<GAME TITLE>`', title)
    .replaceAll('<GAME TITLE>', title)
    .replaceAll('`<GAME ID>`', `\`${id}\``)
    .replaceAll('<GAME ID>', id)
    .replaceAll('<GAME_ID>', id);

// ---- 1. Title and id ----
const quoted = `'${title.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
write(
  'src/config.ts',
  read('src/config.ts')
    .replace(/export const GAME_TITLE = '(?:[^'\\]|\\.)*';/, `export const GAME_TITLE = ${quoted};`)
    .replace(/export const GAME_ID = '[^']*';/, `export const GAME_ID = '${id}';`),
);
pkg.name = id;
pkg.version = '0.1.0';
pkg.description = `${title}, an HTML5 game for CrazyGames.`;
for (const script of ['docs:check', 'docs:check:update', 'skill:install', 'init-game']) {
  delete pkg.scripts[script];
}
write('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
if (existsSync(at('package-lock.json'))) {
  const lock = JSON.parse(read('package-lock.json'));
  lock.name = id;
  lock.version = '0.1.0';
  if (lock.packages?.['']) Object.assign(lock.packages[''], { name: id, version: '0.1.0' });
  write('package-lock.json', `${JSON.stringify(lock, null, 2)}\n`);
}

// ---- 2. Game documents from the templates ----
for (const file of readdirSync(at('docs', 'game'))) {
  if (!file.endsWith('.md')) continue;
  const text = fill(read(`docs/game/${file}`));
  write(file === 'README.md' ? 'README.md' : `docs/${file}`, text);
}
remove('docs/game');
// The playbook snapshot linked to the templates in docs/game/; they now live in docs/.
for (const file of readdirSync(at('docs', 'playbook'))) {
  if (!file.endsWith('.md')) continue;
  const text = read(`docs/playbook/${file}`);
  const relinked = text.replace(/\.\.\/game\/([a-z-]+\.md)?/g, (_, file) => `../${file ?? ''}`);
  if (relinked !== text) write(`docs/playbook/${file}`, relinked);
}
write(
  'CHANGELOG.md',
  `# Changelog\n\n## 0.1.0 (${today})\n\n- Project created from the CrazyGames Game Kit ${kitVersion}.\n`,
);
write(
  'docs/playbook/SNAPSHOT.md',
  `# Playbook snapshot\n\nThis folder is a **read-only snapshot** of the CrazyGames Game Kit playbook, version ${kitVersion}, taken on ${today} when this game was created.\n\nThe live playbook is in the kit repository and in the installed Claude skill (\`/crazygames-game\`, \`~/.claude/skills/crazygames-game/reference/playbook/\`). CrazyGames' rules change: when they do, the kit is updated, not this copy. Do not edit these files; put game-specific notes in \`docs/\`.\n`,
);
write(
  'CLAUDE.md',
  `# ${title}

${title} is an HTML5 game for CrazyGames, created from the CrazyGames Game Kit ${kitVersion} on ${today}.

## Working here

- Use the \`/crazygames-game\` skill (mode "continue a game"). CrazyGames rules come from the kit's **live** playbook in the skill. \`docs/playbook/\` here is a snapshot from ${today}. If the live docs disagree with either, the docs win: say so and cite the page.
- Work phase by phase (\`docs/playbook/03-phases.md\`). Stop at each checkpoint for the user's confirmation, and keep commits small and meaningful.
- \`src/core/\` and the game rules (\`src/game/data\`, \`save\`, \`sim\`, \`session.ts\`) never import Phaser or \`src/engine\`. Every balance number lives in \`src/game/data/\`.
- Saves are sacred: change the save shape only with a new migration, a bumped \`SAVE_VERSION\` and a test. Never change \`GAME_ID\` after launch.
- Never add third-party ads, tracking, analytics or external links. All content must be original. Assets are generated in code or CC0, and recorded in \`CREDITS.md\`.
- Before each commit, run \`npm run check\`. After gameplay changes, also run \`node tools/qa/smoke.mjs\`.
- Stop only the processes you started.
- Lessons that would help future games go to the kit (skill mode "record lessons"), written generally.
`,
);

// ---- 3. Kit-only parts ----
for (const path of [
  'skill',
  'tools/install-skill.mjs',
  'tools/check-sources.mjs',
  '.github/workflows/check-crazygames-docs.yml',
]) {
  remove(path);
}
for (const dir of ['store-assets', 'docs/images']) {
  if (!existsSync(at(dir))) continue;
  for (const file of readdirSync(at(dir))) remove(`${dir}/${file}`);
}
remove('tools/init-game.mjs');

// ---- 4. Format what was written, so the first `npm run check` passes ----
if (!dryRun) {
  try {
    const prettier = await import('prettier');
    for (const path of written) {
      const file = at(path);
      if (!existsSync(file) || path === 'package-lock.json') continue;
      const options = (await prettier.resolveConfig(file)) ?? {};
      const text = readFileSync(file, 'utf8');
      writeFileSync(file, await prettier.format(text, { ...options, filepath: file }));
    }
  } catch {
    console.warn('Prettier is not installed yet: run `npm ci`, then `npm run format`.');
  }
}

console.log(actions.join('\n'));
console.log(`
${dryRun ? 'Dry run: nothing was changed.' : `"${title}" (id ${id}) is ready.`}

Next:
  1. npm run check && npm run dev     (npm ci first if you have not; the placeholder game, now with your title)
  2. git add -A && git commit -m "chore: start ${id} from the CrazyGames Game Kit ${kitVersion}"
  3. Pick BACKGROUND_COLOR (src/config.ts and nothing else) and the favicon (index.html).
  4. Fill in docs/design.md, then replace src/game step by step (docs/playbook/03-phases.md).
     With Claude Code: /crazygames-game
`);
