# CrazyGames Game Kit

Everything I learned taking **Relic Driller** from an empty folder to a CrazyGames submission, packaged so the next game starts from there instead of from zero:

- **A playbook.** [`docs/playbook/`](docs/playbook/00-overview.md) is a handbook for making, testing and shipping a CrazyGames HTML5 game. It covers the requirements, SDK, ads, layout, performance, QA, covers and videos, and the Developer Portal form field by field. Every rule cites the docs page it comes from and the date it was verified.
- **A starter template.** Vite + TypeScript + Phaser 3, with an engine-free core: the CrazyGames SDK wrapper, saves, ad pacing and responsive layout. A tiny placeholder game shows every piece working together.
- **Tools.** Validated CrazyGames upload zips, a size budget and browser QA scripts. Covers and preview videos are rendered from the game itself.
- **A Claude Code skill.** `/crazygames-game` runs the same phased process for every new game, and keeps the kit up to date.

| Home                                         | Play                                  | Results                                     |
| -------------------------------------------- | ------------------------------------- | ------------------------------------------- |
| ![Home screen](docs/images/desktop-home.jpg) | ![Play](docs/images/desktop-play.jpg) | ![Results](docs/images/desktop-results.jpg) |

## Start a new game

1. On GitHub, click **Use this template**, then **Create a new repository**. Clone it.
2. Run `npm ci`, then `npm run dev`, and open http://localhost:5173/. You should see the placeholder game "Catch Starter".
3. In `src/config.ts`, change `GAME_TITLE`, `GAME_ID` and `BACKGROUND_COLOR`. Also change `name` in `package.json` and the favicon in `index.html`.
4. Copy the templates from `docs/game/` into your design and launch documents.
5. Follow [docs/playbook/03-phases.md](docs/playbook/03-phases.md). With Claude Code, run `/crazygames-game` and describe the game.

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
| `src/game/`              | The placeholder game: Boot → Home → Play → Results. It has an upgrade, rewarded "2× coins" and "+1 life", and a midgame ad at the break                                                                                                                   |
| `src/debug/`             | Dev only: debug menu (skip time, coins, relaxed ad pacing, reset), URL flags, cover scene                                                                                                                                                                 |
| `tools/`                 | `check-size.ts`, `package.ts` (zips), `check-sources.mjs` (docs freshness), `install-skill.mjs`, `qa/`, `store/`                                                                                                                                          |
| `docs/playbook/`         | The handbook, `lessons-learned.md`, `deprecated.md`, `CHANGELOG.md`, `sources.json`                                                                                                                                                                       |
| `docs/game/`             | Fill-in templates: design, store listing, submission checklist, QA report, playtest guide, preview video                                                                                                                                                  |
| `skill/crazygames-game/` | The Claude Code skill source                                                                                                                                                                                                                              |

## Commands

| Command                                        | What it does                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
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
