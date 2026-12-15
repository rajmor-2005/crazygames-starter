# 05. Ads

Where ads may appear, how often, how rewarded ads must behave, and how to keep them from breaking either the game or its economy. SDK basics are in [04-sdk-integration.md](04-sdk-integration.md).

**Ads are for Full Launch only.** In Basic Launch, ads are disabled even when the SDK is integrated, and every ad request returns `adError` with the code `adsDisabled` (source: https://docs.crazygames.com/resources/basic-launch-metrics/ and https://docs.crazygames.com/requirements/ads/, verified 2026-12-13). In the kit, only `npm run build:full` (and `dev:full`) requests ads.

Examples marked "kit" come from the kit's code and from the game recipe in [12-game-setup.md](12-game-setup.md) (the kit itself has no game). The recipe has **one** ad placement: a midgame ad at **the break** (Play → Results). Rewarded offers are fully supported by `src/core/ads/` (`AdService`, `adPolicy` and their unit tests), but the recipe offers none. They are a **commented example** in the recipe's `src/game/data/ads.ts`, with two offers: `doubleReward` ("double this run's reward", on the Results screen) and `extraLife` ("keep playing", during a run). Section 2 lists their suggested starting values, and section 3 how to add one. Your game adds the placements it needs.

## Sources

| Short name             | Page (verified 2026-12-13)                                  |
| ---------------------- | ----------------------------------------------------------- |
| requirements/ads       | https://docs.crazygames.com/requirements/ads/               |
| sdk/video-ads          | https://docs.crazygames.com/sdk/video-ads/                  |
| requirements/technical | https://docs.crazygames.com/requirements/technical/         |
| requirements/intro     | https://docs.crazygames.com/requirements/intro/             |
| basic-launch-metrics   | https://docs.crazygames.com/resources/basic-launch-metrics/ |

## 1. Ad types and where they are allowed

| Type                 | What it is                                        | Allowed                                                                    | Never                                                                                          | Source (verified 2026-12-13)                                                                                                             |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Midgame              | A video at a break. No reward                     | Only at logical breaks, after a reasonable amount of gameplay              | During play. Attached to navigation buttons (main menu, settings, shop)                        | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                                        |
| Rewarded             | A video the player chooses to watch, for a reward | Offered at a break, as an optional choice                                  | As a request button on an active gameplay screen. Chained. Without an equal "no thanks" option | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                                        |
| Banner               | A static ad on a screen                           | Not during gameplay; only on screens that stay open 5+ s; max 2 per screen | The kit does not use banners                                                                   | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                                        |
| Any other ad network | -                                                 | **Not allowed.** Only SDK-served ads                                       | Third-party ads, external ads                                                                  | [requirements/ads](https://docs.crazygames.com/requirements/ads/), [requirements/intro](https://docs.crazygames.com/requirements/intro/) |

**Natural breaks** are moments where play has already stopped and the player expects a pause: between the end of a run and its results screen, between levels. In the recipe the **only** midgame slot is the automatic run → results transition (its `PlayScene.endRun()` calls `ads.midgameBreak()`). A button press that navigates (Home, shop, settings, a collection screen) is never a slot.

## 2. Frequency

| Rule                                                                                                       | Source (verified 2026-12-13)                                                                                                   |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Midgame frequency is managed by the platform: **at most 1 every 3 minutes**. Rewarded ads count towards it | [requirements/ads](https://docs.crazygames.com/requirements/ads/), [sdk/video-ads](https://docs.crazygames.com/sdk/video-ads/) |
| A midgame request that comes too soon returns `adError` with `adCooldown`. Handle it like any other error  | [sdk/video-ads](https://docs.crazygames.com/sdk/video-ads/)                                                                    |
| No ads before "a reasonable amount of gameplay". The docs give no number                                   | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| Rewarded offers must not appear too often. Use a timer, or hide the button                                 | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |

The SDK enforces its 3-minute minimum itself, but do not lean on it: check your own pacing first, so the game never asks for an ad it will not get.

**The kit's numbers** (the recipe's `src/game/data/ads.ts`). These are starting points, not CrazyGames rules. Tune them for each game. The recipe uses only the `midgame` rules. The two rewarded rows are the suggested starting values from the commented example in the same file:

| Placement                                                          | Values                                                                                                                                                                           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `midgame`, at the break (in the recipe)                            | `minTotalRuns` 3: after at least 3 finished runs. `minSessionMs` 3 min: at least 3 minutes into the visit. `minIntervalMs` 3 min: at least 3 minutes after any ad (rewarded too) |
| Example: rewarded `doubleReward` ("double reward"), Results screen | `minTotalRuns` 2. `minIntervalMs` 3 min since the last such offer. `minValue` 10: only when the run earned at least 10                                                           |
| Example: rewarded `extraLife` ("keep playing"), during a run       | `minTotalRuns` 2. `minIntervalMs` 5 min since the last such offer. `duringRun: true`: at most once per run, and that run's break then gets no midgame ad and no other offer      |

How to tune them:

- **A slower game** (long levels, long runs) can show its first midgame ad after fewer runs. **A fast game** (runs of a few seconds) needs more runs, so the first ad still comes after "a reasonable amount of gameplay".
- **Count the upper bound.** Work out how many videos per hour a player who accepts every offer would see (midgame plus rewarded). The simulator in [section 8](#8-simulate-the-economy-with-ads-on) can count it. Real players accept fewer.

## 3. Rewarded ads: the rules

| Rule                                                                                                               | Source (verified 2026-12-13)                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Optional. Always provide an alternative: the player chooses                                                        | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| The option to continue without the ad looks the same: same size, font and colour                                   | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| The skip or close option is never hidden or delayed                                                                | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| Show a video icon on the rewarded button                                                                           | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| Never chained (no ad straight after another ad)                                                                    | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| Never combine a midgame ad and a rewarded "keep playing" offer between the same two levels                         | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| Never as a request button on an active gameplay screen                                                             | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| **Reward only on `adFinished`. Never reward on `adError`**                                                         | [requirements/ads](https://docs.crazygames.com/requirements/ads/), [sdk/video-ads](https://docs.crazygames.com/sdk/video-ads/) |
| **Always pass an `adError` callback.** Without it the SDK calls `adFinished`, which would wrongly grant the reward | [sdk/video-ads](https://docs.crazygames.com/sdk/video-ads/)                                                                    |
| A rewarded button must never stay clickable when it would have no effect                                           | [requirements/ads](https://docs.crazygames.com/requirements/ads/)                                                              |
| With ads disabled, no rewarded buttons that do nothing                                                             | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                  |

**How to add a rewarded offer.** Follow the commented example in the recipe's `src/game/data/ads.ts`:

1. Name the offer in `RewardedKind` (it is `never` in the recipe, because there are no offers) and give it rules in `AD_RULES.rewarded`. Mark an offer made during play with `duringRun: true`.
2. In the scene, show the offer only if `ads.canOffer(kind, runs, value)` says yes. Call `ads.markOffered(kind)` when it shows, whatever the player then chooses.
3. When the player taps the video button, `await ads.showRewarded()`. It is `true` only if the ad played to the end (`adFinished`). Grant the reward only then.

How to apply the rules. The examples use the two offers from the commented example, "double reward" and "extra life":

- **One ad moment per break.** A break gets at most one of: a "keep playing" offer, a midgame ad, or a bonus offer. An "extra life" offer during a run means no midgame ad and no "double reward" offer at that run's break. A midgame ad means no "double reward" offer on the Results screen that follows. `adPolicy.ts` enforces this, and `tests/ads.test.ts` checks it.
- **"Keep playing" without an active gameplay screen.** The offer appears only at the moment the run would end, for example when the last life is lost. Pause play and send `gameplayStop()` before the offer shows. After a completed video the run continues: send `gameplayStart()` again.
- **Equal buttons.** Put the rewarded button (with a video icon, `IconKey.video`) next to a no-video button ("Continue" or "No thanks") of the same size, font and colour. Give both buttons of a choice one shared style constant, so only the video mark differs. Keep it that way when you restyle.
- **The keyboard picks the no-video option.** Space and Enter must choose "Continue", never the video. The recipe's Results screen already maps Space and Enter to Continue.
- **On failure, say so briefly.** If a "double reward" video fails or is unfilled, show a short line such as "No video right now" and remove the button. If an "extra life" video fails, simply end the run. No reward either way.
- **Decide the offer once.** Decide whether to offer the bonus when the Results screen opens, so a resize never changes what the player was offered.

## 4. During the ad: block, mute, pause, resume

**Rules** (source: https://docs.crazygames.com/requirements/ads/, verified 2026-12-13):

- Pause the game and block the UI until `adFinished` or `adError`.
- Mute audio **when `adStarted` fires**, not at request time.
- Unmute and resume afterwards.

The order of events:

| Step | Event                      | What the game does                                                                                |
| ---- | -------------------------- | ------------------------------------------------------------------------------------------------- |
| 1    | The game calls `requestAd` | Block input (touch, mouse and keyboard). Nothing else yet: an unfilled request may answer at once |
| 2    | `adStarted`                | Mute all audio and pause the game loop                                                            |
| 3    | `adFinished` or `adError`  | Resume the game loop. Unmute, unless the platform's `muteAudio` is on. Unblock input              |
| 4    | Only after `adFinished`    | Grant the reward (rewarded ads only)                                                              |

In the kit, `AdService` receives two hooks (wired in `bootGame()`, `src/engine/bootGame.ts`): `onBusy(busy)` turns engine input off and on, and `onPlaying(playing)` sets the audio's platform mute and calls `game.pause()` / `game.resume()`. After any ad, check that music and effects return and that taps work at once, especially on iOS.

## 5. Ad blockers

**Rules** (source: https://docs.crazygames.com/requirements/ads/, verified 2026-12-13):

- The game must work normally with an ad blocker.
- Features that the ad blocker stops need a notice that is **not a popup**.
- A rewarded button must never stay clickable when it would have no effect.

How to detect it:

- `await SDK.ad.hasAdblock()` (source: https://docs.crazygames.com/sdk/video-ads/, verified 2026-12-13). Call it in the background after `init()`, so it never delays the first frame.
- An `adError` with the code `adblock`.
- The SDK script itself may be blocked. Then there is no SDK at all, and the game runs like the demo build (see [04-sdk-integration.md](04-sdk-integration.md#9-the-defensive-wrapper)).

What to show: a short line **in place of** the rewarded button, for example "Video unavailable: ad blocker on" (add it to your game's `src/game/data/strings.ts`). Follow the same pacing as the offer (`AdService.offerBlocked()`), so the notice appears only where the button would have, and never nags. "Keep playing" offers are simply not shown. The recipe has no rewarded button, so it shows no notice; its midgame ad is simply skipped.

## 6. Error codes

The SDK's codes (source: https://docs.crazygames.com/sdk/video-ads/, verified 2026-12-13):

| Code          | Meaning                                              | What the game does                                                                 |
| ------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `adsDisabled` | Ads are off, for example on any game in Basic Launch | Stop all ad requests for the rest of the visit. Hide every rewarded button         |
| `unfilled`    | No ad was available                                  | Carry on. For a rewarded button: "No video available right now", remove the button |
| `adblock`     | An ad blocker stopped the ad                         | Mark ads as blocked. Show the notice from section 5 from now on                    |
| `adCooldown`  | A midgame came too soon (the 3-minute rule)          | Carry on silently                                                                  |
| `other`       | Anything else, including unknown codes               | Carry on                                                                           |

The kit adds three reasons of its own, so the game gets one result type for every case:

| Reason       | Meaning                                                                                |
| ------------ | -------------------------------------------------------------------------------------- |
| `notEnabled` | This build has no ads (the basic build)                                                |
| `noSdk`      | No SDK: the demo build, a blocked script, a failed init, or the `disabled` environment |
| `timeout`    | The SDK never answered the request (the 12 s watchdog)                                 |

**For every one of these: no reward, unblock input, resume.** A thrown exception from `requestAd` is treated as `other`.

## 7. The pattern: pure pacing rules plus one door

```mermaid
flowchart LR
  scenes["Scenes (Play, Results)"] --> ads["AdService: the only door"]
  ads --> policy["adPolicy.ts: pure pacing rules"]
  policy --> numbers["game/data/ads.ts: the numbers"]
  ads --> platform["PlatformService"]
  platform --> sdk[("SDK: requestAd")]
  sim["Economy simulator"] --> policy
```

**`src/core/ads/adPolicy.ts`: pure rules.**

- Plain functions over a small pacing record: when the visit started, when the last ad and the last offers happened, and three flags (a during-run offer was made in this run; an offer was made at this break; a midgame played at this break).
- No engine, no SDK and no clock inside: the caller passes `now`. That makes every rule easy to unit-test, and lets an economy simulator apply exactly the same rules.
- The functions: `canShowMidgame`, `canOfferRewarded` (any offer kind, by its own rules), `startRun`, plus `record…` functions that update the record (`recordOffer`, `recordMidgame`, `recordRewardedWatched`).

```ts
export function canShowMidgame<K extends string>(
  pacing: Readonly<AdPacing<K>>,
  rules: AdRules<K>,
  moment: AdMoment,
): boolean {
  if (pacing.offeredDuringRun) return false; // one ad moment per break
  if (moment.relaxed) return true; // dev only
  const r = rules.midgame;
  return (
    moment.finishedRuns >= r.minTotalRuns &&
    moment.now - pacing.sessionStartAt >= r.minSessionMs &&
    elapsedSince(pacing.lastAdAt, moment.now) >= r.minIntervalMs
  );
}
```

**Your game's `src/game/data/ads.ts` (from the recipe): the numbers.** Every threshold lives here. Change the numbers, not the code. To add an offer, add its name to `RewardedKind` and its rules to `AD_RULES.rewarded`; mark an offer made during play with `duringRun: true` (see the commented example in the file, and section 3).

**`src/core/ads/AdService.ts`: the only door.** Scenes never call `PlatformService` ad methods directly. `AdService`:

- says no to everything in builds without ads;
- checks that the platform has ads available (SDK up, no ad blocker, not `adsDisabled`) and that no request is already open;
- applies the pacing rules;
- blocks input during the request, and pauses and mutes only once the ad starts (section 4);
- returns "rewarded" only for an ad that played to the end;
- records the pacing after each ad and offer;
- never throws: any error becomes "unavailable".

**Dev-only relaxed pacing.** The kit's `AdService` has a `relaxedPacing` flag, switched from the debug menu (`src/engine/debug/DebugMenu.ts`: "Ad pacing: real/relaxed") and by the ad test scripts. It skips the time, run-count and value thresholds so every offer can be tried at once. The one-ad-moment-per-break rule still applies. Keep such a switch in your game: real pacing makes manual ad testing very slow.

## 8. Simulate the economy with ads on

**Rewards change your pacing.** Before shipping rewarded ads, run your economy simulator with the real pacing rules and a player who **accepts every video offered** (an upper bound; assume about 20 s per video). Compare it with the no-ads run.

Reference: a Phaser 3 game built with this kit (December 2026). It was a progression game (target: 2–4 hours to the end). Its run ended when a resource ran out, and its rewarded offer refilled that resource. The simulator caught the problem before any player did:

| Rewarded refill design (accepts every video)                                                        | Time to the end                             | Why                                                                                                                      |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| No ads (baseline)                                                                                   | 2 h 21 min                                  |                                                                                                                          |
| Midgame ads only                                                                                    | 2 h 28 min                                  | Ads only cost time                                                                                                       |
| A 2× reward offer only, once per 20-min session                                                     | 2 h 26 min                                  | Extra coins alone hardly matter                                                                                          |
| **Full refill**, every 4 min                                                                        | **22 min**                                  | The refill continues the run from its furthest point, so the player reaches new content long before their upgrades would |
| 25% refill, once per session                                                                        | 1 h 03 min                                  | Even one push past the player's best compounds                                                                           |
| Second chance: only below 80% of the player's best, 40% refill                                      | 2 h 05 min (10th percentile 1 h 02 min)     | A run cut short plus 40% could still overshoot the best                                                                  |
| **Final:** only at 75% or less of the player's best; refill only the shortfall (≤ 40%); every 6 min | **2 h 09 min** (10th percentile 1 h 49 min) | Brings the player back to about their usual result, never far past it                                                    |

**The rule to keep:** a "keep playing" reward that pushes players past their normal progress can compress a 2–4 hour game into about 20 minutes. Make such rewards **restore**, not **advance**: a second chance after a bad run that brings the player back to their usual result. A reward that pushes past the player's progression frontier pays back for hours and compresses the whole game. Simulate the economy with ads on.

The `extraLife` example in the recipe's `src/game/data/ads.ts` is meant to follow this rule: give back one life, once per run, and leave the rest of the run (its time limit, its rewards) unchanged.

In the kit: there is no game, so there is no economy, no simulator and no balance script. Give your game's economy simulator (see [03-phases.md](03-phases.md), Phase 3) an ads mode that calls the same `adPolicy` functions (for example `npm run balance -- --ads`), and record the result in your balance report.

## 9. Test checklist

**Unit tests** (`npm test`):

- [ ] Every pacing rule, including "one ad moment per break".
- [ ] `AdService` order: block input, then pause and mute on start, then resume, then unblock.
- [ ] No reward on an error, even after the ad started.
- [ ] Nothing is requested in builds without ads.
- [ ] Platform against a fake SDK: error-code mapping (`adsDisabled`, `adblock`, unknown codes, a throwing request), the watchdog, one ad at a time, an ad blocker found at start-up.
- [ ] Your game's simulator (if it has one): rewards are applied only as the rules allow.

**Real SDK, localhost test mode** (`npm run dev:full`, then `node tools/qa/ads-real.mjs` or by hand with relaxed pacing). `ads-real.mjs` checks the midgame ad at the break only. When your game adds rewarded offers, add a run there that clicks one.

- [ ] Ads show the SDK's test overlay text.
- [ ] During the test ad the game is paused, muted and input-blocked. Afterwards play, audio and input come back.
- [ ] The midgame ad appears only at the break (run → results), and then no rewarded offer follows on that break.
- [ ] If your game has a "keep playing" offer: it continues the run, and pays only after the ad.
- [ ] After a "keep playing" offer, neither a midgame ad nor another offer appears at that run's break.
- [ ] `npm run dev:basic`: no ads and no offers appear, even with relaxed pacing.

**Fake SDK, error paths** (`npm run dev:full`, then `node tools/qa/ads-fake.mjs [url] [scenario]`). The ad scenarios and their expected behaviour:

| Scenario                | Expected                                                                                                                                                                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `midgameAtBreak`        | Finish ends the run and the midgame ad plays at the break. During the ad: paused, muted and input blocked. Afterwards all three come back. The SDK calls end with `gameplayStart`, `gameplayStop`, `requestAd:midgame` |
| `adblock`               | No ad request at all. Ads are marked as blocked and unavailable. The run still reaches the Results screen                                                                                                              |
| `adsDisabledForSession` | The first request answers `adsDisabled`. No further ad requests for the visit, no video buttons                                                                                                                        |

When your game adds rewarded offers, add scenarios for them: the offer appears next to an equal "Continue"; after the video the reward is paid once; an unfilled video pays nothing, removes the button and shows a short message; with an ad blocker, the one-line notice shows in place of the button.

**Developer Portal Preview tool, full build only** (after an invitation to Full Launch):

- [ ] No midgame ad before your minimum (kit default: the first 3 runs and 3 minutes). After that, at most one every 3 minutes, and only at the natural break.
- [ ] Each rewarded offer appears only when its rules allow, next to an equal "no thanks" button.
- [ ] The reward is granted only after a complete video. Closing or failing the video gives nothing and shows the short message.
- [ ] With an ad blocker on, the game plays normally, no video buttons appear, and the notice shows instead.
- [ ] After any ad, music and effects come back and taps work immediately (especially on iOS).

## Other engines

Unity, Godot, Construct and GameMaker request ads through CrazyGames' own engine SDKs (check the current docs: https://docs.crazygames.com/sdk/video-ads/). The rules in sections 1–6 are platform rules, so they apply unchanged. The pure-policy pattern works in any language: keep pacing as plain functions over a small record, and keep one service as the only door to ads.
