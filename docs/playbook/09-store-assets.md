# 09. Store assets: covers, preview videos and listing text

Players see the cover before they see the game. The cover decides the thumbnail click-through rate (CTR), one of the four launch metrics. The preview video plays when a player hovers the cover. The listing text explains the game and its controls.

This chapter covers all three. Do it after the game is finished and tested, because the covers and videos are rendered from the game itself.

**What you produce:**

| File                                              | Size      | Uploaded?                                 | Made by                  |
| ------------------------------------------------- | --------- | ----------------------------------------- | ------------------------ |
| `store-assets/cover-landscape-1920x1080.png`      | 1920×1080 | Yes                                       | `tools/store/assets.mjs` |
| `store-assets/cover-portrait-800x1200.png`        | 800×1200  | Yes                                       | `tools/store/assets.mjs` |
| `store-assets/cover-square-800x800.png`           | 800×800   | Yes                                       | `tools/store/assets.mjs` |
| `store-assets/cover-video-portrait-1080x1620.png` | 1080×1620 | No: the first frame of the portrait video | `tools/store/assets.mjs` |
| `store-assets/preview-landscape-1920x1080.mp4`    | 1920×1080 | Yes                                       | `tools/store/videos.mjs` |
| `store-assets/preview-portrait-1080x1620.mp4`     | 1080×1620 | Yes                                       | `tools/store/videos.mjs` |
| `docs/store-listing.md`                           | text      | Copied into the portal form               | You                      |

`docs/store-listing.md` is your game's copy of the template [docs/game/store-listing.md](../game/store-listing.md). `npm run init-game` makes the copy.

The MP4 files are git-ignored (`store-assets/*.mp4` in `.gitignore`). They are large, and you can re-render them at any time.

## 1. Cover rules

Three covers are mandatory. All rules below come from the CrazyGames docs, except where the Source column says otherwise.

| Rule                   | Detail                                                                                              | Source (verified 2026-12-13)                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Three sizes            | Landscape 1920×1080 (16:9), portrait 800×1200 (2:3), square 800×800 (1:1). All three are mandatory. | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Title only             | No text except the game title. No "New", no "Play now", no slogans.                                 | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Stylised title         | Use a stylised font for the title.                                                                  | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| No borders             | No frame or border around the image.                                                                | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| No icons or logos      | No store logos and no icons.                                                                        | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Sharp                  | Not blurry and not pixelated.                                                                       | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Not a plain screenshot | The cover is a composed illustration, not a frame of gameplay.                                      | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Consistent             | The three sizes show the same art and title.                                                        | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Label zone clear       | Keep the title out of the top-left label zone (section 2).                                          | Developer Portal, "Show label zone" preview, seen 2026-12-13                      |
| File format            | PNG files are accepted; the kit renders PNG. The docs give no format or file-size limit.            | Developer Portal upload form, seen 2026-12-13. Check the current form.            |

Two more rules are **kit guidelines, not written CrazyGames rules.** They serve CTR. CTR is scored against "the top 20% of games in Basic Launch in their category" ([resources/basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/), verified 2026-12-13).

- **One focal point.** One thing to look at: the hero, or one glowing treasure. A thumbnail is small, and a busy cover reads as noise.
- **Genre clear at a glance.** A player should guess what they will do from the cover alone: race, shoot, match, catch.

Some practical checks:

- Look at each cover scaled down to thumbnail size before you upload it.
- Use the game's real art. A cover that promises a different game loses players in the first minute, and that hurts conversion.
- Keep strong contrast between the focal point and the background.

**Example: the recipe's cover** (`CoverScene` in [12-game-setup.md](12-game-setup.md), built on `CoverSceneBase` in `src/engine/CoverSceneBase.ts`). The base draws the bold title with a warm gradient and a dark outline. Below it, the recipe draws one glowing circle as a placeholder for the single focal point, on a night sky with a few small, dim stars that add depth without competing with it. A new game replaces the circle with its main character or object, large and centred. The base keeps the layout logic (title placement and `LABEL_ZONES`).

## 2. The label zone

CrazyGames overlays labels such as "NEW" on the top-left corner of a cover. The portal's cover upload has a **"Show label zone"** preview that shows this area. Keep the title, and the focal point, out of it.

Measured from that preview on 2026-12-13, with a small safety margin. The zone starts at the top-left corner:

