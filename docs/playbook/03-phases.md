# 03. The phases: from an empty folder to submission

Relic Driller went from an empty folder to a CrazyGames Basic Launch submission in 8 phases. This page is that process, made general so it fits any game. The skill `/crazygames-game` runs the same steps with Claude.

Each phase has:

- **Goal**: why the phase exists.
- **Deliverables**: what must exist at the end.
- **Checkpoint**: what to play or check before moving on.
- **In the kit**: the files and scripts that help.
- **Relic Driller lessons**: what went wrong there, mostly from its CHANGELOG, so you can avoid it.

## Overview

| Phase                            | Goal                                          | Checkpoint                                                             |
| -------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------- |
| Before 1                         | Know the rules                                | A rules summary for this game; conflicts with your plan listed         |
| 1. Setup and design              | A running empty project and a one-page design | Responsive blank canvas; tests run                                     |
| 2. Core loop                     | The whole loop playable, ugly is fine         | 10 runs in a row, upgrade, reload: nothing lost                        |
| 3. Economy simulation            | Pacing proven by numbers                      | Timeline table meets the pacing targets                                |
| 4. Content and retention         | All content and the reasons to come back      | Full first session on a fresh save; offline and daily rewards testable |
| 5. Juice, art, audio, onboarding | It feels good and needs no text               | Played on desktop and a phone                                          |
| 6. CrazyGames integration        | SDK, saves, mute and ads that pass review     | Basic and Full builds work in the SDK test mode                        |
| 7. Performance and QA            | Measured, fixed and tested                    | All tests green, size under budget, QA report                          |
| 8. Deployment and launch package | Demo, zips, store assets, listing, checklists | Demo link, zips, covers, videos, manual steps list                     |

## The end of every phase

1. Run the game and play it.
2. Run `npm run check` (typecheck, lint, format check, unit tests).
3. Fix anything broken.
4. Commit with a clear message. Keep commits small.
5. Write a short summary: what is done, and what to check by playing.
6. **Stop.** Wait for the owner's OK before the next phase.

## Pacing targets (defaults to tune per game)

Start from these defaults and change them in your design doc. They come from Relic Driller's brief, which was built around the four metrics.

| Target             | Default                                                                                               | Metric it serves      | Relic Driller (simulated or measured)                                 |
| ------------------ | ----------------------------------------------------------------------------------------------------- | --------------------- | --------------------------------------------------------------------- |
| First play         | Within **10 s** of page load, **no menus** in between. The start screen is the game, with one button. | Conversion            | One tap on DIG. First frame 0.73 s at 10 Mbps.                        |
| First upgrade      | Affordable after **run 1 or 2**                                                                       | Conversion, play time | After dive 1 (0.5 min)                                                |
| New content        | Every **3–6 min** early on, slowing later                                                             | Play time             | Layer 2 at 4.6 min, layer 3 at +3.7 min, then +7, +15, +32, +81 min   |
| First session      | **10+ minutes** of reasons to keep playing                                                            | Play time             | Layer 3 at 8.1 min, layer 4 at 15 min                                 |
| A reason to return | Something waiting **tomorrow**                                                                        | Day-1 retention       | Offline earnings, daily 2× Bonus Dive, login streak, unfinished album |
| Run length         | Short: 20–60 s                                                                                        | Play time             | Median 52 s (23 s in the first 15 min)                                |
| Long goal          | A real ending, hours away                                                                             | Play time, retention  | The Core at 2 h 22 min; the final relic at 3 h 18 min                 |

