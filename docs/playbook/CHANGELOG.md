# Kit changelog

Changes to the playbook, the kit code and the Claude skill. Newest first. Each entry gives the kit version (`package.json`), the date, what changed and why (with the docs page when CrazyGames changed something).

When you change the kit: bump `version` in `package.json` (minor for new rules or features, patch for fixes), add an entry here, run `npm run check`, then `npm run skill:install` so the skill uses the new version.

## 1.0.0 (2026-12-15)

First version, extracted from Relic Driller after its Basic Launch submission (2026-12-13).

- **Playbook** (`docs/playbook/`): chapters 00–11, lessons learned, deprecated rules, this changelog and `sources.json` (17 CrazyGames docs pages, verified 2026-12-13, content hashes recorded 2026-12-15).
- **Starter code:**
  - Engine-free core: platform/SDK wrapper, versioned saves with backup and migrations, ad pacing and `AdService`, adaptive viewport, fixed-step runner, seeded RNG, timing marks, skippable clock.
  - Phaser 3 glue: scaler, responsive scenes, UI widgets, procedural audio and icons.
  - A placeholder game ("Catch Starter"): home → play → results, an upgrade, rewarded "2× coins" and "+1 life", a midgame ad at the break.
- **Tools:**
  - Validated CrazyGames zips and the size budget.
  - QA scripts: smoke, startup, browsers, matrix, ads-real, ads-fake.
  - Covers and preview videos rendered from the game, and a contact sheet to check the videos.
- **Keeping current:**
  - `npm run docs:check`;
  - a monthly GitHub Action that opens an issue when the docs change;
  - Dependabot for npm and Actions;
  - the skill's "Update the kit" mode.
- **Skill:** `/crazygames-game`, installed with `npm run skill:install`.