| Cover               | Zone width       | Zone height       | Zone in pixels |
| ------------------- | ---------------- | ----------------- | -------------- |
| Landscape 1920×1080 | 41% of the width | 21% of the height | 787×227        |
| Square 800×800      | 36%              | 31%               | 288×248        |
| Portrait 800×1200   | 42%              | 11%               | 336×132        |

(source: Developer Portal "Show label zone" preview, measured 2026-12-13. This is not in the docs. Re-check it in the portal on every upload, because the zone can change.)

**In the kit:** `src/core/coverLayout.ts` keeps these fractions in one exported constant, `LABEL_ZONES` (unit-tested). `CoverSceneBase` (`src/engine/CoverSceneBase.ts`) uses its `titleArea()` to place the title outside the zone:

- **Wide covers** (landscape and square): the title is centred in the free strip to the right of the zone, near the top.
- **Portrait:** the title sits just below the zone.

**Check it before you upload:**

1. Run `npm run dev`.
2. Open `http://localhost:5173/?cover=1&zones=1` in a window of the cover's size. You can use the DevTools device toolbar: set 1920×1080, 800×1200 or 800×800 at device pixel ratio 1.
3. The label zone is drawn as a purple box with a white outline. The title must not touch it.
4. Or render check images for all sizes at once: `node tools/store/assets.mjs http://localhost:5173/ covers zones` writes `cover-*-zones.png` (git-ignored) next to the covers.
5. After the upload, confirm with the portal's "Show label zone" preview.

## 3. Covers from the game

Render the covers from a **dev-only cover scene**. This has four advantages:

- The cover uses the game's real art, so it matches what players find.
- The images come out at exactly the required pixel sizes.
- The three sizes stay consistent, because one scene lays out all of them.
- After any change to the art or the title, a new set takes seconds.

**How it works:**

1. `?cover=1` loads your game's cover scene with a dynamic import (the `coverScene` option of `bootGame()`). The flag works in dev builds only, so production and CrazyGames builds never contain the scene.
2. The scene paints the cover at the window's size, with the game's own textures and drawing code. It picks a layout from the aspect ratio: landscape, square or portrait.
3. The scene freezes its clock and pauses all tweens, so a blink or an animation is never caught half-way.
4. `tools/store/assets.mjs` opens a headless browser once per size. The viewport is exactly the cover size, with `deviceScaleFactor: 1`, so one CSS pixel is one image pixel.
5. It waits until the Cover scene is active, waits 800 ms more, then saves a screenshot to `store-assets/cover-<name>-<width>x<height>.png`.

**Commands:**

```bash
npm run dev
# in a second terminal:
node tools/store/assets.mjs http://localhost:5173/ covers
```

Run it without `covers` to render your game's README screenshots too (into `docs/images/`), or with `screenshots` for only those.

The script uses Playwright with the **installed** Edge or Chrome. On Windows, Smart App Control can block Playwright's own downloaded browsers, so don't rely on them.

**Designing the cover scene for a new game:**

1. Start from the recipe's `CoverScene`, a subclass of `CoverSceneBase`. Draw the setting in `drawBackground()` and the focal point in `drawHero()`. The base keeps the title placement and the `LABEL_ZONES` logic; override `titleStyle()` to change the title colours.
2. Choose the focal point: your most attractive object, such as the hero mid-action or the rarest item.
3. The base places the title first, outside the label zone. `drawHero()` gets the area below it: place everything else there or around it.
4. Let the background show the setting and the genre.
5. Add a few small details, dimmed (lower alpha) and away from the focal point.
6. Darken the edges with a vignette, so the eye goes to the centre.
7. Use a fixed seed for any randomness (the kit has `src/core/random.ts`), so every render is identical.
8. Check with `&zones=1`, then render.

**Other engines (Unity, Godot, Construct, GameMaker):** the same idea works. Make a debug-only scene that draws the cover at the window size. Then capture it at the exact pixel size: with the engine's own screenshot feature, or by running this script against the engine's web build. Or paint the covers in an image editor from the game's own art.

## 4. Preview video rules

CrazyGames plays a short, muted preview when players hover the cover.