The 10+ minutes default matches the docs: successful games "often see 10+ minutes" of average play time (source: https://docs.crazygames.com/resources/basic-launch-metrics/, verified 2026-12-13).

## Before Phase 1: know the rules

**Goal.** Know the platform rules before you design anything.

**Deliverables.**

- Read [01-requirements.md](01-requirements.md). Run `npm run docs:check` to see if any source page changed since it was verified.
- Write a short rules summary for this game in `docs/game/`: the rules that affect its design, and every place where your plan conflicts with the docs. The docs win. Tell the owner what you changed and why.
- If you might use another engine, read [02-engine-choice.md](02-engine-choice.md) now.

**Checkpoint.** The owner has seen the conflicts list and agrees with the changes.

**In the kit.** `docs/playbook/01-requirements.md`, `docs/playbook/sources.json`, `npm run docs:check`.

**Relic Driller lessons.**

- Its original brief differed from the docs in 8 places: a rewarded refuel button during play, `happytime` on every rare find, the SDK build as the public demo, a localStorage fallback for saves, an in-game-only mute, midgame ads on any break between runs, one preview video instead of two, and different size limits. See [01-requirements.md, section 18](01-requirements.md#18-where-the-docs-overrode-relic-drillers-first-plan). Reading the docs first caught most of them before any code existed.

## Phase 1: setup and design

**Goal.** A running, tested, empty project and a one-page design that serves the four metrics.

**Deliverables.**

- A new repository from the kit template, with `GAME_TITLE`, `GAME_ID` and the colours set in `src/config.ts` (see [00-overview.md](00-overview.md#start-a-new-game-from-the-kit)).
- The engine decision ([02-engine-choice.md](02-engine-choice.md)).
- A one-page design doc in `docs/game/`:
  - the one-line pitch and the core loop (one run, start to finish);
  - progression: what the player upgrades, unlocks and collects;
  - a table: how each of the four metrics is served;
  - the pacing targets for this game.
- Data files with all content and first-guess numbers. **All balance numbers live in data files, never in scenes.**
- All player text in one strings file, ready for translation.

**Checkpoint.** `npm run dev` shows a blank canvas that rescales correctly: resize the window, try portrait and landscape. `npm run check` passes.

**In the kit.**

- `src/config.ts`: title, id, colours, `VIEWPORT_OPTIONS`.
- `docs/game/`: fill-in templates.
- `src/game/data/balance.ts`, `src/game/data/strings.ts`: where numbers and text go.
- `npm run check`, ESLint, Prettier, Vitest, `.github/dependabot.yml` (weekly npm and Actions updates).

**Relic Driller lessons.**

- Keep the name in one constant. Relic Driller split it into `GAME_TITLE` (can change) and `GAME_ID` (save keys; never changes after launch). Search CrazyGames for the name before submitting; names "easily confused" with another game are rejected (source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13).
- Write down the engine version. Phaser 4 came out during the project; Relic Driller stayed on 3.90 on purpose.

## Phase 2: playable core loop (ugly is fine)

**Goal.** The whole loop works end to end with placeholder art: start → play → results → upgrade → play again.

**Deliverables.**

- The core loop with its fail or end conditions, and the currency.
- Every upgrade working.
- Automatic save after every run and every purchase, in a versioned format.
- Game rules in engine-free code, so tests and the Phase 3 simulator can run them without the engine.
- Physics and movement on a fixed time step (CrazyGames rule G2: consistent at 144 Hz and 165 Hz; source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13).

**Checkpoint.** Play 10 runs in a row, buy upgrades, reload the page. No progress is lost.

**In the kit.**

- `src/core/fixedStep.ts` (`FixedStepRunner`) and `src/core/random.ts` (seeded RNG, so runs can be replayed).
- `src/core/save/`: `SaveService` (`KeyValueSaveService` with a codec, a backup slot and a corrupt copy), `LocalSave` (localStorage, or memory if storage is blocked), `migrations.ts` (`runMigrations`).
- `src/game/save/schema.ts`, `src/game/session.ts`: the placeholder's save schema and session (rules applied, then saved).
- `src/game/scenes/`: Boot → Home → Play → Results.

**Relic Driller lessons.**

- The run was a deterministic fixed-step simulation from the start. That made it identical at 60, 144 and 165 Hz, and let Phase 3 reuse the exact same code.
- First-guess numbers were far off, and that is normal. With the Phase 2 numbers, the simulator later showed layer 2 at 2.5 min, The Core at 50 min instead of 2–4 h, and 92% of early runs ending on a full cargo hold. Do not polish numbers in Phase 2.

## Phase 3: simulate your economy

**Goal.** Prove the pacing with numbers before you build more content on top of it.

**Deliverables.**

- A balance simulator, for example `tools/balance-sim.ts`, with an npm script.
- A balance report in `docs/game/`: method, tuning log and the generated timeline table.
- Data files tuned until the pacing targets pass.

**The method** (Relic Driller's `docs/balance-report.md`):

1. **Play the real code, not a spreadsheet.** The simulator calls the same rules, run simulation, prices and rewards that ship in the build. Balancing the simulator balances the game.
2. **A bot with human limits.** Limited view, a reaction delay (0.18–0.4 s), aim error, a chance to miss an item, a chance to fail a dodge. It goes for the most valuable target it can reach. Later it ignores cheap items, like a player who has learned.
3. **A player model.** After each run it buys the cheapest useful upgrade. "Useful" depends on recent runs. Time between runs counts too: end pause, results screen, shop and each purchase.
4. **A real calendar.** 20-minute sessions with 8-hour breaks, so offline earnings, daily bonuses and streaks happen the way they do for real players.
5. **Several profiles and many seeds.** Casual, reasonable (the targets apply to this one) and skilled. Relic Driller used 32 seeded runs per profile and reported the median with the 10th–90th percentile.
6. **Useful output.** Time to the first upgrade and to each milestone, a timeline (coins per minute, runs, best progress), run length, why runs ended, and where the coins came from.
7. **Keep it running.** A `--write` option updates the generated tables in the report. A short version runs in `npm test` as a guard on first-session pacing.
8. **Model every reward source later.** Re-run it in Phase 4 (retention rewards) and Phase 6 (rewarded ads).

**Checkpoint.** The timeline table for the reasonable player meets every pacing target. Show it to the owner.

**In the kit.**

- `src/game/sim/catchSim.ts`: a small simulation of the placeholder game, with its test in `tests/`.
- `src/core/random.ts` (seeded RNG) and `src/core/clock.ts` (a clock the simulator and debug menu can skip).
- The kit has no `balance` script. Add one for your game.

**Relic Driller lessons.**

- **Numbers alone could not hit the targets.** It needed five model changes:
  - offline income scales with the deepest layer reached (a flat rate was worth about 0% of income by mid-game);
  - upgrade prices grow gently for 8 levels, then steeply (one growth rate could not make the start quick and the end long);
  - item values = a base value per layer × a multiplier per rarity;
  - fuel, not cargo, ends most runs;
  - deeper layers are shorter and faster, so a run stays within 20–60 s.
- **Keep a tuning log.** It took 13 passes. A table of "change → result" made each step easy to review.
- **Test sensitivity.** With no offline earnings at all, The Core came at 2 h 51 min, still inside the target. Pacing should not depend on players coming back.
- **A bot is not a person.** The real check is CrazyGames' play time and retention during Basic Launch.

## Phase 4: content, progression and retention

**Goal.** All the content, plus the reasons to come back tomorrow.

**Deliverables.**

- All levels, worlds or layers, each with its own look, hazards and items, and a banner the first time.
- A collection (album) with a permanent bonus for completing a page.
- A goals panel with 1–3 active short goals and rewards.
- Offline earnings, a daily bonus with a visible countdown, a login streak, and one "welcome back" panel.
- A **dev-only** debug menu to skip time and add currency.
- The save format bumped, with a migration.

**Checkpoint.** A fresh save shows the full first-session experience. Offline earnings and the daily bonus can be tested through the debug menu.

**In the kit.**

- `src/debug/DebugMenu.ts`, `src/debug/devFlags.ts`: dev builds only.
- `src/core/clock.ts`: a skippable clock for testing offline time and day changes.
- `src/game/save/migrations.ts`: a v1 → v2 migration example. `runMigrations` in `src/core/save/migrations.ts`.
- `?timescale=3` for faster play while testing.

**Relic Driller lessons.**

- **New rewards changed the pacing.** Goals alone made up about 15% of all coins and pulled The Core from 2 h 22 to 2 h 08. Re-running the simulator found it. The fix: goal rewards cut to about half a good run, and late upgrade prices made slightly steeper.
- **No popups for a new player.** The first run is one tap away. Returning players see one panel with everything they earned, and rewards are credited before the panel opens, so they cannot be lost.
- The debug menu is never in production builds.

## Phase 5: juice, art, audio and onboarding

**Goal.** The game feels good, is readable on a phone, and needs no text to learn.

**Deliverables.**

- An art pass: backgrounds, a main character with personality, items that show rarity by shape as well as colour.
- Feel: particles, screen shake, tweens, squash and stretch, rising pitch on combos, a satisfying results screen. Every action answers within 100 ms.
- Sound effects and a music loop that builds with progress, plus mute toggles.
- Wordless onboarding: a hand or arrow shows the control on the first run and disappears once the player uses it. The first affordable upgrade pulses.
- Accessibility basics: readable text on phones, enough contrast, tap targets of at least 44 CSS px.

**Checkpoint.** Play on desktop and on a phone. Write down what changed.

**In the kit.**

- `src/engine/ui/`: `Button`, `IconButton`, `text`, `theme`, `toast`, `icons`.
- `src/engine/audio/`: `AudioService`, `Music`, `sfx`, `synth`. Web Audio only, no files.
- `src/core/viewport.ts` and `VIEWPORT_OPTIONS`: adaptive design units. Viewport tests in `tests/`.

**Relic Driller lessons.**

- **Phones needed bigger UI.** The fix was adaptive design units: the short side is 540 DU on roomy screens and 460 DU on phones (blended between 420 and 600 CSS px), and the long side is never under 820 DU. Near-square windows and tablets stopped squashing the layout.
- **Short screens squeezed cards.** Upgrade cards got a compact layout; album tabs were made to fit a 360 px phone.
- **Test accessibility twice.** Unit tests: text at least 16 CSS px on every CrazyGames iframe size, and at least 12 px with 44 px tap targets on 360 px phones. A browser audit measured every text and tap target on every screen at 360×640 and 640×360 (smallest text: 12.5 CSS px).
- **A new save field needs a migration.** The tutorial flag came with save v3; the migration marked existing players as past the hint.
- **Audio rules.** Unlock audio on the first gesture (iOS), suspend it while the tab is hidden. Phaser's own audio was turned off.
- Re-run the simulator after a polish phase. Relic Driller's pacing and size (1.3 MB) did not change, and the run proved it.

## Phase 6: CrazyGames integration

**Goal.** The SDK, saves, mute and ads, done in a way that passes review. See 04-sdk-integration.md and 05-ads.md.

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
- `src/core/ads/`: `AdService` (the only door to ads) and `adPolicy.ts` (pure pacing rules). Pacing numbers in `src/game/data/ads.ts`.
- `vite.config.ts`: the build constants `__GAME_PLATFORM__` and `__GAME_ADS__`.
- `npm run dev:basic`, `dev:full`, `build:basic`, `build:full`, `preview:basic`, `preview:full`.
- Tests with a fake SDK in `tests/`. Browser tests: `tools/qa/ads-real.mjs` (real SDK, local mode) and `tools/qa/ads-fake.mjs` (error paths).

**Relic Driller lessons.**

- **The simulator caught an ad design that would have broken the game.** A full-tank rewarded refuel let a player who accepts every video reach The Core in **22 minutes instead of 2 h 21**. The refuel became a second chance after a bad run that only tops up the shortfall. With it, that player reaches The Core in 2 h 09. Model every reward before you ship it.
- **One ad moment per break.** A refuel offer, a midgame ad or a 2× offer, never two on the same break.
- **The keyboard picks the no-video option.** Space and Enter choose "continue", never the video.
- **The real SDK cannot fail on demand.** Error paths (unfilled, ad blocker, Data module off, script blocked, `adsDisabled`) were tested with a fake SDK served from the same URL.
- **Wrap every SDK call.** The game must run like the demo if the script is blocked, init fails or times out, or the environment is `disabled`. An ad request with no answer is abandoned after 12 s.

## Phase 7: performance and QA

**Goal.** Measure, fix what the numbers show, and test across browsers, devices and sizes. See 07-performance.md and 08-qa.md.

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
- Dev hooks: `window.__dev = { game, session, clock, audio, ads, platform, scaler }`, and `?timescale=3`.

**Relic Driller lessons.**

- **Measure first.** Phaser's `TileSprite` kept a world-sized canvas: about 128 megapixels per run. Removing it took DIG → first frame from 750 ms to 77 ms.
- **Defer start-up work.** Creating the Web Audio context cost 186 ms on the first tap. It is now created in idle time after the first frame and only resumed on the first gesture. Item icons are built in the background in 6 ms slices; boot texture time fell from 938 ms to 163 ms.
- **Tall portrait windows** (1080×1920, 390×844 phones) squeezed the upgrade cards. Cards now pick one of three layouts from the height they need.
- **Old Safari.** `MediaQueryList.addEventListener` does not exist before Safari 14 (iOS 13), and the game threw at boot. It now falls back to `addListener`.
- **Some browsers could not be automated.** Windows Smart App Control blocked Playwright's unsigned Firefox and WebKit builds. A static compatibility review replaced them, and they went on the manual list with real phones.
- **Pooling was not needed.** 243 display objects per run, built in 24 ms, at 60 FPS with no growth over 60 runs. Do not add complexity the numbers do not ask for.
- **Repeat outliers.** One throttled FPS run showed 41 FPS because of other activity on the machine; two repeats gave 59.6 and 59.7.

## Phase 8: deployment and launch package

**Goal.** A public demo, upload zips, store assets, listing text, checklists and a README. See 09-store-assets.md, 10-submission.md and 11-post-launch.md.

**Deliverables.**

- A GitHub Actions workflow that builds and deploys the demo to GitHub Pages on every push to `main`.
- `npm run package`: `release/<GAME_ID>-basic.zip` and `release/<GAME_ID>-full.zip`, with `index.html` at the root and relative paths only.
- Covers in all three sizes, rendered from a cover scene with one focal point and the title.
- Two preview videos (landscape and portrait).
- Listing text: description, controls, tags.
- A submission checklist of the owner's manual steps, a post-launch plan, and a README.

**Checkpoint.** The demo link works. The zips are in `release/`. Covers and videos are ready. The owner has the list of manual steps.

**In the kit.**

- `.github/workflows/deploy-pages.yml`: check, build, size check, deploy.
- `tools/package.ts`: validated zips (index.html at the root, relative paths, no external scripts except the SDK, no source maps, no dev-server leftovers, at most 1500 files, 5 MB budget).
- `src/debug/CoverScene.ts` with `?cover=1` and `&zones=1`; `tools/store/assets.mjs` for covers and screenshots.
- `?demo=1` (attract mode: the game plays itself) and `tools/store/videos.mjs` for frame-stepped MP4 videos.

**Relic Driller lessons.**

- **Narrow phones break HUDs.** A two-digit counter ran into an icon on narrow phones. Check the HUD at 360 px with the largest numbers.
- **Text that shrinks to fit can break the 12 px floor.** A card's effect line repeated itself and was shrunk below the minimum. It was rewritten and got a unit test.
- **Covers have a label zone.** CrazyGames overlays labels in the top-left corner. Keep the title out of it (zones measured in [01-requirements.md, D4](01-requirements.md#16-seen-in-the-developer-portal-not-in-the-docs)).
- **"First gameplay start: No (automatic)" in the preview tool.** The automatic checker had not seen `gameplayStart`. Press Relaunch, then actually start playing, so `gameplayStart` fires within the first minute.
- **"Invalid JSON" in the preview page.** Seen once, as a panel message in the preview tool. It needed no code change. Treat it as a preview-tool quirk and check again.
- **Phone testing.** Router "client isolation" blocked the phone from the PC's dev server. Test through the GitHub Pages demo instead, or use a phone hotspot.
- **Upload the contents.** Drag in the contents of `dist-basic/` (`index.html` and `assets/`), not the folder and not the full build.

## After submission

You wait for the QA email. Basic Launch earns no SDK revenue. Full Launch is by invitation when the metrics are good: then upload the full build (`dist-full/`) and pass another QA review. See 10-submission.md and 11-post-launch.md.

## Rules for working with Claude

- **Work phase by phase.** Do not skip ahead.
- **Stop at every checkpoint.** Give the summary and wait for the owner's OK before the next phase.
- **Small, meaningful commits** with clear messages.
- **Check the docs instead of guessing.** If you are unsure about a CrazyGames rule, read the page and name the source. If the docs and the plan disagree, the docs win: say what you changed and why.
- **Keep facts current.** If a docs page changed, follow [Keeping this playbook current](00-overview.md#keeping-this-playbook-current).
- **Never add** third-party ads, tracking, analytics or external links.
- **Keep everything original and licensed.** Generate art and audio in code, or use CC0 assets and record the licence in `CREDITS.md`. No assets, names or characters from other games.
- **All numbers in data files.** Re-run the simulator after any change to rewards or prices.
