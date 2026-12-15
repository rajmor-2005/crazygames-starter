# 00. Overview: the CrazyGames Game Kit

This kit is a starting point for **every** HTML5 game you make for CrazyGames: any genre, any idea. It helps you design the game, build it, test it and ship it. It holds three things: **knowledge** (this playbook, `AGENTS.md` and the Claude Code skill), **reusable CrazyGames code** (`src/core/` and `src/engine/`) and **tools** (game setup, QA, store assets, packaging). It contains **no game**: each game lives in its own repository, made from the kit. The process was proven on a real game that went from an empty folder to a CrazyGames Basic Launch submission on 2026-12-13, in 8 phases. Everything that worked is in this kit. Everything that went wrong is written down, so you can avoid it.

The CrazyGames rules in this playbook were checked against docs.crazygames.com on 2026-12-12 and 2026-12-13. Each rule links its source page. The docs change, so read [Keeping this playbook current](#keeping-this-playbook-current) before you trust an old rule.

## What is in the kit

| Part               | Where                      | What it gives you                                                                                                                                                                                                                                                               |
| ------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Playbook           | `docs/playbook/`           | This handbook. Engine-neutral and genre-neutral rules, the phased process, checklists.                                                                                                                                                                                          |
| Agent instructions | `AGENTS.md`, `CLAUDE.md`   | Instructions for any AI agent that works with the kit. `init-game` writes a game's own `AGENTS.md` and `CLAUDE.md`.                                                                                                                                                             |
| Claude Code skill  | `skill/crazygames-game/`   | `/crazygames-game` runs the same phased process with Claude for every new game.                                                                                                                                                                                                 |
| Reusable code      | `src/core/`, `src/engine/` | Vite, TypeScript (strict) and Phaser 3. The platform SDK wrapper, saves, ad pacing, responsive layout, procedural audio, `bootGame()` (the whole start-up wiring) and a cover-scene base. **No game**: a new game adds its own files from [12-game-setup.md](12-game-setup.md). |
| Tools              | `tools/`                   | QA scripts, store-asset tools (covers and videos), the size check and packaging. They run against a game made from the kit, not against the kit itself.                                                                                                                         |
| Game templates     | `docs/game/`               | Fill-in documents for your new game (design, store listing, QA report, submission checklist and more).                                                                                                                                                                          |
| Game setup script  | `tools/init-game.mjs`      | `npm run init-game -- "Title"` turns a fresh copy of the kit into your game's repository.                                                                                                                                                                                       |

The code has two parts in the kit. A game adds a third:

| Folder        | Rule                                                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/core/`   | Engine-free TypeScript: platform, saves, ads, viewport, fixed step, seeded random, timing marks, clock, cover layout. ESLint forbids importing Phaser here. Unit-tested.                               |
| `src/engine/` | Phaser 3 glue: `bootGame()`, scaler, scene base, cover-scene base, UI widgets, audio, and the dev-only debug menu and URL flags (`src/engine/debug/`). Replace this folder if you change engine.       |
| `src/game/`   | **Not in the kit.** Each game creates it, with `index.html` and `src/main.ts`, from the recipe in [12-game-setup.md](12-game-setup.md): data, save schema, session, scenes (and later its simulation). |

### The words of the playbook

The kit has no game. The recipe in [12-game-setup.md](12-game-setup.md) gives every new game the same first screens: a Home screen with the title, a PLAY button and sound and music toggles; a Play screen that says "Your game goes here", with a timer and a Finish button; and a Results screen that counts the runs played. They have no rules, art or rewards of their own. They do the platform work correctly (gameplay events, saves, the ad break), so keep that when you build your game on them.

The playbook uses the recipe's words: a **run** (one round of play), the scenes **`Home` → `Play` → `Results`**, and **the break** (`Play` → `Results`, the natural place for an ad). The QA and store tools expect these scene names and the buttons PLAY, Finish and Continue. Your game adds its own scenes, words and progression (or none). Read "run" as "one round, level or match".

## Start a new game from the kit

1. Open the kit repository on GitHub. Press **Use this template**, then **Create a new repository**. If the button is missing, mark the kit repository as a template once: **Settings → General → Template repository**.
2. Clone your new repository.
3. Run `npm ci`.
4. Run `npm run init-game -- "Your Game Title"`. Add `--id your-game-id` to choose the id yourself (lowercase letters, digits and dashes). Add `--dry-run` to see the changes first.
5. Create the game files from [12-game-setup.md](12-game-setup.md): `index.html`, `src/main.ts` (it calls `bootGame()`) and `src/game/`.
6. Run `npm run check`: it must pass. Then run `npm run dev` and open `http://localhost:5173/`. You should see the Home screen with your title. Commit.
7. Build your game in `src/game/` step by step, in phases 2–8 of [03-phases.md](03-phases.md). With Claude Code, run `/crazygames-game` and describe the game.

What `init-game` does:

- Sets `GAME_TITLE` and `GAME_ID` in `src/config.ts`, and the name and version in `package.json`.
- Copies the `docs/game/*.md` templates into `docs/`, and writes a game `README.md`, `CHANGELOG.md`, `AGENTS.md` and `CLAUDE.md` (the instructions for AI agents).
- Keeps `docs/playbook/` as a read-only snapshot and adds `docs/playbook/SNAPSHOT.md`. The live playbook lives in the kit repository and in the installed skill.
- Removes the kit-only parts: `skill/`, `tools/install-skill.mjs`, `tools/check-sources.mjs`, the docs-check workflow, and `tools/init-game.mjs` itself.
- It does **not** create the game files. Step 5 does that.

Good to know:

- **`GAME_TITLE`** is the name players see (HTML title, cover, home screen). Search CrazyGames first and check that the name is not taken.
- **`GAME_ID`** is in the save keys (`<GAME_ID>:save`) and zip names (`release/<GAME_ID>-basic.zip`). **Never change it after launch**, or players lose their saves.
- Choose `BACKGROUND_COLOR` in `src/config.ts` (the build copies it into your game's `index.html`) and the favicon in `index.html`. Change `VIEWPORT_OPTIONS` only if your game needs a different layout scale.

The skill is installed once, from the kit repository: run `npm run skill:install` there. Game repositories do not have this script.

If you plan a public demo of your game on GitHub Pages: in the game's repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. The workflow `.github/workflows/deploy-pages.yml` then deploys the demo build on every push to `main`. It does not run in the kit repository, which has no game to show. On a free GitHub account, Pages only publishes public repositories.

## How CrazyGames launches a game

```mermaid
flowchart LR
  A["Upload and submit"] --> B["Initial QA review"]
  B --> C["Basic Launch: limited audience, 7-21 days, no ads"]
  C --> D{"All 4 metrics meet the benchmarks?"}
  D -- "yes" --> E["Invitation: Full Implementation and another QA review"]
  E --> F["Full Launch: ads through the SDK"]
```

| Step                | What happens                                                                                                                                                                                                                                                                                       | Source                                                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basic Launch        | The game goes to a limited audience for **7–21 days**. It ends once the game has been live **at least 7 days and has 500+ plays**, or automatically after 21 days. It can be restarted **once**, and only during its first 7 days.                                                                 | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13                                                                        |
| No revenue in Basic | The SDK is optional ("No SDK is needed for Basic Launch"). Monetization is disabled. "If you choose to integrate the SDK during Basic Launch, ads remain disabled."                                                                                                                                | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), [requirements/intro](https://docs.crazygames.com/requirements/intro/), verified 2026-12-13 |
| Updates             | You can upload updates to a game in Basic Launch at any time. They go live quickly.                                                                                                                                                                                                                | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13                                                                        |
| Metrics             | CrazyGames measures the four metrics below.                                                                                                                                                                                                                                                        | [docs home](https://docs.crazygames.com/), [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13                             |
| Full Launch         | If every metric meets its benchmark, the game is **invited** to Full Launch. That needs Full Implementation (SDK gameplay events, ads through the SDK, the Data module for saves, new players land directly in gameplay) and one more QA review. The Basic version stays live while you integrate. | [docs home](https://docs.crazygames.com/), [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13                             |

The verified pages did not say what happens when a metric misses its benchmark. Check the current docs: https://docs.crazygames.com/resources/basic-launch-metrics/.

A game made from the kit has three builds that follow this model:

| Build | Command                               | SDK | Ads | Use                                        |
| ----- | ------------------------------------- | --- | --- | ------------------------------------------ |
| Demo  | `npm run build` → `dist/`             | no  | no  | Public demo, for example GitHub Pages      |
| Basic | `npm run build:basic` → `dist-basic/` | yes | no  | Upload for Basic Launch                    |
| Full  | `npm run build:full` → `dist-full/`   | yes | yes | Upload only after a Full Launch invitation |

## The four metrics

These four numbers decide if your game gets Full Launch. Benchmarks are quoted from the docs (source: [docs home](https://docs.crazygames.com/) and [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13).

| Metric            | What it measures                                            | Benchmark in the docs                                                                                                        |
| ----------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Thumbnail CTR     | Share of players who see the cover and click it             | "among the top 20% of games in Basic Launch in their category". Measured for Basic Launches started on or after 23 Nov 2026. |
| Conversion        | Share of page visits that lead to at least 1 minute of play | top titles "80%+", "load in under 10 seconds", "build size below 20 MB"                                                      |
| Average play time | Minutes per play                                            | successful games "often see 10+ minutes"                                                                                     |
| Day-1 retention   | Share of players who come back the next day                 | strong games "10-15%"                                                                                                        |

**Read them as a funnel.** Players see the cover first (CTR). Then the game must hold them for one minute (conversion), then for a session (play time), then bring them back tomorrow (retention). A weak early step starves the later ones.

### Every decision serves a metric

Judge every design and technical choice against the four metrics. When in doubt, choose: **faster load, faster first fun, clearer goals, more reasons to come back tomorrow.**

| Metric          | What serves it, in any genre                                                                          | Examples                                                                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| CTR             | A simple cover with one focal point. The genre is clear at a glance. Title only, no other text.       | The main character or object in action, one bright highlight, the bold title                                                                         |
| Conversion      | A small build. No menus before play: the start screen is the game, with one button to play.           | One tap on PLAY. Reference: a Phaser 3 game built with this kit (December 2026) had a 1.29 MB build and its first frame in 0.73 s.                   |
| Play time       | Short rounds, visible progress after every round or two, short goals, something new every few minutes | A new level, unlock, upgrade or best score after each round; 1–3 goals always visible                                                                |
| Day-1 retention | Something waiting tomorrow                                                                            | A daily challenge or bonus with a countdown, a login streak, unfinished goals, levels or collections; offline earnings in idle and incremental games |

Suggested pacing targets for each type of game are in [03-phases.md](03-phases.md#pacing-targets-defaults-to-tune-per-game).

## Reading map

| File                                                             | What it covers                                                                                                                   |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| [01-requirements.md](01-requirements.md)                         | Every hard CrazyGames rule in tables, with source, date and kit support                                                          |
| [02-engine-choice.md](02-engine-choice.md)                       | Why Phaser 3 is the default, how to port the kit to another JS engine, and what to do with Unity, Godot, Construct or GameMaker  |
| [03-phases.md](03-phases.md)                                     | The 8-phase process from a new repository to submission, with checkpoints, pacing targets and common pitfalls                    |
| [04-sdk-integration.md](04-sdk-integration.md)                   | `PlatformService`, the CrazyGames SDK v3, gameplay events, Data module saves, mute and the build targets                         |
| [05-ads.md](05-ads.md)                                           | Midgame and rewarded ad rules, pacing, `AdService` and how to test ads                                                           |
| [06-layout-and-accessibility.md](06-layout-and-accessibility.md) | Responsive layout, iframe sizes, orientations, text sizes, tap targets and input                                                 |
| [07-performance.md](07-performance.md)                           | Size budget, startup timing, frame rate, memory and lazy loading                                                                 |
| [08-qa.md](08-qa.md)                                             | The test matrix, the Playwright scripts and the manual device checks                                                             |
| [09-store-assets.md](09-store-assets.md)                         | Covers, the label zone, preview videos, description and tags                                                                     |
| [10-submission.md](10-submission.md)                             | Developer Portal steps, the upload form, the preview tool, Basic and Full Launch                                                 |
| [11-post-launch.md](11-post-launch.md)                           | Reading the metrics, what to fix first and the levers in the code                                                                |
| [12-game-setup.md](12-game-setup.md)                             | The tested recipe for a new game's own files after `init-game`: `index.html`, `src/main.ts` (calls `bootGame()`) and `src/game/` |
| [lessons-learned.md](lessons-learned.md)                         | Pitfalls met while building and shipping games with this kit, and the fix for each                                               |
| [deprecated.md](deprecated.md)                                   | Rules that were true once and are now outdated, with dates and sources                                                           |
| [CHANGELOG.md](CHANGELOG.md)                                     | Changes to the playbook, the kit code and the skill                                                                              |
| [sources.json](sources.json)                                     | Every docs.crazygames.com page the playbook cites, with its verified date and content hash                                       |

## Keeping this playbook current

CrazyGames changes its docs. This playbook stays useful only if it follows them.

- **Every rule cites its source and a verified date**, for example "(source: https://docs.crazygames.com/requirements/ads/, verified 2026-12-13)".
- **`sources.json`** lists every docs page the playbook cites. Each entry has the page URL, the chapters that use it (`usedIn`), the date it was last verified and a hash of its content. `maxAgeDays` (90) is how old a verification may get.
- **`npm run docs:check`** (`tools/check-sources.mjs`, kit repository only) re-checks every page in `sources.json`. It reports pages whose content changed since the stored hash, and pages not verified within `maxAgeDays`.
- **`.github/workflows/check-crazygames-docs.yml`** runs the same check every month in the kit repository. When something changed or is stale, it opens a GitHub issue.

A changed page does not always mean a changed rule. Read the page before you change anything.

### When a page changed or is stale

1. Re-read the changed pages on docs.crazygames.com. Use `usedIn` in `sources.json` to find the chapters that depend on them.
2. Fix the playbook, the kit code and the skill (`skill/crazygames-game/`) to match the docs.
3. Move each outdated rule to `deprecated.md`, with the old text, the date and the source. Do not just delete it.
4. Add an entry to `CHANGELOG.md`: what changed, which pages, which files.
5. Run `npm run docs:check:update`. It stores the new hashes and verified dates.
6. Run `npm run skill:install`, so Claude uses the updated skill.

Make these fixes in the kit repository, not in a game repository. Then every future game starts from the current rules. In a game repository, `docs/playbook/` is a read-only snapshot (see its `SNAPSHOT.md`): do not edit it. For a game already in progress, copy the changed rule into that game's own docs by hand.