| Rule            | Detail                                                                                                                         | Source (verified 2026-12-13)                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Two videos      | Landscape 1080p 16:9 **and** portrait 1080p 2:3. Both are mandatory.                                                           | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |
| Pixel sizes     | Landscape 1920×1080. Portrait 1080×1620.                                                                                       | The docs say "1080p" ([requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)); the exact pixel sizes are from the Developer Portal upload form, seen 2026-12-13 |
| Length          | 15–20 s. Longer videos are cut at 20 s. The portal form says "max 20 seconds".                                                 | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/); Developer Portal upload form, seen 2026-12-13                                                           |
| File size       | At most 50 MB.                                                                                                                 | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |
| Format          | MP4 or MOV.                                                                                                                    | Developer Portal upload form, seen 2026-12-13                                                                                                                                              |
| Sound           | No sound.                                                                                                                      | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |
| Opening frame   | The static cover is the first frame.                                                                                           | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |
| No fast-forward | No sped-up footage. Real-time clips joined by cuts are fine.                                                                   | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |
| Not allowed     | A black screen or logo intro; black bars; the default mouse cursor; "Play now" or other promotional text; app or social icons. | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/)                                                                                                          |

**What a good video shows** (kit guideline): the main action within the first seconds after the cover, a moment of skill, some variety or progress, the reward, and the loop closing (for example an upgrade, an unlock or the next level).

**The default shot list** (16 s at 30 FPS), as it ships in `tools/store/videos.mjs`. It is written for the recipe's screens. A new game edits it (section 7):

| #   | Shot                                                                                          | Length |
| --- | --------------------------------------------------------------------------------------------- | ------ |
| 1   | The cover                                                                                     | 1 s    |
| 2   | Home: PLAY presses itself, and the run starts                                                 | 5 s    |
| 3   | Later in the run (the empty Play screen and its timer). In your game: the best moment of play | 4 s    |
| 4   | Results: "Run over" and the run count                                                         | 2.5 s  |
| 5   | Back home, ready for the next run                                                             | 3.5 s  |

## 5. How `tools/store/videos.mjs` works

**Commands:**

```bash
npm run dev
# in a second terminal, after rendering the covers (the videos start with them):
node tools/store/videos.mjs
# or only one of the two:
node tools/store/videos.mjs http://localhost:5173/ portrait
```

The script reads `cover-landscape-1920x1080.png` and `cover-video-portrait-1080x1620.png` from `store-assets/`. Render the covers first.

**What it does, step by step:**

1. For each video, it opens a headless browser page at the exact video size, with `deviceScaleFactor: 1`, on `http://localhost:5173/?demo=1`. In demo mode (attract mode) the game presses its own buttons: the recipe's screens press PLAY after 1.2 s, Finish after 8 s of play and Continue after 3 s on Results. Your game should also play itself (an autopilot).
2. It waits for the first scene, then runs a recording function inside the page. The page reaches the game through the dev hook `window.__dev.game`.
3. It **stops Phaser's loop** with `game.loop.stop()`. From now on, game time moves only when the script steps it.
4. For every frame it calls `game.step(time, 1000 / 30)`, with `time` advanced by 1000/30 ms each time. Then it copies the WebGL canvas into a 2D canvas in the same task, while the WebGL frame is still there.
5. That copy is one video frame, stamped at `frame / 30` seconds. So 30 recorded frames are exactly 1 s of game time, however slow the PC is. Recording is not real time: a slow PC just takes longer.
6. Two helpers build the shot list:
   - `shoot(seconds)` steps the game and records every frame.
   - `skipUntil(condition, maxSeconds)` steps the game **without** recording, until the condition is true. The skipped time happens off camera, so the result is a **cut, not fast-forward**. No recorded frame ever shows sped-up motion.
7. The first 30 frames are the cover PNG, so the video opens on the cover for 1 s.
8. Frames are encoded **in the browser** with WebCodecs (H.264, 8 Mbps) and muxed into an MP4 by **mediabunny**. No audio track is added, so the file has no sound.
9. The MP4 goes back to Node in 2 MB base64 pieces through `page.exposeFunction`. Node writes `store-assets/preview-<name>-<width>x<height>.mp4` and prints the length, the frame count, the size and any page errors.

The stepping, in short:

```js
game.loop.stop(); // from here on, game time only moves when we step it
const dt = 1000 / fps;
let time = performance.now();
const step = () => {
  time += dt;
  game.step(time, dt);
};
```

**Reference: a Phaser 3 game built with this kit (December 2026).** Two videos of 16.8 s each (504 frames), H.264 MP4, no audio track, about 15 MB each, both opening on the cover. That is far below the 50 MB limit.

