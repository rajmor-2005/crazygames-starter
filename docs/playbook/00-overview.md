# 00. Overview: the CrazyGames Game Kit

This kit helps you make an HTML5 game for CrazyGames, test it and ship it. It comes from **Relic Driller**, a "go deeper, collect, upgrade" game. Relic Driller went from an empty folder to a CrazyGames Basic Launch submission on 2026-12-13, in 8 phases. Everything that worked is in this kit. Everything that went wrong is written down, so you can avoid it.

The CrazyGames rules in this playbook were checked against docs.crazygames.com on 2026-12-12 and 2026-12-13. Each rule links its source page. The docs change, so read [Keeping this playbook current](#keeping-this-playbook-current) before you trust an old rule.

## What is in the kit

| Part              | Where                    | What it gives you                                                                                                                                                                                                                           |
| ----------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Playbook          | `docs/playbook/`         | This handbook. Engine-neutral rules, the phased process, checklists.                                                                                                                                                                        |
| Starter template  | the repository itself    | Vite, TypeScript (strict) and Phaser 3 with a tiny placeholder game, "Catch" (Boot → Home → Play → Results). It includes the platform SDK wrapper, saves, ad pacing, responsive layout, procedural audio, QA scripts and store-asset tools. |
| Claude Code skill | `skill/crazygames-game/` | `/crazygames-game` runs the same phased process with Claude for every new game.                                                                                                                                                             |
| Game templates    | `docs/game/`             | Fill-in documents for your new game.                                                                                                                                                                                                        |

The code has three layers:

| Folder        | Rule                                                                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`   | Engine-free TypeScript: platform, saves, ads, viewport, fixed step, seeded random, timing marks, clock. ESLint forbids importing Phaser here. Unit-tested. |
| `src/engine/` | Phaser 3 glue: scaler, scene base, UI widgets, audio. Replace this folder if you change engine.                                                            |
| `src/game/`   | Your game: data, save schema, session, simulation, scenes. Replace the placeholder with your game.                                                         |

## Start a new game from the kit

1. Open the kit repository on GitHub. Press **Use this template**, then **Create a new repository**. If the button is missing, mark the kit repository as a template once: **Settings → General → Template repository**.
2. Clone your new repository. Run `npm install`.
3. Run `npm run dev` and open `http://localhost:5173/`. You should see the placeholder game.
4. Open `src/config.ts` and change:
   - `GAME_TITLE`: the name players see (HTML title, cover, home screen). Search CrazyGames first and check that the name is not taken.
   - `GAME_ID`: a stable id for save keys (`<GAME_ID>:save`) and zip names (`release/<GAME_ID>-basic.zip`). Choose it once. **Never change it after launch**, or players lose their saves.
   - The colours, for example `BACKGROUND_COLOR`. Keep it in step with `index.html`.
   - `VIEWPORT_OPTIONS`, only if your game needs a different layout scale.
5. Optional: change `"name"` in `package.json`.
6. Run `npm run check`. It must pass before you change anything else.
7. Run `npm run skill:install`. Then start Claude Code in the new repository and run `/crazygames-game`.
8. Follow [03-phases.md](03-phases.md). In Phase 1, fill in the templates in `docs/game/`.

If you plan a public demo on GitHub Pages: in the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. The workflow `.github/workflows/deploy-pages.yml` then deploys the demo build on every push to `main`. On a free GitHub account, Pages only publishes public repositories.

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

What happens when a metric misses its benchmark is not covered in the Relic Driller notes. Check the current docs: https://docs.crazygames.com/resources/basic-launch-metrics/.

In the kit, the three builds follow this model:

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

| Metric          | What serves it                                                                                    | Relic Driller example                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| CTR             | A simple cover with one focal point. The genre is clear at a glance. Title only, no other text.   | The drill above a colourful cross-section of layers, one glowing relic, the bold title |
| Conversion      | A small build. No menus before play: the start screen is the game, with one button to play.       | 1.29 MB build, first frame in 0.73 s, one tap on DIG to start                          |
| Play time       | Short runs, an upgrade after every run or two, visible short goals, new content every few minutes | 20–60 s dives, 3 goals always visible, a new layer every 3–6 min early on              |
| Day-1 retention | Offline earnings, a daily bonus with a countdown, a login streak, an unfinished collection        | Auto-Miner payout, daily 2× Bonus Dive, streak rewards, the Relic Album                |

Default pacing targets are in [03-phases.md](03-phases.md#pacing-targets-defaults-to-tune-per-game).

## Reading map

| File                                       | What it covers                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| [01-requirements.md](01-requirements.md)   | Every hard CrazyGames rule in tables, with source, date and kit support                                                         |
| [02-engine-choice.md](02-engine-choice.md) | Why Phaser 3 is the default, how to port the kit to another JS engine, and what to do with Unity, Godot, Construct or GameMaker |
| [03-phases.md](03-phases.md)               | The 8-phase process from an empty folder to submission, with checkpoints and Relic Driller's pitfalls                           |
| 04-sdk-integration.md                      | `PlatformService`, the CrazyGames SDK v3, gameplay events, Data module saves, mute and the build targets                        |
| 05-ads.md                                  | Midgame and rewarded ad rules, pacing, `AdService` and how to test ads                                                          |
| 06-layout-and-accessibility.md             | Responsive layout, iframe sizes, orientations, text sizes, tap targets and input                                                |
| 07-performance.md                          | Size budget, startup timing, frame rate, memory and lazy loading                                                                |
| 08-qa.md                                   | The test matrix, the Playwright scripts and the manual device checks                                                            |
| 09-store-assets.md                         | Covers, the label zone, preview videos, description and tags                                                                    |
| 10-submission.md                           | Developer Portal steps, the upload form, the preview tool, Basic and Full Launch                                                |
| 11-post-launch.md                          | Reading the metrics, what to fix first and the levers in the code                                                               |
| lessons-learned.md                         | What went wrong in Relic Driller, and the fix for each                                                                          |
| deprecated.md                              | Rules that were true once and are now outdated, with dates and sources                                                          |
| CHANGELOG.md                               | Changes to the playbook, the kit code and the skill                                                                             |
| [sources.json](sources.json)               | Every docs.crazygames.com page the playbook cites, with its verified date and content hash                                      |

## Keeping this playbook current

CrazyGames changes its docs. This playbook stays useful only if it follows them.

- **Every rule cites its source and a verified date**, for example "(source: https://docs.crazygames.com/requirements/ads/, verified 2026-12-13)".
- **`sources.json`** lists every docs page the playbook cites. Each entry has the page URL, the chapters that use it (`usedIn`), the date it was last verified and a hash of its content. `maxAgeDays` (90) is how old a verification may get.
- **`npm run docs:check`** (`tools/check-sources.mjs`) re-checks every page in `sources.json`. It reports pages whose content changed since the stored hash, and pages not verified within `maxAgeDays`.
- **`.github/workflows/check-crazygames-docs.yml`** runs the same check every month. When something changed or is stale, it opens a GitHub issue.

A changed page does not always mean a changed rule. Read the page before you change anything.

### When a page changed or is stale

1. Re-read the changed pages on docs.crazygames.com. Use `usedIn` in `sources.json` to find the chapters that depend on them.
2. Fix the playbook, the kit code and the skill (`skill/crazygames-game/`) to match the docs.
3. Move each outdated rule to `deprecated.md`, with the old text, the date and the source. Do not just delete it.
4. Add an entry to `CHANGELOG.md`: what changed, which pages, which files.
5. Run `npm run docs:check:update`. It stores the new hashes and verified dates.
6. Run `npm run skill:install`, so Claude uses the updated skill.

Make these fixes in the kit repository, not in a game repository. Then every future game starts from the current rules. For a game already in progress, copy the changed rule into that game by hand.
