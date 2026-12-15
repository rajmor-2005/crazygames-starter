# 03. The phases: from a new repository to submission

This page is the process for any CrazyGames game, in 8 phases, from a fresh copy of the kit to a Basic Launch submission. It was proven on a real game submitted on 2026-12-13. Its mistakes are listed below as common pitfalls. The skill `/crazygames-game` runs the same steps with Claude.

Each phase has:

- **Goal**: why the phase exists.
- **Deliverables**: what must exist at the end.
- **Checkpoint**: what to play or check before moving on.
- **In the kit**: the files and scripts that help.
- **Common pitfalls**: what went wrong before, so you can avoid it.

**Words.** A "run" is one round of play (a round, level or match in your game). The words come from the game recipe in [12-game-setup.md](12-game-setup.md) (the kit itself has no game): scenes `Home` → `Play` → `Results`, and "the break" (Play → Results). Your game adds its own.

## Overview

| Phase                            | Goal                                          | Checkpoint                                                                      |
| -------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------- |
| Before 1                         | Know the rules                                | A rules summary for this game; conflicts with your plan listed                  |
| 1. Setup and design              | A running project and a one-page design       | `init-game` and the 12-game-setup.md files done; the canvas rescales; tests run |
| 2. Core loop                     | The whole loop playable, ugly is fine         | 10 runs in a row, use the progression, reload: nothing lost                     |
| 3. Balance simulation            | Pacing proven by numbers                      | Timeline table meets the pacing targets (or the reason to skip is written)      |
| 4. Content and retention         | All content and the reasons to come back      | Full first session on a fresh save; time-based rewards testable                 |
| 5. Juice, art, audio, onboarding | It feels good and needs no text               | Played on desktop and a phone                                                   |
| 6. CrazyGames integration        | SDK, saves, mute and ads that pass review     | Basic and Full builds work in the SDK test mode                                 |
| 7. Performance and QA            | Measured, fixed and tested                    | All tests green, size under budget, QA report                                   |
| 8. Deployment and launch package | Demo, zips, store assets, listing, checklists | Demo link, zips, covers, videos, manual steps list                              |

## The end of every phase

1. Run the game and play it.
2. Run `npm run check` (typecheck, lint, format check, unit tests).
3. Fix anything broken.
4. Commit with a clear message. Keep commits small.
5. Write a short summary: what is done, and what to check by playing.
6. **Stop.** Wait for the owner's OK before the next phase.

## Pacing targets (defaults to tune per game)