**Licences.** mediabunny is MPL-2.0 and Playwright (`playwright-core`) is Apache-2.0. Both are dev dependencies only and never ship in the game. List them in `CREDITS.md` anyway, as tools.

The page loads mediabunny from `/node_modules/mediabunny/dist/bundles/mediabunny.min.mjs`, which the Vite dev server serves. This is one reason the script needs `npm run dev`.

**Other engines:** you usually can't step an engine's loop from the page like this. Record with OBS instead (section 8), at normal speed.

## 6. Gotchas

| Problem                                                                          | Cause                                                                                                                                                                                                                             | Fix                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `VideoEncoder` (WebCodecs) is undefined, so encoding fails                       | WebCodecs exists only in a **secure context**: `localhost` or `https`. A LAN address such as `http://192.168.1.20:5173/` (from `npm run dev -- --host`) is not secure.                                                            | Record against `http://localhost:5173/`.                                                                                                                                                                                                                                                                                       |
| The skip never finishes: "never reached: …", or the game stops at a scene change | A synchronous `for` loop of `game.step()` never yields. Promise callbacks never run, so game code that awaits something never continues. For example, the recipe's Play → Results hand-over awaits the ad break, even with no ad. | Yield after every step in the skip loop with `await null`. The recording loop already yields at each `await source.add(...)`.                                                                                                                                                                                                  |
| A "new area" banner, a tutorial hint or a welcome panel covers the hero          | First-time content shows banners, tutorial hints and welcome panels. They also block the automatic start.                                                                                                                         | In demo mode, **pre-unlock the content** before the first frame: mark areas or levels as reached, mark tutorials as done, dismiss welcome panels. The recipe has nothing to pre-unlock. In your game, check `DEV_DEMO` (`src/engine/debug/devFlags.ts`) in `createSession` in `src/main.ts`, and set up a mid-game save there. |
| Checking frames with a `<video>` element shows old frames                        | `<video>` seeking in headless Edge showed **stale frames**, so a good video looked broken.                                                                                                                                        | Verify by **decoding** with mediabunny: `Input` + `CanvasSink`. When you give `CanvasSink` both `width` and `height`, you must also give `fit: 'fill'`.                                                                                                                                                                        |

**Verifying a video.** This sketch runs inside a `localhost` page of the dev server (for WebCodecs and the module path). `blob` is the MP4 file, for example served to the page with Playwright's `page.route`:

```js
const mb = await import('/node_modules/mediabunny/dist/bundles/mediabunny.min.mjs');
const input = new mb.Input({ source: new mb.BlobSource(blob), formats: mb.ALL_FORMATS });
const track = await input.getPrimaryVideoTrack();
const duration = await input.computeDuration(); // must be 15-20 s
const audioTracks = (await input.getAudioTracks()).length; // must be 0
const sink = new mb.CanvasSink(track, { width: 480, height: 270, fit: 'fill' });
const first = await sink.getCanvas(0); // first.canvas must show the cover
```

Draw a few frames (0 s, 2 s, 6 s, 12 s and so on) side by side into one contact sheet and look at it. In the kit, `node tools/store/contact-sheet.mjs store-assets/<video>.mp4 [devUrl]` does exactly this: it decodes 12 evenly spaced frames and saves `<video>-contact-sheet.png` next to the video. Check the cover first, then no black frames, no cursor, and no banner over the hero.

## 7. Editing the shot list for a new game

1. **Plan 4–6 shots** in your game's `docs/preview-video.md` (template: [docs/game/preview-video.md](../game/preview-video.md)). The total with the 1 s cover must be 15–20 s. Start with the main action, end with the reward or the loop closing.
2. **Make demo mode interesting.** `?demo=1` should start from a mid-game save, with content pre-unlocked, tutorials marked done and no popups. Your game's autopilot plays, and the buttons press themselves (the recipe's screens already press PLAY, Finish and Continue). Demo mode is dev-only; production builds ignore the flag.
3. **Edit the shot list** in `tools/store/videos.mjs`, between the `// ---- SHOT LIST` and `// ---- END OF SHOT LIST ----` markers inside `record()`. Each shot is a pair: skip off camera to the moment, then record it. The helpers `active(key)` (is this scene running?) and `scene(key)` (the scene object) read the game:

   ```js
   await skipUntil(() => active('Play') && scene('Play').elapsed >= 4, 60, 'mid-run');
   await shoot(4);
   ```

   Write each condition from your own scenes and state: a scene key, a timer, a score, a level number.

