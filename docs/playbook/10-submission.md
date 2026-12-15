# 10. Submission: the Developer Portal, step by step

This chapter is the manual part: accounts, forms and uploads in the CrazyGames Developer Portal. Only you can do it. It follows a real Basic Launch submission made with this kit on 2026-12-13.

Track your progress in your game's `docs/submission-checklist.md`.

**Your game's docs.** Paths such as `docs/store-listing.md` are your game's copies of the templates in [docs/game/](../game/). `npm run init-game` makes them.

**Sources.** Some facts come from the docs and carry a docs link. Others come from the Developer Portal forms themselves, as seen on 2026-12-13; the portal is not part of the public docs. Portal forms change, so trust the live form over this chapter when they differ.

## 1. What you need before you start

| Item                                  | Where                                           | How                                                                                      |
| ------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Basic build                           | `dist-basic/` and `release/<GAME_ID>-basic.zip` | `npm run package` (runs `check`, builds both CrazyGames builds, validates and zips them) |
| Full build (later, only when invited) | `dist-full/` and `release/<GAME_ID>-full.zip`   | The same command                                                                         |
| Three covers                          | `store-assets/cover-*.png`                      | [09-store-assets.md](09-store-assets.md)                                                 |
| Two preview videos                    | `store-assets/preview-*.mp4`                    | [09-store-assets.md](09-store-assets.md)                                                 |
| Listing text                          | `docs/store-listing.md`                         | [09-store-assets.md](09-store-assets.md#9-listing-text)                                  |
| A playtest by someone else            | `docs/playtest-guide.md`                        | Section 2 below                                                                          |
| A QA report                           | `docs/qa-report.md`                             | The scripts in `tools/qa/`; see [08-qa.md](08-qa.md)                                     |

## 2. The "Before you submit" checks

Before you submit, the portal shows a list it calls "the most common reasons games don't make it through review" (source: Developer Portal, seen 2026-12-13). Prove each item before you tick it.

| Portal item                                                                                      | How to prove it                                                                                                                                | In the kit                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loads and plays in desktop Chrome within 20 seconds, no errors                                   | Measure the first frame and count console errors in the **Basic build**. Check the console in the Preview tool too.                            | `tools/qa/startup.mjs` (timing marks `game:first-frame`, `game:first-play`), `tools/qa/browsers.mjs`                                                                                                          |
| Tested and works on mobile, or it's marked desktop only                                          | Play on a **real phone**, in portrait and landscape. Emulation covers layout and touch input, but not real GPUs, iOS audio or how touch feels. | `tools/qa/matrix.mjs` for emulation; a real phone through the GitHub Pages demo                                                                                                                               |
| Default language is English                                                                      | All player-facing text is English.                                                                                                             | Your game's `src/game/data/strings.ts` (from [12-game-setup.md](12-game-setup.md)) holds every string                                                                                                         |
| The first minute makes it clear what to do, minimal reading or instructions needed               | Watch a tester who has never seen the game. Explain nothing.                                                                                   | `docs/playtest-guide.md`, part 1                                                                                                                                                                              |
| Someone other than you has tested and played the game start to finish                            | One or two testers. A long game can be shortened with the debug menu.                                                                          | Playtest guide, part 2; `src/engine/debug/DebugMenu.ts`                                                                                                                                                       |
| Not an asset-based template or a 1:1 clone. I own or have the rights to all code, art, and sound | All art and sound generated in code, or CC0 with the licence in `CREDITS.md`. An original name and content.                                    | `CREDITS.md`. The kit holds code and knowledge, not a game or an asset template: build your own game on the recipe's screens, with its own name, art and content, and replace the recipe's placeholder cover. |

**Phone testing tip.** A home router's "client isolation" can block the phone from reaching the PC's dev server. Test through the GitHub Pages demo instead. A phone hotspot is another option: phones don't isolate devices on their own hotspot.

## 3. Step by step

The portal may show the fields in a different order. Section 4 lists every field with its answer.

### Step 1. Create a developer account

Sign up at **developer.crazygames.com**.

### Step 2. Set up payouts

Go to **Account → Billing** and complete steps 1–4 (Tipalti: tax form and payment method).

- A game **cannot be submitted** until this is done, unless you choose the **"hold payments"** option in step 2.
- Basic Launch earns nothing, because ads are off. The setup is still required.
- Payment methods: wire, direct deposit/ACH, eCheck or PayPal. The minimum payout is €100; otherwise payment is monthly.

(source: [docs.crazygames.com/payouts](https://docs.crazygames.com/payouts), verified 2026-12-13)

### Step 3. Check the name

1. Search crazygames.com for your title. Also try close variants: CrazyGames rejects names that are easily confused with another game, and names that are a common identifier (source: [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), [FAQ](https://docs.crazygames.com/faq/), verified 2026-12-13).
2. Write down the date and the result in `docs/store-listing.md`.
3. If the name must change, change only `GAME_TITLE` in `src/config.ts`. Never change `GAME_ID`: the save keys use it, and players would lose their progress. Then re-render the covers.

### Step 4. Create the game and upload the build

1. Run `npm run package`. It runs every check and writes both builds and both zips.
2. In the portal, create a new game. Enter the **Name**. For **Game engine**, choose **"HTML5"**.
3. **Upload files:** drag in the **contents** of `dist-basic/`: `index.html` and the `assets/` folder.
   - Not the `dist-basic` folder itself, so that `index.html` lands at the root.
   - Not the full build. Ads are for Full Launch only.
   - The zip `release/<GAME_ID>-basic.zip` holds the same content, if you need it.

Relative paths are required: "Never use absolute paths" (source: [requirements/technical](https://docs.crazygames.com/requirements/technical/), verified 2026-12-13). The kit's Vite config and `tools/package.ts` take care of this.

**Other engines:** pick your engine if the portal lists it, and follow the build steps in its CrazyGames SDK docs (check the current docs: [sdk/intro](https://docs.crazygames.com/sdk/intro/)).

### Step 5. Save progress and game options

- **Save progress:** choose **"Yes, using the Data Module"**. Without it, the SDK's Data module calls throw `dataModuleDisabled`, and saves stay only in the player's browser (source: [sdk/data](https://docs.crazygames.com/sdk/data/), verified 2026-12-13).
- **Game options:**
  - Tick **mobile support** if the game works on phones.
  - Tick **SDK mute support** if the game follows the platform's mute setting. The kit's `CrazyGamesPlatform` does.
  - Leave **multiplayer** unticked for a single-player game.

### Step 6. Preview tool and QA checklist

Open the portal's **Preview tool**. It is the most realistic test: the only place with the real site settings, accounts and (later) real ads.

Check, for the Basic build:

- [ ] The game loads quickly. The console shows the SDK environment `crazygames` and no errors.
- [ ] Pressing PLAY fires `gameplayStart`. The end of a round fires `gameplayStop`.
- [ ] Progress is kept: play, buy or unlock something, reload. Everything is still there.
- [ ] As a guest, play, then log in: the progress moves to the account. Guests are stored locally and synced on login (source: [sdk/data](https://docs.crazygames.com/sdk/data/), verified 2026-12-13).
- [ ] The site's mute control silences the game at once. The in-game sound button cannot unmute it, because the platform's `muteAudio` setting has priority (source: [sdk/game](https://docs.crazygames.com/sdk/game/), verified 2026-12-13).
- [ ] On phones: both orientations work, and sound starts after the first tap and comes back after switching apps.

The preview tool also has a **QA checklist** to fill in. Answer "Terms/Privacy" with **N/A** if the game has no accounts of its own. Answer the other items honestly. In the submission this chapter follows, all of them were **Yes** (source: Developer Portal, seen 2026-12-13).

Read section 5 if the preview tool reports "First gameplay start: No".

### Step 7. Category and tags

- **Category:** one, from the portal's list (section 4). Choose the main thing the player does.
- **Tags:** at most 5, from the portal's list. Start with the mechanics, then the style. Choose tags that describe the real play, not the theme alone.
- **Example, a simple 2D arcade game where the player collects things:** category Arcade; tags such as Skill, 2D and Collect (all three were in the portal's list on 2026-12-13).

### Step 8. AI tool disclosure

Pick the AI tool you actually used. If you built the game with Claude Code, that is Claude. Be honest; it is a disclosure, not a score.

### Step 9. Description and controls

Paste them from `docs/store-listing.md`. Keep them in English, with no links ([09-store-assets.md](09-store-assets.md#9-listing-text)).

### Step 10. Covers

Upload the three PNGs from `store-assets/`: 1920×1080, 800×1200 and 800×800. Turn on **"Show label zone"** and check that the title stays out of the top-left zone on all three.

### Step 11. Preview videos

Upload `preview-landscape-1920x1080.mp4` and `preview-portrait-1080x1620.mp4`. The portal accepts MP4 or MOV, at most 20 seconds. No audio is needed. The cover must be the opening frame.

### Step 12. Submit

Submit for **Basic Launch**. Then update the status line in `docs/submission-checklist.md`.

## 4. The form answers

Every field of the upload form, what to enter and why (source: Developer Portal upload form, seen 2026-12-13). The last column shows example answers for a game made from the kit. Where the answer depends on your game, it says what your game enters. Write your own answers in `docs/store-listing.md`.

| Field                          | What to enter                                                                                                                                              | Why                                                                                                                                                                                                                        | Example                                                 |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Name                           | The game title, exactly as in `GAME_TITLE`                                                                                                                 | Search CrazyGames first, so it isn't taken or easily confused                                                                                                                                                              | Your game's own title (never the placeholder 'My Game') |
| Game engine                    | "HTML5" for a Phaser or other web-library game                                                                                                             | Phaser is a library, not one of the listed engines                                                                                                                                                                         | HTML5                                                   |
| Upload files                   | The **contents** of `dist-basic/`: `index.html` + `assets/`, dragged in                                                                                    | `index.html` must be at the root. Not the folder, and not the full build. The zip in `release/` is the same content.                                                                                                       | `dist-basic/index.html` and `dist-basic/assets/`        |
| Save progress                  | "Yes, using the Data Module"                                                                                                                               | Otherwise the Data module throws `dataModuleDisabled` and saves stay in the browser only ([sdk/data](https://docs.crazygames.com/sdk/data/), verified 2026-12-13)                                                          | Yes, using the Data Module                              |
| Game options: mobile support   | Tick it if the game is tested on real phones                                                                                                               | Phone players get the game. The mobile homepage also needs an initial download of at most 20 MB ([requirements/technical](https://docs.crazygames.com/requirements/technical/), verified 2026-12-13).                      | Ticked, after real-phone tests                          |
| Game options: SDK mute support | Tick it if the game follows the SDK's `muteAudio` setting                                                                                                  | The site's mute button must work. Respecting `muteAudio` is required for Full Implementation ([sdk/game](https://docs.crazygames.com/sdk/game/), verified 2026-12-13).                                                     | Ticked (`CrazyGamesPlatform` follows it)                |
| Game options: multiplayer      | Leave it unticked for a single-player game                                                                                                                 | Tick it only if the game really has multiplayer                                                                                                                                                                            | Not ticked                                              |
| Category                       | One of: .io, action, adventure, arcade, beauty, board, card, clicker, driving, puzzle, shooting, simulation, sport, strategy, trivia, word                 | The portal's fixed list. Choose the main thing the player does.                                                                                                                                                            | Your game's main activity, for example Arcade           |
| Tags                           | At most 5, from the portal's list                                                                                                                          | They must describe the real game: mechanics first, then style                                                                                                                                                              | Pick from the portal's list; e.g. Skill, 2D             |
| AI tool disclosure             | The tool actually used. Options include ChatGPT, Claude, Gemini, Grok, DeepSeek, GitHub Copilot, Cursor, Lovable, Bolt, Replit, Midjourney, other and none | An honest disclosure                                                                                                                                                                                                       | Claude (built with Claude Code)                         |
| Description and controls       | From `docs/store-listing.md`                                                                                                                               | Required listing text                                                                                                                                                                                                      | The filled-in `docs/store-listing.md`                   |
| Covers                         | Three PNGs: 1920×1080, 800×1200, 800×800                                                                                                                   | Mandatory sizes ([requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/), verified 2026-12-13). Check "Show label zone": measured zones are landscape 41%×21%, square 36%×31%, portrait 42%×11%. | `store-assets/cover-*.png`                              |
| Preview videos                 | MP4 or MOV, at most 20 s: landscape 1920×1080 and portrait 1080×1620. No audio. The cover is the opening frame.                                            | Mandatory, both orientations ([requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/), verified 2026-12-13)                                                                                      | `store-assets/preview-*.mp4`, 16 s each                 |
| QA checklist (Preview tool)    | "Terms/Privacy": N/A for a game without accounts. All others: Yes, when true.                                                                              | The game has no accounts and collects no data of its own                                                                                                                                                                   | N/A, then Yes for the rest                              |

## 5. Two preview-tool messages

### "First gameplay start: No (automatic)"

**What you see.** The preview tool's automatic check says "First gameplay start: No".

**Cause.** The checker had not seen a `gameplayStart` call. The game calls it only when real play starts, not on the home screen.

**Fix.**

1. In the preview tool, press **Relaunch**.
2. Then actually start playing: press your game's start button (in the recipe's screens: PLAY). `gameplayStart` must fire within the first minute.
3. The check then passes. No code change is needed, as long as your game calls `gameplayStart` when the player reaches gameplay (source: [requirements/technical](https://docs.crazygames.com/requirements/technical/), verified 2026-12-13).

### "Invalid JSON"

This was seen once, as a panel message in the preview tool (Developer Portal, seen 2026-12-13). It needed no code change. Treat it as a preview-tool quirk: reload the preview and check again. If it keeps coming back, look in the browser console for errors from your own game.

## 6. After you submit

1. **The QA email.** CrazyGames runs an initial QA check and emails you the result. If QA rejects the game, fix the reasons they give, run `npm run package` again and re-upload the contents of `dist-basic/`.
2. **Basic Launch.** The game goes to a limited audience. Ads are disabled, so there is no SDK revenue, even with the SDK integrated. The launch runs for at least 7 days **and** 500 plays, or 21 days at most. It can be restarted **once**, and only within its first 7 days. Updates can be uploaded at any time and go live quickly. (source: [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), [requirements/intro](https://docs.crazygames.com/requirements/intro/), verified 2026-12-13)
3. **Metrics.** Watch the four metrics: conversion, play time, Day-1 retention and thumbnail CTR. CTR is scored for Basic Launches that start on or after 23 Nov 2026 (source: [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13). See [11-post-launch.md](11-post-launch.md).
4. **The Full Launch invitation.** If every metric meets its benchmark, CrazyGames invites the game to Full Launch. Full Launch needs the Full Implementation: SDK gameplay events, ads through the SDK, the Data module, and new users landing directly in gameplay. The Basic version stays live while you work on it. (source: [docs home](https://docs.crazygames.com/), [resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13)
5. **Switching to the full build.**
   1. Run `npm run package` again.
   2. Upload the contents of `dist-full/` in place of the Basic build. `release/<GAME_ID>-full.zip` holds the same content. It is the same game with ads switched on.
   3. Keep "Save progress: Yes, using the Data Module".
   4. In the Preview tool, also run the full-build checks below.
6. **Re-QA.** Submit for the Full Launch QA review.

**Full build checks** (Preview tool). Each one comes from the ad rules (source: [requirements/ads](https://docs.crazygames.com/requirements/ads/), [sdk/video-ads](https://docs.crazygames.com/sdk/video-ads/), verified 2026-12-13):

- [ ] No midgame ad before a reasonable amount of play. Later, at most one every 3 minutes, only at natural breaks, never on menu, settings or shop buttons.
- [ ] Rewarded offers: the "no thanks" option looks the same as the video option. The reward comes only after a complete video. A failed or closed video gives nothing.
- [ ] During an ad, the game is paused and muted. Afterwards, sound and input come back at once (especially on iOS).
- [ ] With an ad blocker on, the game plays normally and no video buttons stay clickable.

The ad rules, the kit's `AdService` and how to test ads locally are in [05-ads.md](05-ads.md).

## 7. Troubleshooting

| Problem                                                                                              | Likely cause                                                                                                                                                                             | Fix                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The portal won't let you submit                                                                      | Payouts are not set up                                                                                                                                                                   | Finish **Account → Billing**, steps 1–4, or choose "hold payments" in step 2                                                                           |
| "First gameplay start: No (automatic)"                                                               | The checker has not seen `gameplayStart`                                                                                                                                                 | Press **Relaunch**, then really start playing (section 5)                                                                                              |
| "Invalid JSON" panel in the preview                                                                  | A preview-tool quirk                                                                                                                                                                     | Reload and re-check. No code change was needed.                                                                                                        |
| Blank page or missing files in the preview                                                           | The folder was uploaded instead of its contents, or the build has absolute paths                                                                                                         | Upload the contents of `dist-basic/`. `npm run package` rejects absolute paths.                                                                        |
| Progress is lost after a reload on CrazyGames                                                        | "Save progress" is not set to the Data Module, so the module throws `dataModuleDisabled`                                                                                                 | Set "Yes, using the Data Module" and re-test                                                                                                           |
| The site's mute button doesn't silence the game                                                      | The game ignores the SDK's `muteAudio` setting                                                                                                                                           | Listen for settings changes (`addSettingsChangeListener`, [sdk/game](https://docs.crazygames.com/sdk/game/)); the kit's `CrazyGamesPlatform` does this |
| The CrazyGames build waits 7 s and then has no SDK features when tested on your LAN or the demo site | Outside CrazyGames and localhost the SDK environment is `disabled`: init waits 7 s and every call then throws ([sdk/intro](https://docs.crazygames.com/sdk/intro/), verified 2026-12-13) | Test on `localhost`, or add `?useLocalSdk=true` to the URL. The public demo uses the SDK-free build (`npm run build`).                                 |
| The phone can't reach your dev server                                                                | The router isolates Wi-Fi devices ("client isolation")                                                                                                                                   | Use the GitHub Pages demo, or put the PC on the phone's hotspot                                                                                        |
| The title overlaps a label on the cover                                                              | The title is inside the label zone                                                                                                                                                       | Check with `?cover=1&zones=1`, move the title, re-render ([09-store-assets.md](09-store-assets.md#2-the-label-zone))                                   |
| The video is cut short                                                                               | It is longer than 20 s                                                                                                                                                                   | Keep it 15–20 s, including the 1 s cover                                                                                                               |
| The name is rejected                                                                                 | Taken, or easily confused with another game                                                                                                                                              | Change `GAME_TITLE` only, keep `GAME_ID`, re-render the covers and videos                                                                              |
| QA says the game is a template or clone                                                              | Placeholder content or third-party assets left in                                                                                                                                        | Replace all placeholder art, names and text; list every licence in `CREDITS.md`                                                                        |
