# CrazyGames Game Kit

[![Deploy demo to GitHub Pages](https://github.com/rajmor-2005/crazygames-starter/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/rajmor-2005/crazygames-starter/actions/workflows/deploy-pages.yml)

**Live demo of the empty starting game:** https://rajmor-2005.github.io/crazygames-starter/

A reusable starting point for **any** HTML5 game you make for [CrazyGames](https://docs.crazygames.com/): whatever the genre, whatever the idea. Create a new repository from this template, run one command, and you start with everything a CrazyGames game needs already built and tested, plus a handbook for the rest.

- **A playbook.** [`docs/playbook/`](docs/playbook/00-overview.md) is a step-by-step handbook for making, testing and shipping a CrazyGames HTML5 game. It covers requirements, SDK, ads, layout, performance, QA, covers and videos, the Developer Portal form field by field, and what to do after launch. Every CrazyGames rule cites the docs page it comes from and the date it was verified.
- **A starter codebase.** Vite + TypeScript + Phaser 3. The engine-free core has the CrazyGames SDK wrapper, saves, ad pacing and responsive layout, all already wired up and tested. The game itself starts **empty**: a title, PLAY, an empty play screen and a results screen, so you build your own game inside it.
- **Tools.** Validated CrazyGames upload zips, a size budget and browser QA scripts. Covers and preview videos are rendered from your game itself.
- **A Claude Code skill.** `/crazygames-game` runs the same phased process for every new game, and keeps this kit up to date when CrazyGames changes its rules.

| Home                                         | Play                                  | Results                                     |
| -------------------------------------------- | ------------------------------------- | ------------------------------------------- |
| ![Home screen](docs/images/desktop-home.jpg) | ![Play](docs/images/desktop-play.jpg) | ![Results](docs/images/desktop-results.jpg) |

_The empty starting game that ships with the template: everything around the game is ready, and the play screen is yours._

## Start a new game

1. On GitHub, click **Use this template**, then **Create a new repository** (one repository per game). Clone it.
2. Make it your game:

   ```sh
   npm ci
   npm run init-game -- "My Game Title"
   npm run check
   npm run dev
   ```

   `init-game` does four things:
   - sets the title and id (save keys, zip names) everywhere;
   - copies the document templates into `docs/` (design, store listing, submission checklist, QA report, playtest guide, preview video);
   - writes the game's `README.md`, `CHANGELOG.md`, `AGENTS.md` and `CLAUDE.md` (instructions for AI agents);
   - removes the parts only the kit needs.

   Add `--dry-run` to see the changes first.

3. Commit, then follow [docs/playbook/03-phases.md](docs/playbook/03-phases.md): design first, then build your game inside `src/game/` (put the play in `PlayScene.step`). With Claude Code, run `/crazygames-game` and describe your game.

The kit stays the source of truth. Your game keeps a snapshot of the playbook. The live version is in this repository and in the installed skill.

## For AI agents (Claude, Codex, Cursor, Copilot, Gemini…)

[AGENTS.md](AGENTS.md) holds everything an AI agent needs: what the repo is, where each rule is, the exact steps for a new game, the hard rules, the code map, the commands, and a quick reference of the CrazyGames rules. [CLAUDE.md](CLAUDE.md) imports it for Claude Code. So you never have to explain CrazyGames again; just describe the game.

## What is inside

```mermaid
flowchart TB
  game["src/game: your game (scenes, sim, data, save schema)"]
  engine["src/engine: Phaser 3 glue (scaler, UI, audio)"]
  core["src/core: engine-free (platform, saves, ads, viewport)"]
  sdk["CrazyGames SDK v3 (basic and full builds only)"]
  game --> engine
  game --> core
  engine --> core
  core --> sdk
```

| Path                     | What it is                                                                                                                                                                                                                                                |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config.ts`          | Title, id (save keys, zip names), colours, viewport options                                                                                                                                                                                               |
| `src/core/`              | **Engine-free**, unit-tested, reusable with any JS engine (lint-enforced)                                                                                                                                                                                 |
| `src/core/platform/`     | `PlatformService` with `LocalPlatform` and `CrazyGamesPlatform`. Defensive: a blocked script, a failed init or the off-site `disabled` mode all fall back to local play. Data module saves are copied once from a local save. Platform mute is supported. |
| `src/core/save/`         | Versioned saves with a backup slot, a copy of corrupt data, and migrations                                                                                                                                                                                |
| `src/core/ads/`          | `AdService`, the only door to ads, and `adPolicy`: pure pacing rules, one ad moment per break, rewards only on `adFinished`                                                                                                                               |
| `src/core/*.ts`          | Adaptive design-unit viewport, fixed-step runner, seeded RNG, timing marks, a skippable clock                                                                                                                                                             |
| `src/engine/`            | Responsive scaler (device resolution, any iframe), scene base, buttons, toasts, procedural audio and icons                                                                                                                                                |
| `src/game/`              | **The empty starting game:** Boot → Home (title, PLAY) → Play (empty, with Finish) → Results. It already calls the platform events, saves runs, and has the midgame ad at the break; rewarded offers are a commented example in `src/game/data/ads.ts`    |
| `src/debug/`             | Dev only: debug menu (skip time, coins, relaxed ad pacing, reset), URL flags, cover scene                                                                                                                                                                 |
| `tools/`                 | `check-size.ts`, `package.ts` (zips), `check-sources.mjs` (docs freshness), `install-skill.mjs`, `qa/`, `store/`                                                                                                                                          |
| `docs/playbook/`         | The handbook, `lessons-learned.md`, `deprecated.md`, `CHANGELOG.md`, `sources.json`                                                                                                                                                                       |
| `docs/game/`             | Fill-in templates: design, store listing, submission checklist, QA report, playtest guide, preview video                                                                                                                                                  |
| `skill/crazygames-game/` | The Claude Code skill source                                                                                                                                                                                                                              |

## Commands

| Command                                        | What it does                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm run init-game -- "Title"`                 | Once, in a new repository made from this template: turn the kit into your game                                  |
| `npm run dev`                                  | Demo build, no SDK. The debug menu is the DEV button (or the ` key)                                             |
| `npm run dev:basic` / `dev:full`               | With the CrazyGames SDK in its localhost test mode; `full` adds ads                                             |
| `npm run check`                                | Typecheck, lint, formatting and unit tests                                                                      |
| `npm run build` / `build:basic` / `build:full` | Public demo (`dist/`), Basic Launch (`dist-basic/`), Full Launch (`dist-full/`)                                 |
| `npm run size`                                 | Size of each build against the 5 MB budget                                                                      |
| `npm run package`                              | Check, build both CrazyGames versions, validate them, write `release/<id>-basic.zip` and `-full.zip`            |
| `node tools/qa/smoke.mjs`                      | Home → play → results on desktop and a phone, with no errors (more in [tools/qa/README.md](tools/qa/README.md)) |
| `node tools/store/assets.mjs`                  | Covers (1920×1080, 800×1200, 800×800) and screenshots rendered from the game                                    |
| `node tools/store/videos.mjs`                  | The two preview videos (16:9 and 2:3, 1080p, 15–20 s) rendered frame by frame from the game                     |
| `npm run docs:check`                           | Have the CrazyGames docs pages behind the playbook changed?                                                     |
| `npm run skill:install`                        | Install or update `/crazygames-game` in `~/.claude/skills/`                                                     |

**Dev URL flags:**

| Flag           | Effect                                    |
| -------------- | ----------------------------------------- |
| `?timescale=3` | Faster play                               |
| `?cover=1`     | Cover art                                 |
| `&zones=1`     | Draws CrazyGames' label zone on the cover |
| `?demo=1`      | The game plays itself, for recordings     |

## Another engine?

The core in `src/core/` has no engine code, so it works with any JS/TS engine (Phaser 4, PixiJS, Three.js, plain canvas). To switch, replace `src/engine/` and the scenes. For Unity, Godot, Construct or GameMaker, use CrazyGames' SDK for that engine; the playbook's process, rules, store and submission chapters still apply. See [docs/playbook/02-engine-choice.md](docs/playbook/02-engine-choice.md).

## Keeping the kit current

CrazyGames changes its docs, so the kit checks itself:

- **Monthly docs check.** A GitHub Action ([`check-crazygames-docs.yml`](.github/workflows/check-crazygames-docs.yml)) re-checks every docs page the playbook relies on. When one changes, or has not been re-verified for 90 days, it opens an issue.
- **Dependency updates.** Dependabot opens weekly update PRs for npm packages and Actions.
- **Updating.** `/crazygames-game` has an "Update the kit" mode. It re-reads the changed pages and fixes the playbook, code and skill. Outdated rules move to [`deprecated.md`](docs/playbook/deprecated.md) and the change is logged in [`CHANGELOG.md`](docs/playbook/CHANGELOG.md). Finally it reinstalls the skill.
- **Lessons learned.** After each launch, new pitfalls go into [`lessons-learned.md`](docs/playbook/lessons-learned.md).

## One-time GitHub setup

After pushing this repository:

1. **Settings → General:** tick **Template repository**.
2. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.

## Credits and licence

All art and audio are generated in code; libraries are listed in [CREDITS.md](CREDITS.md).

© 2026 the author. **All rights reserved.** The kit is published as a template for my own games. To share it for reuse by others, add a `LICENSE` file (for example MIT) and update this section.