4. **One-off actions** go in the frame callback, for example `shoot(1.5, (i) => { if (i === 6) scene('Play').endRun(); })` with the recipe's screens, or a purchase method of your game's shop scene. Call the scene's own method, so the action shows its normal feedback (sparkles, counters).
5. **Keep the cover names** in the script's `VIDEOS` list in step with `tools/store/assets.mjs`.
6. **Render and check:** covers first, then the videos. Check the length, the size (under 50 MB), no audio track and the first frame. Use the contact sheet from section 6.
7. **Watch both videos full screen once** before you upload.

## 8. Manual fallback: recording with OBS

Use this when the script does not fit your game or engine. OBS Studio is free.

**Set up the recording:**

1. Run `npm run dev`.
2. In OBS, add a **Browser** source with URL `http://localhost:5173/?demo=1`.
   - Landscape: width 1920, height 1080. In Settings → Video, set the canvas and output resolution to 1920×1080 and 60 FPS.
   - Portrait: a second scene or profile at 1080×1620, with the canvas and output also at 1080×1620.
   - A Browser source renders the page at exactly that size, with no cursor and no browser window around it.
3. In Settings → Output, choose MP4 (or MKV, then remux to MP4), the x264 or hardware encoder, and "High Quality".
4. In Settings → Audio, mute the desktop audio and the microphone, so the file has no sound.
5. Refresh the Browser source to start a fresh run. Record 60–90 s: one full round, its results and the start of the next.
6. To click in the game during the recording, right-click the source and choose **Interact**.

**Edit it.** Clipchamp is built into Windows 11. iMovie also works. HandBrake can re-encode a file that is too large.

1. Create a 1920×1080 project (portrait: 1080×1620).
2. Put the cover PNG first, for 1 s.
3. Cut the recording into your shots at **normal speed**. Cuts are allowed; speed-ups are not.
4. Remove or mute the audio track.
5. Export at 1080p as MP4. Check that it is 15–20 s and under 50 MB.
6. Watch it once full screen. Check that there is no cursor, no black frame at the start and no text other than the game's own UI.

## 9. Listing text

The portal asks for a game description and controls, plus a category and tags. The docs ask for "a game description and controls" ([requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/), [requirements/intro](https://docs.crazygames.com/requirements/intro/), verified 2026-12-13). The docs publish no length limits and no tag list, so follow the portal's fields.

Rules for all listing text:

- **English is required** ([requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13).
- **No links** to other sites, games or stores. No cross-promotion ([requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/), verified 2026-12-13).
- Describe only what is really in the game.

**Description.** How to write it:

1. One bold line with the verbs of the loop, for example "Catch. Dodge. Upgrade. Beat your best."
2. One short paragraph: what you do, and the goal.
3. One short paragraph: the loop. What happens after a round, and what you spend rewards on or unlock.
4. A **Features** list of 5–7 concrete items with numbers, for example "5 worlds", "60 levels", "8 upgrades".
5. One short closing line that names the goal. No "Play now".

Also write a **short description** of one or two sentences, for any field that needs it.

**Controls.** Group them by input: mouse, touch, keyboard. Then list the other actions (start, buy, mute). Name the real keys, such as "A / D or ← / →". Don't bind anything to Escape, because Escape exits fullscreen ([requirements/quality](https://docs.crazygames.com/requirements/quality/), verified 2026-12-13).

**Category and tags.** Pick **one category** and **at most 5 tags**, all from the portal's own lists (Developer Portal upload form, seen 2026-12-13). The lists are in [10-submission.md](10-submission.md#4-the-form-answers). How to choose:

- **Category:** the main thing the player does, in the word a player would browse for.
- **Tags:** first the mechanics (what the player does), then the style (2D, 3D, pixel) and the mood. Describe the play, not the theme alone. Use only tags that are true for the game.
- **Example, a simple 2D arcade game where the player collects things:** category Arcade; tags such as Skill, 2D and Collect (all three were in the portal's list on 2026-12-13).

**Template:** fill in your game's `docs/store-listing.md` (template: [docs/game/store-listing.md](../game/store-listing.md)). It holds the title and name check, both descriptions, controls, category, tags and the submission settings.
