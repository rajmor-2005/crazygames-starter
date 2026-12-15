# AGENTS.md: instructions for AI coding agents

This file tells any AI agent (Claude, Codex, Cursor, Copilot, Gemini and others) everything it needs to make, ship and maintain a **CrazyGames HTML5 game** with this repository. **The user should not have to explain any of this again.** Read this file first, then the playbook chapter for the task at hand. Do not re-research what is written here: it was verified against the CrazyGames docs (dates below), and `npm run docs:check` reports when the docs change.

## 1. What this repository is

- **The CrazyGames Game Kit** (when `package.json` has `"name": "crazygames-starter"`) is the user's knowledge and tooling repository for making **every** CrazyGames game, in any genre. **It contains no game, and none must be added to it.** It contains:
  - the playbook;
  - these agent instructions;
  - reusable CrazyGames code: an SDK wrapper, saves, ad pacing, responsive layout and `bootGame()`;
  - QA and store tools;
  - a template repository setup for new games.

  Keep the kit **general**: no wording, numbers or assumptions that belong to one game or genre.

- **A game made from the kit** (any other `name`) was created with `npm run init-game`. There, `docs/playbook/` is a read-only snapshot. The live playbook is in the kit repository (https://github.com/rajmor-2005/crazygames-starter) and, for Claude Code, in the installed skill `/crazygames-game`.

## 2. Where the knowledge is (read in this order)

| Need                                                                        | Read                                            |
| --------------------------------------------------------------------------- | ----------------------------------------------- |
| The big picture, the 4 metrics, how to use the kit                          | `docs/playbook/00-overview.md`                  |
| **Every hard CrazyGames rule**, each with its source link and verified date | `docs/playbook/01-requirements.md`              |
| The step-by-step process, from idea to submission, with checkpoints         | `docs/playbook/03-phases.md`                    |
| SDK calls and when to make them                                             | `docs/playbook/04-sdk-integration.md`           |
| Ads: placements, pacing, rewarded rules                                     | `docs/playbook/05-ads.md`                       |
| Layout, phones, iframes, accessibility                                      | `docs/playbook/06-layout-and-accessibility.md`  |
| Size, load time and FPS budgets                                             | `docs/playbook/07-performance.md`               |
| Testing, with the QA scripts                                                | `docs/playbook/08-qa.md`, `tools/qa/README.md`  |
| Covers, label zone, preview videos, listing text                            | `docs/playbook/09-store-assets.md`              |
| The Developer Portal form, **field by field, with the real answers**        | `docs/playbook/10-submission.md`                |
| After launch: reading metrics, what to fix                                  | `docs/playbook/11-post-launch.md`               |
| Known pitfalls and their fixes (check before each phase)                    | `docs/playbook/lessons-learned.md`              |
| Another engine (Phaser 4, Pixi, Three, Unity, Godot…)                       | `docs/playbook/02-engine-choice.md`             |
| **The code a new game starts with** (page, start-up, screens), tested       | `docs/playbook/12-game-setup.md`                |
| Templates for a game's own documents                                        | `docs/game/` (copied to `docs/` by `init-game`) |

## 3. Start a new game (the exact steps)

1. The user clicks **Use this template** on https://github.com/rajmor-2005/crazygames-starter. That creates one new repository per game. Clone it.
2. Run:
   - `npm ci`
   - `npm run init-game -- "Game Title"`, adding `--id game-id` if needed, or `--dry-run` to preview.

   This sets the title and id, copies the doc templates into `docs/`, writes the game's README, CHANGELOG, `AGENTS.md` and `CLAUDE.md`, and removes the kit-only parts. It refuses to run inside the kit itself.

3. Create the game's files from `docs/playbook/12-game-setup.md`. It gives the tested `index.html`, the `src/main.ts` that calls `bootGame()`, and `src/game/`:
   - the session;
   - the save schema;
   - the ad rules;
   - the scenes `Boot` → `Home` → `Play` → `Results`;
   - a cover scene.
4. Run `npm run check`, then `npm run dev`, then `node tools/qa/smoke.mjs`, and commit.
5. Phase 1 (`03-phases.md`):
   - re-read the requirements;
   - fill in `docs/design.md`;
   - pick `BACKGROUND_COLOR` in `src/config.ts` and a favicon in `index.html`.

   Then build the game phase by phase:
   - **Home:** keep PLAY one tap away.
   - **Play:** put the rules in `step(dt)`, or in an engine-free sim class.
   - **Results.**

## 4. Hard rules (never break these)

- **Never add** third-party ads, tracking, analytics, external links, cross-promotion or an external login. The CrazyGames SDK is the only allowed SDK, and only in the CrazyGames builds.
- **Original content only.** No other game's name, characters, art, music, levels or look. Assets are generated in code or are CC0, recorded in `CREDITS.md`. Content must suit PEGI 12 / 13+.
- **Saves are sacred.**
  - Change the save shape only with a new migration, a bumped `SAVE_VERSION` and a test (`src/game/save/`).
  - Never change `GAME_ID` after launch.
- **Layers.**
  - `src/core/` and the game rules (`src/game/data`, `save`, `sim`, `session.ts`) never import Phaser or `src/engine` (ESLint enforces this).
  - Every gameplay and balance number lives in `src/game/data/`, never in a scene.
- **Platform events.**
  - `gameplayStart()` when play starts or resumes.
  - `gameplayStop()` at every break (results, menus, "continue?" offers).
  - Never call either on focus or visibility changes.
- **Ads.**
  - Only at natural breaks, never during play, and not before a reasonable amount of play. At most one midgame ad every 3 minutes (rewarded ads count towards it).
  - One ad moment per break.
  - Pause, block input and mute when `adStarted` fires.
  - Rewards only on `adFinished`, never on `adError`.
  - The rewarded button and its skip button must look the same (same size, font and colour), and the rewarded button shows a video icon.
  - With an ad blocker: show a short notice, never a popup.
- **Building.** Relative paths only (Vite `base: './'`). There is no custom fullscreen button; CrazyGames provides one. Text is in English and kept in `src/game/data/strings.ts`.
- **When the docs disagree.** If the live CrazyGames docs disagree with this repository, **the docs win**. Say so, cite the page, and update the kit (section 8).

## 5. Code map

| Path                                              | What it is                                                                                                                                                                                                                    |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config.ts`                                   | `GAME_TITLE`, `GAME_ID`, colours, viewport options (placeholders in the kit)                                                                                                                                                  |
| `src/core/platform/`                              | `PlatformService` and its implementations: `LocalPlatform` (demo build) and `CrazyGamesPlatform` (the SDK v3 wrapper; it falls back to local play when the script is blocked, `init` fails or the SDK is `disabled` off-site) |
| `src/core/save/`                                  | `KeyValueSaveService` (backup slot, corrupt copy), `runMigrations`, `localStorage` or memory                                                                                                                                  |
| `src/core/ads/`                                   | `AdService` (the only door to ads) and `adPolicy.ts` (pure pacing rules)                                                                                                                                                      |
| `src/core/*.ts`                                   | Viewport (design units), `FixedStepRunner`, seeded RNG, timing marks (`game:*`), skippable clock, `coverLayout.ts` (label zones, cover sizes, title area)                                                                     |
| `src/engine/bootGame.ts`                          | **The whole start-up wiring in one call:** SDK first, the canvas at device resolution, audio unlock and mute, ad pause and mute, save on hide, `window.__dev` hooks, the debug menu, `?cover=1`                               |
| `src/engine/`                                     | Also `ResponsiveScaler`, `ResponsiveScene`, `Button`, `IconButton`, text, toast, procedural audio, `CoverSceneBase`, `debug/` (debug menu, URL flags `?timescale=`, `?cover=1`, `&zones=1`, `?demo=1`)                        |
| `tests/`                                          | Vitest unit tests: platform with a fake SDK, ads, saves, viewport, fixed step, cover layout                                                                                                                                   |
| `tools/`                                          | `init-game.mjs`, `package.ts` (validated zips), `check-size.ts`, `check-sources.mjs`, `install-skill.mjs`, `qa/` (Playwright, Edge/Chrome), `store/` (covers, screenshots, videos). `qa/` and `store/` run against a game.    |
| A game's `index.html`, `src/main.ts`, `src/game/` | Not in the kit: created per game from `docs/playbook/12-game-setup.md`                                                                                                                                                        |

## 6. Commands

In the kit itself, only `check`, `docs:check`, `skill:install` and `init-game` apply. Everything else runs in a game made from the kit.

| Command                                                            | Use                                                                                                     |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `npm run dev` / `dev:basic` / `dev:full`                           | Demo build with no SDK / SDK without ads / SDK with ads (SDK localhost test mode)                       |
| `npm run check`                                                    | Typecheck, lint, formatting and unit tests. **Must pass before every commit.**                          |
| `node tools/qa/smoke.mjs [devUrl]`                                 | Home → play → results on desktop and phone. Run it after gameplay changes.                              |
| `npm run build` / `build:basic` / `build:full`                     | `dist/` (public demo), `dist-basic/` (Basic Launch), `dist-full/` (Full Launch)                         |
| `npm run size`                                                     | Size of every build against the 5 MB budget                                                             |
| `npm run package`                                                  | Check, build both CrazyGames versions, validate them and write `release/<id>-basic.zip` and `-full.zip` |
| `node tools/qa/{startup,browsers,matrix,ads-real,ads-fake}.mjs`    | See `tools/qa/README.md` for which server each needs                                                    |
| `node tools/store/assets.mjs` / `videos.mjs` / `contact-sheet.mjs` | Covers, screenshots, preview videos and video check (see `09-store-assets.md`)                          |
| `npm run docs:check` / `docs:check:update`                         | Kit only: have the CrazyGames docs behind the playbook changed?                                         |
| `npm run skill:install`                                            | Kit only: install or update the Claude Code skill                                                       |

## 7. Quick reference (verified 2026-12-13; details and sources in `01-requirements.md`)

| Topic                | What to know                                                                                                                                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The four metrics     | Thumbnail CTR (top 20% in its category), conversion (top titles 80%+ of visits reach 1 min of play; load in under 10 s; build under 20 MB), average play time (successful games 10+ min), day-1 retention (strong games 10–15%)                                                                                                      |
| Size                 | Our budget is < 5 MB. CrazyGames allows ≤ 250 MB in total (≤ 50 MB without the SDK) and ≤ 1500 files. The initial download must be ≤ 50 MB, and ≤ 20 MB for the mobile homepage.                                                                                                                                                     |
| Browsers and devices | Must work on Chrome and Edge, and run smoothly on a 4 GB Chromium OS device. Mouse, keyboard and touch. Don't detect mobile through touch APIs. Physics must be identical at 60, 144 and 165 Hz.                                                                                                                                     |
| iframe sizes         | Readable at DPR 1 at 907×510, 1216×684, 1077×606, 821×462, 1366×768, 1920×1080, 1536×864, 1280×720, 800×450 and 1080×607                                                                                                                                                                                                             |
| SDK v3               | The script tag goes in `<head>` (the CrazyGames builds add it). `await SDK.init()` before any other call. Environments: `local`, `crazygames`, `disabled` (off-site: every call throws). Data module saves are `localStorage`-like. Use `muteAudio` from settings. Use `happytime()` sparingly.                                      |
| Covers               | 1920×1080, 800×1200 and 800×800. One focal point, the title as the only text, no borders, not a plain screenshot. Keep the title out of the top-left **label zone** (landscape 41%×21%, square 36%×31%, portrait 42%×11%).                                                                                                           |
| Preview videos       | MP4/MOV, 15–20 s, landscape 1920×1080 and portrait 1080×1620, no audio needed, the cover as the first frame, no cursor, no fast-forward                                                                                                                                                                                              |
| Portal form          | Engine: **HTML5**. Upload the **contents** of `dist-basic/`. Save progress: **"Yes, using the Data Module"**. Tick mobile support and SDK mute support. One category, at most 5 tags. Disclose the AI tool actually used. In the preview tool, press **Relaunch, then really start playing**, so that "First gameplay start" passes. |
| Launch model         | Basic Launch (no ad revenue), then metrics, then Full Launch by invitation: upload `dist-full/` and go through QA again                                                                                                                                                                                                              |

## 8. Keeping the kit current (kit repository only)

When CrazyGames changes its docs (the monthly GitHub issue from `check-crazygames-docs.yml`, `npm run docs:check`, or news from the user):

1. Re-read the changed pages. `usedIn` in `docs/playbook/sources.json` lists the chapters that depend on each page.
2. Update the playbook, the code and its tests, the templates, the skill (`skill/crazygames-game/SKILL.md`) and **this file**. Cite the page with today's date.
3. Move every outdated rule to `docs/playbook/deprecated.md` (old text, date, source, what replaced it). Don't just delete it.
4. Bump `version` in `package.json` and add an entry to `docs/playbook/CHANGELOG.md`.
5. Run `npm run check`, then `npm run docs:check:update`, then `npm run skill:install`, and commit.

After each game, add what was learned to `docs/playbook/lessons-learned.md`, in general words (Symptom | Cause | Fix | In the kit).

## 9. Working with the user

- The user's English is a second language. Write plain, short sentences.
- **Do what was asked.** If a request is unclear, or would mean building something big that wasn't asked for, ask first.
- Work phase by phase. At each checkpoint:
  - run the game and `npm run check`;
  - commit with a small, meaningful message;
  - say what to play or check;
  - **wait for the user's confirmation.**
- Stop only the processes you started (dev servers by task or process ID). On Windows, a stopped `npx vite` can leave node listening: find it by port and stop that PID.
- Never put the user's personal details into requests to outside services.
