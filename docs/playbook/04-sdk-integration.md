# 04. SDK integration

How a game talks to the CrazyGames HTML5 SDK v3: loading, start-up, gameplay events, mute, saves, and a wrapper that never breaks the game. Ads have their own chapter: [05-ads.md](05-ads.md).

Every CrazyGames rule here was checked against docs.crazygames.com on 2026-12-13. The docs change. Before each submission, re-read the pages below. (In the kit repo, `npm run docs:check` reports which of them changed.)

Examples marked "kit" come from the kit's code and from the game recipe in [12-game-setup.md](12-game-setup.md) (the kit itself has no game): one round of play is a **run**, the scenes are `Home` → `Play` → `Results`, and the run → results moment is **the break**. Your game builds on them.

## Sources

| Short name                       | Page (verified 2026-12-13)                                    |
| -------------------------------- | ------------------------------------------------------------- |
| sdk/intro                        | https://docs.crazygames.com/sdk/intro/                        |
| sdk/game                         | https://docs.crazygames.com/sdk/game/                         |
| sdk/video-ads                    | https://docs.crazygames.com/sdk/video-ads/                    |
| sdk/data                         | https://docs.crazygames.com/sdk/data/                         |
| requirements/intro               | https://docs.crazygames.com/requirements/intro/               |
| requirements/technical           | https://docs.crazygames.com/requirements/technical/           |
| requirements/gameplay            | https://docs.crazygames.com/requirements/gameplay/            |
| requirements/account-integration | https://docs.crazygames.com/requirements/account-integration/ |
| basic-launch-metrics             | https://docs.crazygames.com/resources/basic-launch-metrics/   |

## Do you need the SDK?

| Stage        | SDK                                                                                                                      | Ads                                       | Source (verified 2026-12-13)                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basic Launch | Optional: "No SDK is needed for Basic Launch"                                                                            | Disabled, even when the SDK is integrated | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), [requirements/intro](https://docs.crazygames.com/requirements/intro/)       |
| Full Launch  | Required. "Full Implementation" means SDK gameplay events, ads through the SDK, the Data module, and landing in gameplay | Yes, only through the SDK                 | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/) |

