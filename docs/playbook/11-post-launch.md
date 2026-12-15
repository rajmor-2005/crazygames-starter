# 11. After launch: metrics, fixes and updates

During Basic Launch, CrazyGames measures four numbers. If all four meet their benchmarks, the game is invited to Full Launch. This chapter shows how to read them, which one to fix first, which part of the code moves each one, and how to ship a change safely.

## 1. The four metrics

| Metric                | What it measures                                              | Benchmark in the docs                                                                                                 | Source (verified 2026-12-13)                                                                                                             |
| --------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Conversion**        | Share of page visits that reach at least **1 minute** of play | Top titles 80%+. Load in under 10 seconds; build size below 20 MB.                                                    | [docs home](https://docs.crazygames.com/), [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/) |
| **Average play time** | Minutes per play                                              | Successful games "often see 10+ minutes"                                                                              | [docs home](https://docs.crazygames.com/), [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/) |
| **Day-1 retention**   | Share of players who come back the next day                   | Strong games 10–15%                                                                                                   | [docs home](https://docs.crazygames.com/), [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/) |
| **Thumbnail CTR**     | Share of players who see the cover and click it               | Among the top 20% of Basic Launch games in their category. Scored for Basic Launches started on or after 23 Nov 2026. | [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/)                                            |

**Basic Launch timing.** It runs for at least 7 days **and** 500 plays, or 21 days at most. It can be restarted **once**, and only within its first 7 days. Updates can be uploaded at any time and go live quickly. (source: [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13)

## 2. Read them as a funnel

```mermaid
flowchart LR
  A["Cover seen"] -->|"CTR"| B["Page visit"]
  B -->|"Conversion"| C["1 minute of play"]
  C -->|"Play time"| D["A full session"]
  D -->|"Day-1 retention"| E["Back the next day"]
```

The three in-game metrics form a funnel: **conversion → play time → Day-1 retention**. Each step needs the one before it. If most visitors leave in the first minute, the play-time and retention numbers come from a few players and tell you little.

**CTR sits alongside.** It decides how many players enter, not how well the game holds them. Its levers are the cover and the title, not the game code. Work on it in parallel.

**Which metric to fix first:**

1. Find the **earliest weak step** in the in-game funnel, and fix that one first.
2. Work on CTR at the same time if it is low. It needs art work, not code.
3. Change one thing at a time, so the next numbers tell you what worked.

**Trust the numbers only with enough data.** Wait for a few hundred plays. If the dashboard splits desktop and mobile, compare them: a problem on one side only points to layout, touch or load speed.

## 3. The levers for each metric

The levers below work for any genre. What "soon" and "enough" mean depends on the game type. **Suggested targets** (kit guidance, not CrazyGames rules):

| Game type             | First reward or visible progress                     | A session keeps going because…                                            | A reason to return tomorrow                                           |
| --------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Arcade / score-attack | A score and a best score in the first run            | Short runs (30–90 s), instant restart, a best to beat, unlocks            | A daily challenge; a best score just in reach                         |
| Incremental / upgrade | First upgrade affordable after run 1 or 2            | Something new every 3–6 min early on, slowing later; an ending 2–4 h away | A daily bonus, a streak, offline earnings, a collection almost done   |
| Idle                  | Numbers rising in seconds; a first purchase in 1 min | A new generator or multiplier every few minutes; prestige later           | Offline earnings (capped, for example at 8 hours) waiting on return   |
| Puzzle / level-based  | Level 1 solved within a minute                       | Short levels (1–3 min), a new mechanic every few levels, stars to earn    | A daily puzzle; the next world teased; a streak                       |
| Action / skill        | A first win (an enemy, a checkpoint) within a minute | Levels or waves of 1–3 min; new enemies, weapons or skills                | An unlock earned near the end of the first session; a daily challenge |

### Conversion is low (under about 80%)

Players leave before 1 minute of play.

- **Load speed.** Keep the build small and the first frame fast. Generate art and sound in code, and build heavy textures after the first frame.
  - In the kit: `npm run size` enforces the budget (`BUILD_BUDGET_BYTES` in `src/config.ts`, 5 MB). `tools/qa/startup.mjs` measures the timing marks `game:first-frame` and `game:first-play` on throttled profiles.
  - Reference: a Phaser 3 game built with this kit (December 2026): 1.29 MB per build; first frame in 0.73 s on 10 Mbps and 3.6 s on slow 4G with a 4× slower CPU.
  - More in [07-performance.md](07-performance.md).
- **The cover and the video.** They set the player's expectations. If they promise something the first minute doesn't show, visitors leave. Show the real main action and the real art ([09-store-assets.md](09-store-assets.md)).
- **The first screen.** One obvious action: PLAY. No popups for a brand-new player. For Full Launch, new users must land directly in gameplay, with at most one click (source: [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13).
  - In your game: the Home scene from the recipe in [12-game-setup.md](12-game-setup.md) (`src/game/scenes/HomeScene.ts`).
- **The first minute of play.** Give a first reward or visible progress within the first minute or two. Show the controls without words, for example an animated hand or arrow keys that fade once used. Make the second round feel better than the first: a higher score, a new unlock, an upgrade, the next level.
  - In your game: put your first-round numbers in a data file in `src/game/data/` (for example `balance.ts`), not in the scenes.
- **Mobile.** If mobile converts worse than desktop, check the phone layouts and the touch controls on a real phone.

### Play time is low (well under 10 minutes)

The loop stops being interesting.

- **Pacing.** Keep all balance numbers in data files in `src/game/data/` (for example `balance.ts`), not in the scenes. Change the numbers there, then check them with a simulation.
  - In the kit: no simulator, because the kit has no game and no economy. `src/core/random.ts` (seeded RNG) and `src/core/clock.ts` help you write one (see [03-phases.md](03-phases.md), Phase 3).
  - For your game, build a simulator of its loop that prints a timeline: the first reward, each new area or level, the ending. Write its output to your balance report, and compare it with the suggested targets above.
- **First fun.** The first 1–3 minutes decide whether a session becomes 10 minutes. If players stop after one round, make the first reward bigger or bring it sooner.
- **Short goals.** Always show 1–3 active goals with rewards ("score 50", "clear level 5", "buy 3 upgrades"). New goals appear as old ones complete. Point them at the next unlock.
- **Progress that matters.** Each upgrade or unlock should change play in a way the player can see. Check each effect curve.
- **Fairness.** Mistakes should feel fair: the player sees what went wrong and gets back into play fast. For example, an instant restart in a score-attack game, a cost instead of an instant end in an upgrade game, an undo in a puzzle.

### Day-1 retention is low (under about 10%)

Players don't come back. Pick the hooks that fit your game type (table above).

- **Daily bonus or challenge.** One per calendar day, with a visible countdown to the next one. Make sure players see the countdown before they leave.
- **Offline earnings** (incremental and idle games). Something earns while the game is closed, with a cap (for example 8 hours). Make it available in the first session, so every returning player finds a reward waiting.
- **Streaks.** Small rising rewards for consecutive days. A missed day restarts the streak.
- **Goals and unfinished business.** End a typical first session with a goal, a level set or a collection almost complete. The simulation shows where a 15-minute player stops, so you can aim the goals there.
- **A welcome-back panel.** Credit the rewards first, then show one panel with everything earned. A brand-new player sees no popup.
- **Reliable saves.** Lost progress kills retention. Save after every round and every purchase. On CrazyGames, save through the Data module.
- In your game: put the numbers in a data file in `src/game/data/`. Test a day passing with the skippable clock (`src/core/clock.ts`) and the debug menu (`src/engine/debug/DebugMenu.ts`). Unit-test the time rules in `tests/`.

### CTR is low

The game code isn't involved. Change the cover.

- Try another focal point, a bigger hero, stronger contrast, or a simpler composition.
- Re-render with `node tools/store/assets.mjs http://localhost:5173/ covers` (with `npm run dev` running).
- Keep the cover rules: title only, no borders, consistent across the three sizes, title out of the label zone ([09-store-assets.md](09-store-assets.md#1-cover-rules)).
- Re-render the preview videos too, because they open on the cover.

## 4. Making a change safely

1. **Change one thing.** Keep a note of what changed and when, so you can match it to the metrics.
2. **Balance changes:** re-run the simulation and check the pacing targets still hold.
3. **Save format changes:**
   - Bump the save version in your game's `src/game/save/schema.ts` (from the recipe in [12-game-setup.md](12-game-setup.md)).
   - Add a migration step in `src/game/save/migrations.ts`. The recipe's comment there shows how to add the first one (v1 → v2), and `tests/save.test.ts` shows the pattern.
   - Add a test that loads an old save and checks the result.
   - Never change `GAME_ID` in `src/config.ts`: the save keys use it.
4. **Run the checks:** `npm run check` (typecheck, lint, formatting, unit tests) and `npm run size`.
5. **Play it twice:** once with a fresh save, and once with a save from the live version (a returning player).
6. **Bump the version** in `package.json`, so you can tell the uploads apart.
7. **Re-upload:** `npm run package`, then upload the contents of `dist-basic/` (or `dist-full/` after Full Launch). Run the Preview tool checks from [10-submission.md](10-submission.md#step-6-preview-tool-and-qa-checklist). Updates go live quickly.
8. **The Basic Launch restart** can be used only once, and only within the first 7 days. Save it for a meaningful change, such as a new cover or new first-session pacing, not for small fixes.

## 5. Ideas for updates

- **New content:** a new area, world or level set at the end of the game, or between two existing ones. Keep the content in data files, so new content is mostly data plus art.
- **Seasonal events:** a limited-time collection, level set or challenge that appears for two weeks. Returning players get something new without changes to the main economy.
- **Prestige** (incremental and idle games): reset progress for a permanent bonus once the ending is reached. This extends play long after the ending. It needs its own balance pass in the simulation.
- **Daily challenges:** one special round or puzzle per day with a modifier (more hazards, a hidden rare item, a fixed seed so everyone plays the same one). For leaderboards, check the current SDK docs ([sdk/intro](https://docs.crazygames.com/sdk/intro/)).
- **Cosmetics** earned by completing collections or challenges: a reason to finish that never touches the economy.
- **More rewarded options** (Full Launch only). Follow the ad rules ([requirements/ads](https://docs.crazygames.com/requirements/ads/), verified 2026-12-13) and the kit's pacing rules in `src/core/ads/adPolicy.ts` and your game's `src/game/data/ads.ts` (the recipe's commented example shows how to add a rewarded offer). A "keep playing" reward that pushes players past their normal progress can compress a 2–4 hour game into about 20 minutes. Make such rewards restore, not advance, and simulate the economy with ads on ([05-ads.md](05-ads.md)).
- **Translations.** English is required. Other languages are optional, use the SDK `locale` and fall back to English (source: [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13). The recipe already keeps all strings in `src/game/data/strings.ts`.
