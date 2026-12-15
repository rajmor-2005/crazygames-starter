// Installs the Claude Code skill `/crazygames-game` into ~/.claude/skills/crazygames-game.
// The installed copy gets the skill's own files plus the CURRENT playbook and game templates,
// so the skill never carries a stale copy: re-run this after every kit update.
// Usage: npm run skill:install
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = fileURLToPath(new URL('../', import.meta.url));
const SOURCE = join(KIT, 'skill', 'crazygames-game');
const TARGET = join(homedir(), '.claude', 'skills', 'crazygames-game');

function gitRemote() {
  try {
    return execFileSync('git', ['remote', 'get-url', 'origin'], {
      cwd: KIT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

if (existsSync(TARGET)) rmSync(TARGET, { recursive: true, force: true });
mkdirSync(TARGET, { recursive: true });
cpSync(SOURCE, TARGET, { recursive: true });
cpSync(join(KIT, 'docs', 'playbook'), join(TARGET, 'reference', 'playbook'), { recursive: true });
cpSync(join(KIT, 'docs', 'game'), join(TARGET, 'reference', 'templates'), { recursive: true });
const pkg = JSON.parse(readFileSync(join(KIT, 'package.json'), 'utf8'));
const kit = {
  localPath: KIT.replace(/[\\/]$/, ''),
  repository: gitRemote(),
  version: pkg.version,
  installedAt: new Date().toISOString(),
};
writeFileSync(join(TARGET, 'reference', 'kit.json'), `${JSON.stringify(kit, null, 2)}\n`);
console.log(`Installed /crazygames-game ${kit.version} to ${TARGET}`);
console.log(`Kit: ${kit.localPath}${kit.repository ? ` (${kit.repository})` : ''}`);