One more rule applies if you add the SDK in Basic Launch: `gameplayStart` must fire when the player reaches gameplay, and the game must run smoothly with ads disabled (no freeze between levels, no rewarded buttons that do nothing) (source: https://docs.crazygames.com/requirements/technical/, verified 2026-12-13).

**The kit's choice: the Basic build includes the SDK, with ads off.** That gives three things from day one:

- progress saved through the Data module, so nothing needs migrating if you are invited to Full Launch;
- the gameplay events CrazyGames uses to measure load and play;
- respect for the site's mute setting.

## 1. Load the script

**Rule.** Add the script tag to `<head>`, before your game code (source: https://docs.crazygames.com/sdk/intro/, verified 2026-12-13):

```html
<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>
```

- **Only in the CrazyGames builds.** Off CrazyGames the SDK runs in its `disabled` environment (see the next section). Your public demo must not load it.
- **Expect it to fail.** An ad blocker or a bad connection can block the script. Then `window.CrazyGames` is `undefined`. The game must still start (see [section 9](#9-the-defensive-wrapper)).
- **It is the only external file.** Load it from the CrazyGames URL above. Everything else ships inside your build, with relative paths.

In the kit: `vite.config.ts` injects the tag into `<head>` only for the `basic` and `full` targets. The target is a compile-time constant (`__GAME_PLATFORM__`), so the demo bundle contains no CrazyGames code at all.

## 2. Initialise, then check the environment

```ts
await window.CrazyGames.SDK.init();
```

**Rule.** `init()` is asynchronous and must finish before any other SDK call (source: https://docs.crazygames.com/sdk/intro/, verified 2026-12-13).

After `init()`, `SDK.environment` tells you where you are:

| Environment     | When                                                                  | What happens                                                                                                                                         | Source (verified 2026-12-13)                        |
| --------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `uninitialized` | Before `init()` finishes                                              | Do not call anything yet                                                                                                                             | [sdk/intro](https://docs.crazygames.com/sdk/intro/) |
| `local`         | On `localhost` or `127.0.0.1`, or with `?useLocalSdk=true` in the URL | The SDK's test mode. Calls are logged to the console. Ads show an overlay text instead of a real ad. The Data module works and stores in the browser | [sdk/intro](https://docs.crazygames.com/sdk/intro/) |
| `crazygames`    | On the CrazyGames site (and its Preview tool)                         | The real thing                                                                                                                                       | [sdk/intro](https://docs.crazygames.com/sdk/intro/) |
| `disabled`      | Anywhere else (your own site, GitHub Pages, other hosts)              | **`init()` waits 7 s, and then every call throws**                                                                                                   | [sdk/intro](https://docs.crazygames.com/sdk/intro/) |

Test flags for `local`: `?muteAudio=true` and `?disableChat=true` force those settings (source: https://docs.crazygames.com/sdk/intro/, verified 2026-12-13). The overlay text ("A rewarded ad would appear here", "A midgame ad would appear here") was observed with SDK v3.8.2. It is not a documented promise.

**What `disabled` means for you:**

- A player on another site would wait 7 s for nothing. So the public demo is a separate build with no SDK script (`npm run build`).
- Treat `disabled` exactly like "no SDK": keep no reference to it, and never call it again.

**Start-up order** (`bootGame()` in `src/engine/bootGame.ts`, which your game's `src/main.ts` calls):

1. Record the `game:boot` timing mark.
2. `await platform.init()`. Do this before loading the save: the Data module only works after `init()`.
3. `platform.loadingStart()`.
4. Create the game's session: its `createSession` builds the save store with `platform.createStore()` and loads the save.
5. Start the engine. The Boot scene builds what the first screen needs.
6. `platform.loadingStop()`, as Boot hands over to Home.

## 3. Loading events

| Call             | When                                                                           | Source (verified 2026-12-13)                      |
| ---------------- | ------------------------------------------------------------------------------ | ------------------------------------------------- |
| `loadingStart()` | Right after `init()`. Optional                                                 | [sdk/game](https://docs.crazygames.com/sdk/game/) |
| `loadingStop()`  | When the first interactive screen is ready (Boot hands over to Home). Optional | [sdk/game](https://docs.crazygames.com/sdk/game/) |

## 4. Gameplay events

**Rules** (source: https://docs.crazygames.com/sdk/game/, verified 2026-12-13):

- `gameplayStart()`: call it when play starts or resumes.
- `gameplayStop()`: call it on every break: menu, level end, pause.
- **Do not call either on focus or visibility changes.** The platform handles those itself.

Exactly when, with the recipe's scenes ([12-game-setup.md](12-game-setup.md)) as the example:

| Moment                                      | Call                                                      | Recipe (12-game-setup.md)                                                                                    |
| ------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| The player starts a run (or a level)        | `gameplayStart()`                                         | PLAY pressed, the Play scene starts                                                                          |
| A pause menu opens / closes                 | `gameplayStop()` / `gameplayStart()`                      | No pause menu. Add the calls if your game has one                                                            |
| A "keep playing" offer appears during play  | `gameplayStop()`. `gameplayStart()` again if play resumes | No such offer. See the `extraLife` example in the recipe's `src/game/data/ads.ts` and [05-ads.md](05-ads.md) |
| The run ends                                | `gameplayStop()`                                          | Finish pressed (or Space or Enter): before the break (any midgame ad) and the Results scene                  |
| Results, shop, menus, collections, settings | Nothing (play is already stopped)                         | Results, Home                                                                                                |
| Tab hidden, window loses focus              | **Nothing**                                               | -                                                                                                            |

- **Send on change only.** Keep one "is play active" state and call the SDK only when it flips. The recipe's Play scene uses its `playing` field: `endRun()` sends `gameplayStop()` only if `playing` was still true, so a second Finish press does nothing.
- **It also defines your "initial download".** With the SDK, CrazyGames measures the initial download up to the first `gameplayStart` (source: https://docs.crazygames.com/requirements/technical/, verified 2026-12-13). Anything loaded after that does not count against the limit.
- **Land in gameplay.** Full Launch asks that new users land directly in gameplay, with at most one click (source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13). The recipe's Home screen has PLAY one tap away.

**Lesson: "First gameplay start: No (automatic)".** The automatic QA check in the Preview tool can show this (Developer Portal, seen 2026-12-13). Nothing is wrong: the checker has simply not seen a `gameplayStart` yet. Fix: press **Relaunch** in the Preview tool, then actually start playing (press PLAY) within the first minute.

## 5. `happytime`

**Rule.** "Use this feature sparingly." There is no need to call it when a level is completed or an item is obtained (source: https://docs.crazygames.com/sdk/game/, verified 2026-12-13).

- Keep it for rare, big moments: a handful per whole game, not per session.
- Good moments: the first time the player reaches a new world, beats the final boss, or finds the rarest kind of item. In a collection game, "only the first find of each top-tier item" came to about 7 calls in a whole game.
- Not on every level, and not on every rare item.
- The recipe does not call it. Call `platform.happyTime()` for your game's few rare, big moments (beating the final level, finishing a collection). Not every new best score or level.

## 6. Progress reporting

`reportGameCompletedPercentage(0–100)` is available for reporting overall progress (source: https://docs.crazygames.com/sdk/game/, verified 2026-12-13).

The pattern:

- Pick one measure that reaches 100 only at the real end: the share of levels cleared, of the collection found, or of all upgrade levels bought.
- Clamp it to 0–100 and round it down.
- It only moves forward. Report it at load and whenever it grows, never twice with the same value.

In the kit: `CrazyGamesPlatform.reportProgress()` clamps and rounds down. The recipe has no progress to report. When your game has some, subscribe to the session in the `onCreate` callback of `bootGame()` (in your `src/main.ts`) and call `platform.reportProgress(…)` with your game's share of completion.

## 7. Mute: `settings.muteAudio`

**Rules** (source: https://docs.crazygames.com/sdk/game/, verified 2026-12-13):

- `SDK.game.settings.muteAudio` **takes priority over your in-game sound toggle**.
- Listen for changes with `SDK.game.addSettingsChangeListener`.
- Respecting it is required for Full Implementation.

The pattern:

```text
effective mute = platform muteAudio OR an ad is playing OR the in-game toggle is off
```

- The in-game buttons can mute, but they can never unmute what the platform muted.
- Read the setting once after `init()`, then follow the listener live, both ways.
- On the submission form, tick "SDK mute support" (Developer Portal, seen 2026-12-13).

In the kit: `platform.muted` and `platform.onMutedChange()` carry the platform mute. `bootGame()` passes it (or "an ad is playing") to `audio.setPlatformMuted()`. `AudioService` (`src/engine/audio/`) applies it on a separate input that the toggles cannot override.

## 8. The Data module (saves)

**Rules** (source: https://docs.crazygames.com/sdk/data/, verified 2026-12-13):

| Fact                                                                                                                                                  | Source (verified 2026-12-13)                                                                      |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `SDK.data.getItem / setItem / removeItem / clear`: a localStorage-like API that takes string values. It is **synchronous** once `init()` has finished | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| Limit: **1 MB**                                                                                                                                       | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| Writes are debounced by about 1 s, sometimes up to 30 s. Syncing is the SDK's job                                                                     | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| Guests are stored locally and synced to the account when they log in                                                                                  | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| The submission form must say **"Yes, using the Data Module"**. Otherwise every call throws **`dataModuleDisabled`**                                   | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| "You need to fully rely on the Data Module save … and avoid relying on local saves." Migrate existing localStorage saves for returning players        | [sdk/data](https://docs.crazygames.com/sdk/data/)                                                 |
| Full Launch with progression: progress must be saved through the Data module (preferred), your own backend, or APS                                    | [requirements/account-integration](https://docs.crazygames.com/requirements/account-integration/) |

**The pattern:**

1. **The Data module is just another key-value store.** Your save system (versioned format, backup slot, migrations) does not change. Only the store under it changes.
2. **Probe once at start.** Call `data.getItem(mainKey)` inside `try/catch`. If it throws (`dataModuleDisabled`), use localStorage for the whole session.
3. **Never mix the two stores.** One session uses exactly one store. On CrazyGames with the module enabled, that is the Data module only.
4. **Copy an existing local save in, once.** If the Data module has no main save but localStorage has one (for example, from an earlier build that saved locally), copy the main and backup keys across. Never delete the local copy.
5. **Save often.** After every important event (end of a run, a purchase), and again on `visibilitychange` (hidden) and `pagehide`.

In the kit: `src/core/save/` builds the save service on top of any `KeyValueStore`, and `CrazyGamesPlatform.createStore()` decides which store to hand it: the Data module, or localStorage, or memory if storage is blocked.

## 9. The defensive wrapper

Two rules for the whole codebase:

- **Game code never calls the SDK.** Scenes talk to `PlatformService`. Only `CrazyGamesPlatform` touches `window.CrazyGames.SDK`.
- **The wrapper never throws into the game.** Every failure falls back to the demo's behaviour: no ads, local saves, the game plays on.

| Failure                               | What the wrapper does                                                                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| SDK script blocked or failed to load  | `window.CrazyGames` is missing: run without the SDK                                                                                           |
| `init()` rejects                      | Log it, run without the SDK                                                                                                                   |
| `init()` hangs                        | Give up after a timeout (20 s in the kit, well above the 7 s `disabled` delay), run without the SDK                                           |
| Environment is `disabled`             | Keep no SDK reference: every call would throw                                                                                                 |
| Any SDK call throws                   | Catch it, log it with a `[crazygames]` prefix, carry on                                                                                       |
| An ad request gets no answer          | A watchdog gives up after 12 s if `adStarted` has not fired. Once an ad has started there is no limit: it ends with `adFinished` or `adError` |
| A second ad request while one is open | Answer "unavailable" at once: one ad at a time                                                                                                |
| `adError` with `adsDisabled`          | Stop requesting ads for the rest of the visit                                                                                                 |
| Ad blocker                            | Check `SDK.ad.hasAdblock()` in the background after `init()`, so it never delays the first frame                                              |

The key part:

```ts
private call(name: string, fn: (sdk: CrazyGamesSdk) => void): void {
  const sdk = this.sdk; // null unless init() succeeded in 'crazygames' or 'local'
  if (!sdk) return;
  try {
    fn(sdk);
  } catch (error) {
    this.log(`${name} failed`, error);
  }
}

gameplayStart(): void {
  this.call('gameplayStart', (sdk) => {
    sdk.game.gameplayStart();
  });
}
```

```mermaid
flowchart LR
  scenes["Scenes"] --> ads["AdService"]
  scenes --> platform["PlatformService"]
  ads --> policy["adPolicy (pure rules)"]
  ads --> platform
  platform -. "build: demo" .-> local["LocalPlatform"]
  platform -. "build: basic / full" .-> cg["CrazyGamesPlatform"]
  cg --> sdk[("CrazyGames SDK v3")]
```

## 10. Other engines

Unity, Godot, Construct and GameMaker use CrazyGames' own engine SDKs, not this script tag. Check the current docs for yours: https://docs.crazygames.com/sdk/intro/. The moments and rules in this chapter stay the same: init first, gameplay start and stop around play, `happytime` sparingly, obey `muteAudio`, save through the Data module, and never let an SDK failure stop the game.

## In the kit

### Files

| File                                      | What it does                                                                                                                                            |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/platform/PlatformService.ts`    | The only platform API the game sees: gameplay events, `happyTime`, progress, ads, platform mute, storage                                                |
| `src/core/platform/LocalPlatform.ts`      | No SDK. Used by `dev`, `build` and the public demo. Never shows ads                                                                                     |
| `src/core/platform/CrazyGamesPlatform.ts` | The defensive SDK v3 wrapper from section 9                                                                                                             |
| `src/core/platform/crazyGamesSdk.ts`      | TypeScript types for the part of SDK v3 the kit uses, typed from the docs                                                                               |
| `src/core/platform/build.ts`              | Reads `__GAME_PLATFORM__` and `__GAME_ADS__` and creates the right platform                                                                             |
| `src/core/save/`                          | `SaveService` over any `KeyValueStore` (the Data module is one)                                                                                         |
| `src/core/ads/AdService.ts`               | The only door to ads: see [05-ads.md](05-ads.md)                                                                                                        |
| `src/engine/bootGame.ts`                  | The start-up wiring every game calls from its `src/main.ts`: init order, loading start, platform mute, pause and mute during ads, save on hide          |
| `vite.config.ts`                          | Build targets, the two constants, and the SDK script tag                                                                                                |
| `tests/`                                  | The platform against a scriptable fake SDK: missing script, init failure and timeout, `disabled`, error codes, watchdog, mute, Data module and fallback |

### Build targets

| Command               | Output        | Platform             | SDK script | Ads | Saves                                    | Use                        |
| --------------------- | ------------- | -------------------- | ---------- | --- | ---------------------------------------- | -------------------------- |
| `npm run build`       | `dist/`       | `LocalPlatform`      | No         | No  | localStorage                             | Public demo (GitHub Pages) |
| `npm run build:basic` | `dist-basic/` | `CrazyGamesPlatform` | Yes        | No  | Data module (falls back to localStorage) | CrazyGames Basic Launch    |
| `npm run build:full`  | `dist-full/`  | `CrazyGamesPlatform` | Yes        | Yes | Data module (falls back to localStorage) | CrazyGames Full Launch     |

`npm run dev`, `dev:basic` and `dev:full` run the same three targets on the dev server. `preview`, `preview:basic` and `preview:full` serve the built folders. Run them in a game's repository: the kit itself has no game to build or show.

### Test with the real SDK in its localhost test mode

Do this in your game's repository (the steps use the recipe's PLAY and Finish buttons).

1. Run `npm run dev:full` and open http://localhost:5173/. On localhost the SDK runs in its `local` environment:
   - every call is logged to the console (`HTML5 SDK …`);
   - ads show an overlay text instead of a real ad;
   - the Data module works, storing data in the browser.
2. Check the console for the event order: `loadingStart` and `loadingStop` at start-up, `gameplayStart` when PLAY is pressed, `gameplayStop` when the run ends (Finish), then the ad (if the pacing allows one). Once your game reports progress, `reportGameCompletedPercentage` shows up too.
3. Add `?muteAudio=true` to test the platform mute.
4. Run `npm run dev:basic` to check the same with ads off: no ads and no ad offers may appear.
5. In the console, `window.__dev.platform.environment` should be `local` (dev builds only).

With the dev server running, `node tools/qa/ads-real.mjs` repeats these checks automatically (see [08-qa.md](08-qa.md)).

### Test the failure paths with a fake SDK

The real SDK cannot be made to fail on demand. `tools/qa/ads-fake.mjs` serves a scriptable fake SDK from the CDN URL instead (a Playwright route), with `npm run dev:full` running:

```bash
node tools/qa/ads-fake.mjs [url] [scenario]
```

The platform scenarios, and the expected result:

| Scenario                                             | Expected result                                                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `sdkBlocked`: SDK script blocked                     | Environment `none`, no ads, saves in localStorage, play works. The only console error is the blocked script |
| `dataModule`: Data module on                         | Saves go only to the Data module; localStorage untouched                                                    |
| `dataModule`: Data module off (`dataModuleDisabled`) | Saves go to localStorage                                                                                    |
| `mute`: platform `muteAudio`                         | Silent at start, followed live both ways; the in-game toggle cannot unmute                                  |
| `adsDisabledForSession`: `adsDisabled` answer        | No further ad requests for the visit, no video buttons                                                      |
| `midgameAtBreak`, `adblock`: ads                     | See [05-ads.md](05-ads.md#9-test-checklist)                                                                 |

### Test on a phone

Off localhost the SDK is `disabled` and waits 7 s. To try a CrazyGames build on a phone, add the documented `?useLocalSdk=true` flag:

```bash
npm run build:basic && npm run preview:basic -- --host
```

Then open the printed Network address with `?useLocalSdk=true` on the phone. If the phone cannot reach the PC, see [08-qa.md](08-qa.md#5-phone-testing).

## SDK-call checklist

| Call                                                   | When                                                                     | Kit location                                                                  |
| ------------------------------------------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `<script src=".../crazygames-sdk-v3.js">`              | In `<head>`, before the game code. Basic and full builds only            | `vite.config.ts`                                                              |
| `SDK.init()`                                           | First, before any other call and before loading the save. With a timeout | `CrazyGamesPlatform.init()`                                                   |
| `SDK.environment`                                      | Right after `init()`. Use the SDK only for `crazygames` and `local`      | `CrazyGamesPlatform.init()`                                                   |
| `game.loadingStart()`                                  | Right after `init()`                                                     | `platform.loadingStart()`, in `bootGame()`                                    |
| `game.loadingStop()`                                   | The first interactive screen is ready                                    | `platform.loadingStop()`, when the recipe's Boot hands over to Home           |
| `game.gameplayStart()`                                 | Play starts or resumes. Never on focus or visibility                     | `platform.gameplayStart()`, from the recipe's Play scene                      |
| `game.gameplayStop()`                                  | Every break: run end, pause, offer, menu                                 | `platform.gameplayStop()`, from the recipe's Play scene                       |
| `game.happytime()`                                     | Rare big moments only                                                    | `platform.happyTime()`                                                        |
| `game.reportGameCompletedPercentage(n)`                | At load, and whenever overall progress grows                             | `platform.reportProgress(n)`                                                  |
| `game.settings.muteAudio`, `addSettingsChangeListener` | Read after `init()`, then follow live                                    | `platform.muted`, `platform.onMutedChange()`, `src/engine/audio/AudioService` |
| `ad.hasAdblock()`                                      | In the background after `init()`, ads builds only                        | `CrazyGamesPlatform.init()`                                                   |
| `ad.requestAd('midgame', callbacks)`                   | Natural breaks only, when the pacing allows                              | `src/core/ads/AdService.ts` (see [05-ads.md](05-ads.md))                      |
| `ad.requestAd('rewarded', callbacks)`                  | Only after the player taps a rewarded button                             | `src/core/ads/AdService.ts`                                                   |
| `data.getItem / setItem / removeItem`                  | Through the save service only                                            | `CrazyGamesPlatform.createStore()`, `src/core/save/`                          |

All SDK calls live in `src/core/platform/CrazyGamesPlatform.ts`. The `platform.…` method names are those of `src/core/platform/PlatformService.ts`. If a name differs in your copy of the kit, that file is the reference.