The four CrazyGames metrics are the same for every game (see [00-overview.md](00-overview.md#the-four-metrics)). The targets below are the kit's **suggested targets**, not CrazyGames rules. Copy them into your design doc and tune them.

**For every game:**

| Target             | Suggested target                                                                                      | Metric it serves      |
| ------------------ | ----------------------------------------------------------------------------------------------------- | --------------------- |
| First play         | Within **10 s** of page load, **no menus** in between. The start screen is the game, with one button. | Conversion            |
| First reward       | A first reward or visible progress within the **first minute or two**                                 | Conversion, play time |
| Something new      | A new level, unlock, mechanic or area every few minutes early on, slowing later                       | Play time             |
| First session      | **10+ minutes** of reasons to keep playing                                                            | Play time             |
| A reason to return | Something waiting **tomorrow**                                                                        | Day-1 retention       |
| Long goal          | A goal hours away: an ending, a full set, a mastery target                                            | Play time, retention  |

The 10+ minutes target matches the docs: successful games "often see 10+ minutes" of average play time (source: https://docs.crazygames.com/resources/basic-launch-metrics/, verified 2026-12-13).

**Suggested targets by game type:**

| Game type             | Run length                   | First reward or progress                                             | Something new                                                | Long goal                                   | Reason to return tomorrow                                    |
| --------------------- | ---------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------ |
| Arcade / score-attack | 30 s – 3 min                 | A score and a best score after run 1; a first unlock within 2–3 runs | A new unlock, mode or difficulty step every 3–5 min          | Unlock everything; missions; beat your best | Daily challenge, streak, unfinished missions                 |
| Incremental / upgrade | 20–60 s                      | First upgrade affordable after **run 1 or 2**                        | A new area or tier every **3–6 min** early on, slowing later | A real ending **2–4 h** away                | Offline earnings, daily bonus, streak, unfinished collection |
| Idle                  | No runs: short check-ins     | First purchase within 30 s                                           | A new generator or tier every 2–5 min early on               | A reset (prestige) loop, many hours long    | Offline earnings (capped), daily bonus                       |
| Puzzle / level-based  | 30 s – 3 min per early level | First level cleared within 1 min                                     | A new mechanic every 5–10 levels                             | 50+ levels, all stars                       | Daily puzzle, unfinished stars, the next world               |
| Action / skill        | 1–5 min                      | A checkpoint, level-up or new weapon within 1–2 min                  | A new enemy, weapon or area every 3–5 min                    | A boss or ending, mastery                   | Daily challenge, streak, an unlock one step away             |

Reference for the incremental row: a game built with this kit (December 2026), simulated for a reasonable player. First upgrade after run 1 (0.5 min). New areas at 4.6 min, then +3.7, +7, +15, +32 and +81 min. Median run 52 s (23 s in the first 15 min). Ending at 2 h 22 min.

## Before Phase 1: know the rules

**Goal.** Know the platform rules before you design anything.

**Deliverables.**

- Read [01-requirements.md](01-requirements.md). Make sure it is current: in the kit repository, `npm run docs:check` shows if any source page changed since it was verified.
- Write a short rules summary for this game in `docs/`: the rules that affect its design, and every place where your plan conflicts with the docs. The docs win. Tell the owner what you changed and why.
- If you might use another engine, read [02-engine-choice.md](02-engine-choice.md) now.

**Checkpoint.** The owner has seen the conflicts list and agrees with the changes.

**In the kit.** `docs/playbook/01-requirements.md`, `docs/playbook/sources.json`, `npm run docs:check` (kit repository).

**Common pitfalls.**

- First plans often break the rules in the same 8 places: a rewarded "keep playing" button during play, `happytime` on every good moment, the SDK build as the public demo, a localStorage fallback for saves, an in-game-only mute, midgame ads on any break, one preview video instead of two, and the wrong size limits. See [01-requirements.md, section 18](01-requirements.md#18-common-assumptions-the-docs-correct). Reading the docs first catches most of them before any code exists.

## Phase 1: setup and design

**Goal.** A running, tested project with your title, and a one-page design that serves the four metrics.

**Deliverables.**

- A new game repository made from the kit (details in [00-overview.md](00-overview.md#start-a-new-game-from-the-kit)):
  1. On GitHub, **Use this template**.
  2. Clone the new repository.
  3. `npm ci`.
  4. `npm run init-game -- "Title"` (sets `GAME_TITLE`, `GAME_ID`, the package name; copies the doc templates into `docs/`; removes the kit-only parts).
  5. Create the game files from [12-game-setup.md](12-game-setup.md): `index.html`, `src/main.ts` (it calls `bootGame()`) and `src/game/`. This is the first coding step.
  6. `npm run check`, then `npm run dev`: the Home screen shows your title, and PLAY → Finish → Continue works.
  7. Build your game in `src/game/` step by step in the next phases. Keep the game running after each step.
- The colours (`BACKGROUND_COLOR` in `src/config.ts`) and the favicon (`index.html`).
- The engine decision ([02-engine-choice.md](02-engine-choice.md)).
- A one-page design doc, `docs/design.md`:
  - the one-line pitch and the core loop (one run, start to finish);
  - progression: what grows between runs (upgrades, unlocks, levels, skill, a best score), or "none";
  - a table: how each of the four metrics is served;
  - the pacing targets for this game, from the table above.
- Data files with all content and first-guess numbers. **All balance numbers live in data files, never in scenes.**
- All player text in one strings file, ready for translation.

**Checkpoint.** `npm run dev` shows the game with your title, and the canvas rescales correctly: resize the window, try portrait and landscape. `npm run check` passes.

**In the kit.**

- `tools/init-game.mjs` (`npm run init-game`). It removes itself from the game repository after it runs.
- [12-game-setup.md](12-game-setup.md): the game's first files, tested and ready to copy.
- `src/config.ts`: title, id, colours, `VIEWPORT_OPTIONS`.
- `docs/design.md` and the other documents that `init-game` copies from `docs/game/`.
- The recipe's `src/game/data/`: where numbers and text go. `strings.ts` holds all player text and `ads.ts` the ad pacing. Add your own data files next to them (for example `balance.ts`).
- `npm run check`, ESLint, Prettier, Vitest, `.github/dependabot.yml` (weekly npm and Actions updates).

**Common pitfalls.**

- **Title and id are different things.** `GAME_TITLE` can change. `GAME_ID` is in the save keys and must never change after launch. Search CrazyGames for the title before submitting: names "easily confused" with another game are rejected (source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13).
- **Write down the engine version.** Phaser 4 came out while the kit was being built. Switching engines mid-project costs time; decide in Phase 1.

## Phase 2: playable core loop (ugly is fine)

**Goal.** The whole loop works end to end with placeholder art: start → play → results → progress → play again.

**Deliverables.**

- Start from the game files you created in Phase 1 from [12-game-setup.md](12-game-setup.md). Turn the empty `Play` scene into your core loop; keep the scene names and the PLAY, Finish and Continue buttons, or update `tools/qa/` and `tools/store/videos.mjs` to match.
- The core loop with its fail or end conditions, and its rewards.
- Every progression system working (upgrades, unlocks or levels), if the game has one.
- Automatic save after every run and every purchase or unlock, in a versioned format.
- Game rules in engine-free code, so tests and the Phase 3 simulator can run them without the engine.
- Physics and movement on a fixed time step (CrazyGames rule G2: consistent at 144 Hz and 165 Hz; source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13).

**Checkpoint.** Play 10 runs in a row, use the progression, reload the page. No progress is lost.

**In the kit.**

- `src/core/fixedStep.ts` (`FixedStepRunner`) and `src/core/random.ts` (seeded RNG, so runs can be replayed).
- `src/core/save/`: `SaveService` (`KeyValueSaveService` with a codec, a backup slot and a corrupt copy), `LocalSave` (localStorage, or memory if storage is blocked), `migrations.ts` (`runMigrations`).
- The recipe's `src/game/save/schema.ts` and `src/game/session.ts` ([12-game-setup.md](12-game-setup.md)): the save schema (version 1: `runs` and `settings`) and the session (rules applied, then saved). Add your game's fields and rules here. `bootGame()` also saves the session when the page is hidden or closed.
- The recipe's scenes: Boot → Home → Play → Results. Its `PlayScene` already runs a fixed-step loop: put your rules in its `step(dt)` method, or in an engine-free class that `step(dt)` calls.

**Common pitfalls.**

- **Make the run a deterministic fixed-step simulation from the start.** Then it plays the same at 60, 144 and 165 Hz, and Phase 3 can reuse the exact same code.
- **First-guess numbers are far off, and that is normal.** In one game, the first simulation showed the second area at 2.5 min and the ending at 50 min instead of 2–4 h, and 92% of early runs ended for the same reason (a full inventory). Do not polish numbers in Phase 2.

## Phase 3: simulate the balance

**Goal.** If your game has an economy or progression curve (currency, upgrades, unlocks, rising difficulty, levels), prove the pacing with numbers before you build more content on top of it.

If it has none (for example a pure score-attack game with fixed rules), use this phase to check the difficulty curve instead: how long a new player's first runs last, and how fast a good player's runs get. Or skip the phase and write the reason in the design doc.

**Deliverables.**

- A balance simulator, for example `tools/balance-sim.ts`, with an npm script.
- A balance report in `docs/`: method, tuning log and the generated timeline table.
- Data files tuned until the pacing targets pass.

**The method:**

1. **Play the real code, not a spreadsheet.** The simulator calls the same rules, run simulation, prices and rewards that ship in the build. Balancing the simulator balances the game.
2. **A bot with human limits.** Limited view, a reaction delay (0.18–0.4 s), aim error, a chance to miss an item, a chance to fail a dodge. It goes for the most valuable target it can reach. Later it ignores low-value targets, like a player who has learned. For puzzle games, where a bot cannot play like a person, model the player instead: a solve time and a fail chance per level, taken from playtests.
3. **A player model.** What a reasonable player does between runs: for example, buy the cheapest useful upgrade, take the next level, retry a failed one. "Useful" depends on recent runs. Time between runs counts too: end pause, results screen, menus and each purchase.
4. **A real calendar.** 20-minute sessions with 8-hour breaks, so daily rewards, streaks and offline earnings happen the way they do for real players.
5. **Several profiles and many seeds.** Casual, reasonable (the targets apply to this one) and skilled. Use about 32 seeded runs per profile and report the median with the 10th–90th percentile.
6. **Useful output.** Time to the first reward and to each milestone, a timeline (currency per minute, runs, best progress), run length, why runs ended, and where the rewards came from.
7. **Keep it running.** A `--write` option updates the generated tables in the report. A short version runs in `npm test` as a guard on first-session pacing.
8. **Model every reward source later.** Re-run it in Phase 4 (retention rewards) and Phase 6 (rewarded ads).

**Checkpoint.** The timeline table for the reasonable player meets every pacing target. Show it to the owner.

**In the kit.**

- `src/core/random.ts` (seeded RNG) and `src/core/clock.ts` (a clock the simulator and debug menu can skip).
- The kit has no game, so it has no rules to simulate and no `balance` script. Put your run rules in engine-free code (for example `src/game/sim/`), so the simulator can call them, and add a `balance` script for your game.

**Common pitfalls.**

- **Numbers alone may not hit the targets.** You may need to change the model. One game needed five changes:
  - offline income that grows with the player's best progress (a flat rate fell to about 0% of income by mid-game);
  - prices that grow gently for the first 8 levels, then steeply (one growth rate could not make the start quick and the end long);
  - item value = a base value per area × a multiplier per rarity;
  - a deliberate choice of which limit ends most runs;
  - later areas shorter and faster, so a run stays inside its target length.
- **Keep a tuning log.** It can take a dozen passes (13 in one game). A table of "change → result" makes each step easy to review.
- **Test sensitivity.** Turn off one reward source and re-run. Pacing should not depend on players coming back: in one game, without offline earnings, the ending came at 2 h 51 min, still inside the target.
- **A bot is not a person.** The real check is CrazyGames' play time and retention during Basic Launch.

## Phase 4: content, progression and retention

**Goal.** All the content, plus the reasons to come back tomorrow.

**Deliverables.**

- All levels, worlds or areas, each with something new (a look, a hazard, a mechanic, items), and a short banner the first time.
- Collections or achievements with a reward for completing a set, if they fit your game.
- A goals panel with 1–3 active short goals and rewards.
- The return hooks that fit your genre (see the pacing table): for example a daily bonus or daily challenge with a visible countdown, a login streak, offline earnings (idle and incremental games), and one "welcome back" panel.
- A **dev-only** debug menu to skip time and add currency.
- The save format bumped, with a migration.

**Checkpoint.** A fresh save shows the full first-session experience. Time-based rewards (daily, streak, offline) can be tested through the debug menu.

**In the kit.**

- `src/engine/debug/DebugMenu.ts` (skip time, relaxed ad pacing, and your game's own cheats through the `debugActions` option of `bootGame()`) and `src/engine/debug/devFlags.ts`: dev builds only.
- `src/core/clock.ts`: a skippable clock for testing offline time and day changes.
- The recipe's `src/game/save/migrations.ts`: `MIGRATIONS` is empty, with a comment that shows how to add the first one (v1 → v2). `runMigrations` in `src/core/save/migrations.ts`. `tests/save.test.ts` shows the pattern with inline migrations.
- `?timescale=3` for faster play while testing.

**Common pitfalls.**

- **New rewards change the pacing.** In one game, goals alone made up about 15% of all coins and moved the ending from 2 h 22 to 2 h 08. Re-running the simulator found it. The fix: goal rewards cut to about half a good run, and late prices made slightly steeper.
- **No popups for a new player.** The first run is one tap away. Returning players see one panel with everything they earned, and rewards are credited before the panel opens, so they cannot be lost.
- **The debug menu is never in production builds.**

## Phase 5: juice, art, audio and onboarding

**Goal.** The game feels good, is readable on a phone, and needs no text to learn.

**Deliverables.**

- An art pass: backgrounds, a main character or object with personality, and important items readable by shape as well as colour.
- Feel: particles, screen shake, tweens, squash and stretch, rising pitch on combos, a satisfying results screen. Every action answers within 100 ms.
- Sound effects and a music loop that builds with progress, plus mute toggles.
- Wordless onboarding: a hand or arrow shows the control on the first run and disappears once the player uses it. The first available upgrade or next step pulses.
- Accessibility basics: readable text on phones, enough contrast, tap targets of at least 44 CSS px.

**Checkpoint.** Play on desktop and on a phone. Write down what changed.

**In the kit.**

- `src/engine/ui/`: `Button`, `IconButton`, `text`, `theme`, `toast`, `icons`.
- `src/engine/audio/`: `AudioService`, `Music`, `sfx`, `synth`. Web Audio only, no files.
- `src/core/viewport.ts` and `VIEWPORT_OPTIONS`: adaptive design units. Viewport tests in `tests/`.

**Common pitfalls.**

- **Phones need bigger UI.** The kit's fix is adaptive design units: the short side is 540 DU on roomy screens and 460 DU on phones (blended between 420 and 600 CSS px), and the long side is never under 820 DU. Near-square windows and tablets then stop squashing the layout.
- **Short screens squeeze panels.** Give cards, lists and tabs a compact layout that fits a 360 px phone.
- **Test accessibility twice.** Unit tests: text at least 16 CSS px on every CrazyGames iframe size, and at least 12 px with 44 px tap targets on 360 px phones. A browser audit that measures every text and tap target on every screen at 360×640 and 640×360 (reference: smallest text 12.5 CSS px).
- **A new save field needs a migration.** For example, a tutorial flag added later: the migration marks existing players as past the hint.
- **Audio rules.** Unlock audio on the first gesture (iOS), suspend it while the tab is hidden. Turn off Phaser's own audio if you do not use it.
- **Re-run the simulator after a polish phase.** Pacing and size should not change, and the run proves it.

## Phase 6: CrazyGames integration

**Goal.** The SDK, saves, mute and ads, done in a way that passes review. See [04-sdk-integration.md](04-sdk-integration.md) and [05-ads.md](05-ads.md).

**Deliverables.**

- `CrazyGamesPlatform` behind `PlatformService`: init, loading events, `gameplayStart` and `gameplayStop` around play, `happytime` used sparingly, progress reporting.
- Saves through the Data module on CrazyGames, with a one-time copy of an old local save.
- The platform mute, which the in-game toggles cannot override.
- Ads, active only in the Full build: optional rewarded offers next to an equal "continue" button, and midgame ads only at natural breaks. Pause and mute during ads. Handle errors and ad blockers.
- Three builds: demo (no SDK), basic (SDK, no ads), full (SDK and ads).
- The simulator re-run with ads.

**Checkpoint.** Both CrazyGames builds work locally. In the SDK test mode (`npm run dev:full` on localhost), the test ads appear at the right moments, and the game pauses, mutes and blocks input. The error paths pass against a fake SDK.

**In the kit.**

- `src/core/platform/`: `PlatformService`, `LocalPlatform`, `CrazyGamesPlatform`, `crazyGamesSdk.ts` (SDK v3 types), `build.ts`.
- `src/core/ads/`: `AdService` (the only door to ads) and `adPolicy.ts` (pure pacing rules).
- `bootGame()` (`src/engine/bootGame.ts`): blocks input during an ad request, and pauses and mutes the game while an ad plays.
- The recipe's `src/game/data/ads.ts`: the pacing numbers. They are starting points; tune them per game. The recipe has one ad moment, a midgame ad at the break:
  - `midgame`: not before 3 runs (`minTotalRuns`) and 3 min of session (`minSessionMs`), then at least 3 min apart (`minIntervalMs`).
- How to add a rewarded offer: a commented example in the same file, with suggested starting values:
  - `doubleReward` (results screen): after 2 runs, at least 3 min apart, only when the run earned at least 10 (`minValue`);
  - `extraLife` (a "continue?" offer during a run, `duringRun: true`): after 2 runs, at least 5 min apart.
- `vite.config.ts`: the build constants `__GAME_PLATFORM__` and `__GAME_ADS__`.
- `npm run dev:basic`, `dev:full`, `build:basic`, `build:full`, `preview:basic`, `preview:full`.
- Tests with a fake SDK in `tests/`. Browser tests: `tools/qa/ads-real.mjs` (real SDK, local mode) and `tools/qa/ads-fake.mjs` (error paths).

**Common pitfalls.**

- **A "keep playing" reward can break the economy.** A reward that pushes players past their normal progress can compress a 2–4 hour game into about 20 minutes. In one game, a player who accepted every video reached the ending in 22 min instead of 2 h 21. Make such rewards **restore, not advance**: a second chance after a bad run that only tops up what was missing (with that fix: 2 h 09). Simulate the economy with ads on.
- **One ad moment per break.** A during-run offer blocks that run's midgame ad. A break gets a midgame ad or a reward offer, never both.
- **The keyboard picks the no-video option.** Space and Enter choose "continue", never the video.
- **The real SDK cannot fail on demand.** Test the error paths (unfilled, ad blocker, Data module off, script blocked, `adsDisabled`) with a fake SDK served from the same URL.
- **Wrap every SDK call.** The game must run like the demo if the script is blocked, init fails or times out, or the environment is `disabled`. An ad request with no answer is abandoned after 12 s.

## Phase 7: performance and QA

**Goal.** Measure, fix what the numbers show, and test across browsers, devices and sizes. See [07-performance.md](07-performance.md) and [08-qa.md](08-qa.md).

**Deliverables.**

- Measurements: build size, time to first frame, time to first play, FPS with a 4× CPU slowdown, memory across 50+ runs.
- Fixes for what the measurements show: lazy texture generation, no leaks.
- A test matrix: Chrome, Edge, Firefox, Safari, Android Chrome, iOS Safari; landscape and portrait; tiny and huge iframes; tab switching; corrupted saves; first-time and returning players.
- A QA report with results and open items.

**Checkpoint.** All tests green, the build under the size budget, and the QA report written with its open manual checks.

**In the kit.**

- `npm run size` (`tools/check-size.ts`, 5 MB budget).
- Timing marks in `src/core/perf.ts`: `game:boot`, `game:textures-start`, `game:textures-ready`, `game:first-frame`, `game:first-play`.
- `tools/qa/`: `startup.mjs`, `browsers.mjs`, `matrix.mjs` (Playwright with Edge or Chrome).
- Dev hooks, set up by `bootGame()` in dev builds: `window.__dev = { game, session, clock, audio, ads, platform, scaler }`, and `?timescale=3`.

**Common pitfalls.**

- **Measure first.** A world-sized Phaser 3 `TileSprite` keeps a world-sized canvas: about 128 megapixels per run in one game. Replacing it took play button → first play frame from 750 ms to 77 ms.
- **Defer start-up work.** Creating the Web Audio context cost 186 ms on the first tap. Create it in idle time after the first frame, and only resume it on the first gesture. Build rarely used textures in the background in small slices (6 ms); in one game, boot texture time fell from 938 ms to 163 ms.
- **Tall portrait windows** (1080×1920, 390×844 phones) squeeze panels. Let cards pick one of a few layouts from the height they need.
- **Old Safari.** `MediaQueryList.addEventListener` does not exist before Safari 14 (iOS 13), and the game throws at boot. Fall back to `addListener`.
- **Some browsers cannot be automated.** Windows Smart App Control blocks Playwright's unsigned Firefox and WebKit builds. Do a static compatibility review, and put them on the manual list with real phones.
- **Do not pool before you measure.** Reference: 243 display objects per run, built in 24 ms, at 60 FPS with no growth over 60 runs. Do not add complexity the numbers do not ask for.
- **Repeat outliers.** One throttled FPS run showed 41 FPS because of other activity on the machine; two repeats gave 59.6 and 59.7.

## Phase 8: deployment and launch package

**Goal.** A public demo, upload zips, store assets, listing text, checklists and a README. See [09-store-assets.md](09-store-assets.md), [10-submission.md](10-submission.md) and [11-post-launch.md](11-post-launch.md).

**Deliverables.**

- A GitHub Actions workflow that builds and deploys the demo to GitHub Pages on every push to `main`.
- `npm run package`: `release/<GAME_ID>-basic.zip` and `release/<GAME_ID>-full.zip`, with `index.html` at the root and relative paths only.
- Covers in all three sizes, rendered from a cover scene with one focal point and the title.
- Two preview videos (landscape and portrait).
- Listing text: description, controls, category and tags.
- A submission checklist of the owner's manual steps, a post-launch plan, and the game's README (written by `init-game`, filled in now).

**Checkpoint.** The demo link works. The zips are in `release/`. Covers and videos are ready. The owner has the list of manual steps.

**In the kit.**

- `.github/workflows/deploy-pages.yml`: check, build, size check, deploy. It runs in a game repository, not in the kit.
- `tools/package.ts`: validated zips (index.html at the root, relative paths, no external scripts except the SDK, no source maps, no dev-server leftovers, at most 1500 files, 5 MB budget).
- `CoverSceneBase` (`src/engine/CoverSceneBase.ts`) and `src/core/coverLayout.ts`; your game's `CoverScene` (from [12-game-setup.md](12-game-setup.md)) with `?cover=1` and `&zones=1`; `tools/store/assets.mjs` for covers and screenshots.
- `?demo=1` (attract mode: the recipe's screens press their own buttons; make your game play itself too) and `tools/store/videos.mjs` for frame-stepped MP4 videos.

**Common pitfalls.**

- **Narrow phones break HUDs.** A two-digit counter can run into an icon. Check the HUD at 360 px with the largest numbers.
- **Text that shrinks to fit can break the 12 px floor.** A long line gets shrunk below the minimum. Rewrite it shorter, and add a unit test.
- **Covers have a label zone.** CrazyGames overlays labels in the top-left corner. Keep the title out of it (zones measured in [01-requirements.md, D4](01-requirements.md#16-seen-in-the-developer-portal-not-in-the-docs)).
- **"First gameplay start: No (automatic)" in the preview tool.** The automatic checker had not seen `gameplayStart`. Press Relaunch, then actually start playing, so `gameplayStart` fires within the first minute (Developer Portal, seen 2026-12-13).
- **"Invalid JSON" in the preview page.** Seen once, as a panel message in the preview tool. It needed no code change. Treat it as a preview-tool quirk and check again (Developer Portal, seen 2026-12-13).
- **Phone testing.** Router "client isolation" can block the phone from the PC's dev server. Test through the GitHub Pages demo instead, or use a phone hotspot.
- **Upload the contents.** Drag in the contents of `dist-basic/` (`index.html` and `assets/`), not the folder and not the full build.

## After submission

You wait for the QA email. Basic Launch earns no SDK revenue. Full Launch is by invitation when the metrics are good: then upload the full build (`dist-full/`) and pass another QA review. See [10-submission.md](10-submission.md) and [11-post-launch.md](11-post-launch.md).

## Rules for working with Claude

- **Work phase by phase.** Do not skip ahead.
- **Stop at every checkpoint.** Give the summary and wait for the owner's OK before the next phase.
- **Small, meaningful commits** with clear messages.
- **Check the docs instead of guessing.** If you are unsure about a CrazyGames rule, read the page and name the source. If the docs and the plan disagree, the docs win: say what you changed and why.
- **Keep facts current.** If a docs page changed, follow [Keeping this playbook current](00-overview.md#keeping-this-playbook-current).
- **Never add** third-party ads, tracking, analytics or external links.
- **Keep everything original and licensed.** Generate art and audio in code, or use CC0 assets and record the licence in `CREDITS.md`. No assets, names or characters from other games.
- **All numbers in data files.** Re-run the simulator after any change to rewards or prices.
