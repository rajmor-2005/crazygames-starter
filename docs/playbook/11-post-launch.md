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

### Conversion is low (under about 80%)

Players leave before 1 minute of play.

- **Load speed.** Keep the build small and the first frame fast. Generate art and sound in code, and build heavy textures after the first frame.
  - In the kit: `npm run size` enforces the budget (`BUILD_BUDGET_BYTES` in `src/config.ts`, 5 MB). `tools/qa/startup.mjs` measures the timing marks `game:first-frame` and `game:first-play` on throttled profiles.
  - Relic Driller: 1.29 MB per build; first frame in 0.73 s on 10 Mbps and 3.6 s on slow 4G with a 4× slower CPU.
  - More in [07-performance.md](07-performance.md).
- **The cover and the video.** They set the player's expectations. If they promise something the first minute doesn't show, visitors leave. Show the real core action and the real art ([09-store-assets.md](09-store-assets.md)).
- **The first screen.** One obvious action: PLAY. No popups for a brand-new player. For Full Launch, new users must land directly in gameplay, with at most one click (source: [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13).
  - In the kit: the Home scene in `src/game/scenes/`.
- **The first minute of play.** Give the first reward quickly. Show the controls without words, for example an animated hand. Make the second round clearly better than the first: the first upgrade should be affordable after round 1 or 2.
  - In the kit: the first-round numbers in `src/game/data/balance.ts`.
- **Mobile.** If mobile converts worse than desktop, check the phone layouts and the touch controls on a real phone.

### Play time is low (well under 10 minutes)

The loop stops being interesting.

- **Pacing.** All balance numbers live in `src/game/data/balance.ts`, not in the scenes. Change the numbers there, then check them with the simulation.
  - In the kit: `src/game/sim/catchSim.ts` and its tests in `tests/`. Relic Driller had a balance simulator (`npm run balance`) that printed when each layer was reached and wrote `docs/balance-report.md`. Build the same for your game's loop.
  - Relic Driller's targets: first upgrade after round 1 or 2; a new area every 3–6 minutes early on; area 3–4 within 10–15 minutes; the ending in 2–4 hours.
- **First fun.** The first 1–3 minutes decide whether a session becomes 10 minutes. If players stop after one round, make the first reward bigger or the first upgrade cheaper.
- **Short goals.** Always show 1–3 active goals with rewards ("reach X", "find 3 of Y", "upgrade Z"). New goals appear as old ones complete. Point them at the next area.
- **Upgrades that matter.** Each upgrade should change play in a way the player can see. Check each upgrade's effect curve.
- **Fairness.** Hazards that punish too hard make rounds feel unfair. Hazards should cost something, not end the run at once.

### Day-1 retention is low (under about 10%)

Players don't come back.

- **Daily bonus.** One bonus round per calendar day, with a visible countdown to the next one. Make sure players see the countdown before they leave.
- **Offline earnings.** Something earns while the game is closed, with a cap (Relic Driller: 8 hours). Make the first level affordable in the first session, so every returning player finds coins waiting.
- **Streaks.** Small rising rewards for consecutive days. A missed day restarts the streak.
- **Goals and unfinished business.** End a typical first session with a goal or a collection page almost complete. The simulation shows where a 15-minute player stops, so you can aim the goals there.
- **A welcome-back panel.** Credit the rewards first, then show one panel with everything earned. A brand-new player sees no popup.
- **Reliable saves.** Lost progress kills retention. Save after every round and every purchase. On CrazyGames, save through the Data module.
- In the kit: put the numbers in `src/game/data/balance.ts`. Test a day passing with the skippable clock (`src/core/clock.ts`) and the debug menu (`src/debug/DebugMenu.ts`). Unit-test the time rules in `tests/`.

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
   - Bump the save version in `src/game/save/schema.ts`.
   - Add a migration step in `src/game/save/migrations.ts`. The kit's v1 → v2 example shows the pattern.
   - Add a test that loads an old save and checks the result.
   - Never change `GAME_ID` in `src/config.ts`: the save keys use it.
4. **Run the checks:** `npm run check` (typecheck, lint, formatting, unit tests) and `npm run size`.
5. **Play it twice:** once with a fresh save, and once with a save from the live version (a returning player).
6. **Bump the version** in `package.json`, so you can tell the uploads apart.
7. **Re-upload:** `npm run package`, then upload the contents of `dist-basic/` (or `dist-full/` after Full Launch). Run the Preview tool checks from [10-submission.md](10-submission.md#step-6-preview-tool-and-qa-checklist). Updates go live quickly.
8. **The Basic Launch restart** can be used only once, and only within the first 7 days. Save it for a meaningful change, such as a new cover or new first-session pacing, not for small fixes.

## 5. Ideas for updates

- **A new area or level set** at the end of the game, or between two existing ones. Keep the content in data files, so a new area is mostly data plus art.
- **Seasonal events:** a limited-time collection that appears for two weeks. Returning players get something new without changes to the core economy.
- **Prestige:** reset progress for a permanent bonus once the ending is reached. This extends play long after the ending. It needs its own balance pass in the simulation.
- **Daily challenges:** one special round per day with a modifier (more hazards, a hidden rare item). For leaderboards, check the current SDK docs ([sdk/intro](https://docs.crazygames.com/sdk/intro/)).
- **Cosmetics** earned by completing collections: a reason to finish that never touches the economy.
- **More rewarded options** (Full Launch only). Follow the ad rules ([requirements/ads](https://docs.crazygames.com/requirements/ads/), verified 2026-12-13) and the kit's pacing rules in `src/core/ads/adPolicy.ts` and `src/game/data/ads.ts`. Model them in the simulation first: in Relic Driller, a plain full refuel let ad-watchers reach the ending in 22 minutes instead of 2+ hours.
- **Translations.** English is required. Other languages are optional, use the SDK `locale` and fall back to English (source: [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13). All strings are already in `src/game/data/strings.ts`.
