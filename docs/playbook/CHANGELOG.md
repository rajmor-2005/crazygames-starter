# Kit changelog

Changes to the playbook, the kit code and the Claude skill. Newest first. Each entry gives the kit version (`package.json`), the date, what changed and why (with the docs page when CrazyGames changed something).

When you change the kit: bump `version` in `package.json` (minor for new rules or features, patch for fixes), add an entry here, run `npm run check`, then `npm run skill:install` so the skill uses the new version.

## 1.3.0 (2026-12-15)

**The kit contains no game.** It is the knowledge and the reusable code for making CrazyGames games.

- **Removed from the kit:**
  - the empty starting game: `src/game/`, `src/main.ts`, `index.html`, `src/debug/`;
  - the placeholder covers and screenshots;
  - the demo website. `deploy-pages.yml` now runs only in game repositories.
- **New reusable code:**
  - `src/engine/bootGame.ts`: the whole CrazyGames start-up wiring in one call (SDK first, resolution, audio unlock and mute, ad pause and mute, save on hide, dev hooks, debug menu, cover).
  - `src/engine/CoverSceneBase.ts`: the title is placed outside the label zone, and the game draws the rest.
  - `src/core/coverLayout.ts`: label zones, cover sizes and the title area, unit-tested.
  - `src/engine/debug/`: a generic debug menu that takes the game's own actions, and the URL flags.
- **New chapter `12-game-setup.md`:** the tested code a new game starts with (`index.html`, a `main.ts` that calls `bootGame()`, a session, a save schema, ad rules, the scenes, a cover scene). It was verified in a game made from the kit with `npm run check`, `smoke.mjs`, every `ads-fake.mjs` scenario and the cover render.
- **Updated:** `init-game`, `AGENTS.md`, the skill, the README and the playbook for the new flow: template, `init-game`, then chapter 12, then the phases.

## 1.2.0 (2026-12-15)

The template no longer contains a sample game.

- **Empty starting game.** `src/game/` is now a skeleton:
  - Home: title, PLAY, sound and music toggles;
  - Play: an empty fixed-step loop with a Finish button;
  - Results;
  - a version-1 save of runs and settings.

  It keeps all the platform plumbing: `gameplayStart`/`gameplayStop`, the midgame ad at the break, saves and timing marks. Rewarded offers are a commented example in `src/game/data/ads.ts`. The cover is a placeholder. Removed: the sample game's rules, art, balance numbers, upgrade and coins.

- **Agent instructions.** `AGENTS.md` holds the instructions for any AI agent: what the repo is, where each rule is, the steps for a new game, the hard rules, the code map, the commands and a quick reference. `CLAUDE.md` imports it. `init-game` writes both files for each new game, from `docs/game/AGENTS.template.md` and `CLAUDE.template.md`.
- **QA scripts.** Updated for the empty game. `ads-fake` scenarios: `midgameAtBreak`, `adblock`, `mute`, `dataModule`, `sdkBlocked`, `adsDisabledForSession`.

## 1.1.0 (2026-12-15)

The kit is now a general starting point for any game, not a record of one game.

- **`npm run init-game -- "Title"`** (`tools/init-game.mjs`) turns a fresh copy made with "Use this template" into a new game project. It:
  - sets the title and id;
  - copies the document templates into `docs/`;
  - writes the game's README, CHANGELOG and CLAUDE.md;
  - keeps the playbook as a snapshot;
  - removes the kit-only parts.

  It refuses to run inside the kit itself.

- **Playbook and templates rewritten for any game and genre.** One game's vocabulary is removed. Lessons are stated generally. Design and pacing targets are given per game type, and the ad pacing numbers are the kit's defaults.
- **New template:** `docs/game/README.md` (the new game's README).

## 1.0.0 (2026-12-15)

First version: the infrastructure, tools and lessons of a first CrazyGames game (Basic Launch submission, 2026-12-13), made general for any future game.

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
