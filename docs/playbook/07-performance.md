# 07. Performance

Small, fast to start, smooth on weak devices, and stable over a long session. This chapter gives the budgets, how to measure them, and the fixes that mattered in a real game built with this kit.

Numbers marked "Reference" come from that game: a Phaser 3 game built with this kit (December 2026). Use them as a point of comparison, not as targets.

## Sources

| Short name             | Page (verified 2026-12-13)                                  |
| ---------------------- | ----------------------------------------------------------- |
| requirements/technical | https://docs.crazygames.com/requirements/technical/         |
| requirements/gameplay  | https://docs.crazygames.com/requirements/gameplay/          |
| requirements/intro     | https://docs.crazygames.com/requirements/intro/             |
| basic-launch-metrics   | https://docs.crazygames.com/resources/basic-launch-metrics/ |
| sdk/intro              | https://docs.crazygames.com/sdk/intro/                      |

## 1. Budgets

**CrazyGames limits and benchmarks:**

| Item                                                                  | Limit                                                                     | Source (verified 2026-12-13)                                                                                                                         |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Total size                                                            | ≤ 250 MB, or ≤ 50 MB without the SDK                                      | [requirements/technical](https://docs.crazygames.com/requirements/technical/), [requirements/intro](https://docs.crazygames.com/requirements/intro/) |
| Number of files                                                       | ≤ 1500                                                                    | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                                        |
| Initial download                                                      | ≤ 50 MB; **≤ 20 MB to qualify for the mobile homepage**                   | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                                        |
| How "initial download" is measured                                    | With the SDK: up to the first `gameplayStart`. Without it: the total size | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                                        |
| Externally loaded files                                               | Time to gameplay ≤ 20 s                                                   | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                                        |
| Conversion benchmark (top titles: 80%+ of visits reach 1 min of play) | "load in under 10 seconds", "build size below 20 MB"                      | [basic-launch-metrics](https://docs.crazygames.com/resources/basic-launch-metrics/)                                                                  |
| Weak hardware                                                         | Must run smoothly on a **4 GB RAM Chromium OS** device                    | [requirements/technical](https://docs.crazygames.com/requirements/technical/)                                                                        |
| Refresh rates                                                         | Physics consistent across refresh rates (e.g. 144 Hz and 165 Hz)          | [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/)                                                                          |
| Stability                                                             | Loads quickly, runs without errors or crashes                             | [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/)                                                                          |

The Developer Portal's "Before you submit" list also asks that the game loads and plays in desktop Chrome within 20 seconds, with no errors (seen in the portal on 2026-12-13).

**The kit's own targets** (stricter, because load time drives conversion):

| Target                    | Value                                              |
| ------------------------- | -------------------------------------------------- |
| Build size                | **Under 5 MB** in total                            |
| First frame (home screen) | Under 3 s on a normal connection                   |
| Load                      | Under 10 s, even on slow 4G with a slow CPU        |
| First play                | Within 10 s of page load, with no menus in between |
| Input response            | Under 100 ms (PLAY → first play frame)             |
| Frame rate                | **60 fps** during play with a 4× CPU slowdown      |
| Memory                    | Flat across 50+ runs                               |

## 2. Timing marks

The kit records start-up milestones with the standard User Timing API, in **every** build (`src/core/perf.ts`). They cost nothing measurable and record no personal data.

| Mark                  | Recorded when                                             |
| --------------------- | --------------------------------------------------------- |
| `game:boot`           | `bootGame()` starts: the bundle has downloaded and parsed |
| `game:textures-start` | Texture generation starts                                 |
| `game:textures-ready` | Texture generation is done                                |
| `game:first-frame`    | The home screen has been drawn once                       |
| `game:first-play`     | The first play frame has been drawn once                  |

- Each mark is recorded **once** (`markOnce`), and never throws in old browsers or odd embeds.
- Read them in the console: `performance.getEntriesByName('game:first-frame')[0].startTime` (ms since navigation started).
- Derived numbers: texture time = `textures-ready` − `textures-start`; PLAY → first play frame = `first-play` − the time of the key press.

## 3. Measuring start-up: `tools/qa/startup.mjs`

```bash
npm run build && npm run preview      # production preview on http://localhost:4173/
node tools/qa/startup.mjs [url] [runs]  # in a second terminal; default 3 runs per profile
```

- It loads the production build with a **cold cache** every time, waits for `game:first-frame`, presses a key, and waits for `game:first-play`.
- It reports the median of the runs: HTML loaded, bundle running, texture generation, first frame, input → first play frame, and bytes transferred.
- It throttles with the Chrome DevTools Protocol (`Network.emulateNetworkConditions`, `Emulation.setCPUThrottlingRate`).

| Profile                       | Download | Upload   | Round trip | CPU           |
| ----------------------------- | -------- | -------- | ---------- | ------------- |
| Local, no throttling          | -        | -        | -          | 1×            |
| Broadband                     | 10 Mbps  | 5 Mbps   | 40 ms      | 1×            |
| Slow 4G with a slow phone CPU | 1.6 Mbps | 750 kbps | 150 ms     | **4× slower** |

**Measurement noise.** CPU-throttled runs multiply any background load on the machine. Repeat a run that looks out of line before you draw conclusions.

## 4. Nothing to download

The cheapest byte is the one you never send.

- **Procedural art.** Draw everything in code (shapes, gradients, generated textures). No image files.
- **Procedural audio.** Synthesise effects and music with the Web Audio API. No audio files.
- **System fonts.** No font download.

A new game made from the recipe in [12-game-setup.md](12-game-setup.md), before any content: **2 files, about 1.2 MB raw and 320 KB gzipped**, almost all of it Phaser itself. Reference: a full game with all its art and audio drawn in code came to 1.29 MB (356 KB gzipped), and a page load transferred 358 KB. Content made in code adds very little. The CrazyGames builds also load the SDK script from CrazyGames' CDN (about 107 KB), which is not part of the upload.

A custom Phaser build without unused systems (physics, tilemaps) could roughly halve the bundle and save about a second on slow 4G. Neither build above needed it; keep it as a later option.

If you ever add files: they must be CC0 or your own, recorded in `CREDITS.md`.

## 5. Do less before the first frame

Everything done before the home screen delays the first frame. Everything done on the first tap delays the response to PLAY.

**Lazy textures.** Build only what the first screen needs at boot. The recipe's Boot scene builds only the UI icons; that stops being cheap once a game has many textures.

- Build the rest in the background, in short slices (for example 6 ms), once the start screen is up.
- Every scene that shows them first calls an "ensure" function (for example `ensureItemTextures()`), which finishes the job if the player was faster than the background work.
- Reference: building 84 item icons this way cut texture generation at boot from 938 ms to 163 ms on a 4× slower CPU.

**The AudioContext.** Creating a Web Audio context is slow (reference: **186 ms**). Done on the first tap (usually PLAY), it stalled the start of play.

- Create it in **idle time after the first frame** (`requestIdleCallback` with a 1500 ms timeout; Safari lacks it, so fall back to `setTimeout`). It stays suspended.
- Call only `resume()` inside the user gesture (`pointerdown`, `touchend`, `keydown`). iOS requires that an interrupted context is resumed inside a gesture; `visibilitychange` alone is not enough (source: https://docs.crazygames.com/requirements/technical/, verified 2026-12-13).
- Suspend it while the tab is hidden.

In the kit: `AudioService` in `src/engine/audio/`. `prepare()` creates the context in idle time (`bootGame()` calls it after the first frame) and `unlock()` resumes it from every gesture.

**No huge textures when play starts.** See the TileSprite trap below.

Reference, before and after these fixes:

| Metric                                     | Before                  | After                 |
| ------------------------------------------ | ----------------------- | --------------------- |
| First frame, broadband                     | 1,213 ms                | 727 ms                |
| First frame, slow 4G + CPU 4×              | 6,387 ms                | 3,616 ms              |
| Texture generation at boot, CPU 4×         | 938 ms                  | 163 ms                |
| Input → first play frame, desktop          | 753 ms                  | 77 ms                 |
| Input → first play frame, slow 4G + CPU 4× | 3,018 ms                | 442 ms                |
| GPU texture uploads when a run starts      | 128 megapixels (708 ms) | 0.1 megapixels (8 ms) |

## 6. Three Phaser traps

### The TileSprite canvas trap

- **Problem.** In Phaser 3, a `TileSprite` keeps a canvas **as large as the sprite itself**, even in WebGL. Reference: a game with seven world-sized background overlays (8,720 world units wide, up to 3,400 tall) allocated and uploaded about **128 megapixels** every run: roughly 500 MB of canvas memory and 0.7 s of GPU uploads (3 s on a slow CPU).
- **Fix.** Use **one screen-sized overlay** that follows the camera. Lock its pattern to the world by moving the tile position with the camera scroll, and blend its tint where one zone of the world meets the next.
- **Result.** It looked the same (checked by screenshots through a full run) and uploaded 0.1 megapixels.
- **General rule.** No texture or canvas bigger than the screen.

### Ratcheting pop tweens

- **Problem.** A "pop" with a relative scale (`scale: '*=1.25'`) and `yoyo` works once. If a second pop starts while the first is still running (quick pickups), it multiplies the already-enlarged scale, and the object stays enlarged for good. Restarting a squash tween half-way has the same effect.
- **Fix.** Before each pop, kill the running tweens on the targets and reset them to their rest state. For example, for a score counter:

```ts
// Pop from rest every time: restarting a relative tween mid-way would ratchet the size.
this.tweens.killTweensOf(this.scoreText);
this.scoreText.setScale(1);
this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 70, yoyo: true });
```

- The same applies to character reactions: reset the character's body (`killTweensOf`, then scale and position) before every squash.

### Long frames after a hidden tab

A background tab gets almost no frames. On return, one huge frame time arrives. The fixed-step runner in section 8 caps it, so play does not fast-forward.

## 7. Pooling and leaks

**Pool only when a measurement says so.**

- Phaser's particle emitters already reuse dead particles.
- Reference: five emitters per run; 114 entities and 243 display objects per run, built in 24 ms even in the unminified dev build. With 60 fps under a 4× CPU slowdown and no growth over 60 runs, a cross-run object pool would have added complexity for no gain.
- If worlds get denser, the cheap first step is to hide objects far outside the camera.

**No leaks across 50+ runs.**

- On scene shutdown, remove every listener the scene added to long-lived objects (the game, the session, the viewport).
- Kill tweens and timers that a scene owns when it shuts down.
- Destroy textures you generated for one run only.

**How to check.** Play 50+ runs in a row (use `?timescale=3` in a dev build) and sample every 10 runs, after a forced garbage collection: the JS heap, the texture count (`game.textures.getTextureKeys().length`), GPU textures, Phaser's canvas pool, DOM nodes, listeners and timers. Every count must stay flat. The heap may move by a couple of MB with no trend; that is normal.

- The reference game used a script for this, through the dev hooks and the DevTools Protocol (`HeapProfiler.collectGarbage`, `Runtime.getHeapUsage`). The kit does not ship that script. Use `window.__dev` in the console and the DevTools **Memory** panel, or write a small script for your game.

Reference, over 60 runs:

| After run | JS heap | Textures | GPU textures | Canvas pool | DOM nodes | Listeners | Timers |
| --------- | ------- | -------- | ------------ | ----------- | --------- | --------- | ------ |
| 10        | 10.6 MB | 175      | 253          | 176         | 27        | 15        | 3      |
| 60        | 11.9 MB | 175      | 253          | 176         | 27        | 15        | 3      |

## 8. The fixed-step simulation

**Rule.** Physics must be consistent across refresh rates, for example 144 Hz and 165 Hz (source: https://docs.crazygames.com/requirements/gameplay/, verified 2026-12-13).

**Pattern.** Run the game logic in fixed steps, independent of the frame rate (the classic accumulator loop):

```ts
advance(frameSeconds: number, onStep: (dt: number) => void): number {
  this.accumulator += Math.min(Math.max(frameSeconds, 0), this.maxFrame); // maxFrame = 0.25 s
  while (this.accumulator >= this.step - STEP_EPSILON) {
    onStep(this.step);
    this.accumulator -= this.step;
  }
  return Math.max(0, this.accumulator) / this.step; // interpolation factor for rendering
}
```

- The recipe's Play scene uses a step of 1/60 s. Fast-moving physics may need 1/120 s (the reference game used it).
- The **0.25 s cap** stops a burst of hundreds of steps after a long pause. Reference: in a real tab switch of 5.6 s, the run advanced only 0.83 simulated seconds: effectively paused, with no fast-forward on return.
- The small epsilon stops floating-point drift from dropping steps.
- Render with the returned factor for smooth motion between steps.

In the kit: `FixedStepRunner` in `src/core/fixedStep.ts`, unit-tested.

## 9. Measure FPS with a 4× CPU slowdown

**By hand (Chrome or Edge DevTools):**

1. Build and serve production: `npm run build && npm run preview`. Dev builds are slower and not representative.
2. Open DevTools → **Performance**, and set the CPU throttling option to **4× slowdown**.
3. Open the **Rendering** tab (⋮ → More tools → Rendering) and turn on **Frame Rendering Stats** for a live frame-rate meter.
4. Play the heaviest scenario: late in the game, with the most objects, effects and particles on screen. (Tip: inject a late-game save into localStorage before loading the production build.)
5. Record a Performance trace for 10–30 s. Look for long frames and long tasks.

**Scripted:** set `Emulation.setCPUThrottlingRate` to `{ rate: 4 }` over the DevTools Protocol (as `startup.mjs` does for its slow profile) and sample `requestAnimationFrame` deltas during play. Report the average FPS, the median, 95th and 99th percentile frame time, and the number of frames over 50 ms. The kit ships no throttled FPS script for this: write one per scenario for your game. (`browsers.mjs` samples the frame rate during a normal run, without throttling.)

Things to know:

- A throttled **first** run may drop a few frames once, during warm-up (first use of shaders and sounds). Check that they do not repeat in later runs.
- CPU throttling slows the main thread, **not the GPU**. It does not show how a weak phone GPU copes. Test a real low-end device too (CrazyGames requires smooth play on a 4 GB ChromeOS device).

## 10. `npm run size`

```bash
npm run build:basic && npm run size
```

- Reports every build folder it finds (`dist/`, `dist-basic/`, `dist-full/`): each file, raw and gzipped, and the totals.
- **Fails** if a build is over 5 MB or over 1500 files.
- In a game repository, the Pages workflow (`.github/workflows/deploy-pages.yml`) runs it on every push to `main`.
- `npm run package` also validates each CrazyGames zip: `index.html` at the root, relative paths only, no external scripts except the CrazyGames SDK, no source maps or dev-server leftovers, and the file-count and size limits.

## 11. Reference results

The reference game was measured on 2026-12-13, on Windows 11 with integrated AMD graphics, headless Edge and Chrome 159 rendering on the real GPU. Startup figures are medians of 3 cold loads.

| Game                                                           | Build (raw / gzip / files) | First frame, local and 10 Mbps | First play, 10 Mbps, input at once | Slow 4G + CPU 4×  | Input → play frame | FPS, CPU 4× (99th pct frame) | 60-run memory |
| -------------------------------------------------------------- | -------------------------- | ------------------------------ | ---------------------------------- | ----------------- | ------------------ | ---------------------------- | ------------- |
| A new game from the recipe, before content (December 2026)     | about 1.2 MB / 325 KB / 2  | about 0.9–1.6 s                | -                                  | First frame 4.5 s | -                  | -                            | -             |
| Reference: a Phaser 3 game built with this kit (December 2026) | 1.29 MB / 356 KB / 2       | 0.73 s (10 Mbps)               | 0.88 s                             | First play 4.5 s  | 77 ms (desktop)    | ~60 (17 ms)                  | Flat          |

Copy these rows into your game's QA report and add your own row under them.

## Checklist

- [ ] `npm run size` passes for every build.
- [ ] `startup.mjs`: first frame under 3 s on broadband, first play under 10 s on slow 4G with CPU 4×.
- [ ] PLAY → first play frame under 100 ms on desktop.
- [ ] 60 fps in the heaviest scenario with a 4× CPU slowdown.
- [ ] No texture or canvas larger than the screen; no world-sized `TileSprite`.
- [ ] AudioContext created in idle time; only resumed in gestures.
- [ ] Every pop tween kills and resets before it starts.
- [ ] Game logic in fixed steps, with a frame cap.
- [ ] Memory flat over 50+ runs.
- [ ] A real low-end device checked by hand.

## Other engines

Engine builds (Unity, Godot and others) are much bigger than a Phaser bundle, so the size limits in section 1 matter more. The SDK intro page says "Only compressed builds (Brotli/Gzip)": that note refers to engine builds such as Unity and their development builds. Check the current docs for your engine: https://docs.crazygames.com/sdk/intro/. The measuring methods here (timing marks, CPU throttling, memory over many runs) work for any engine that runs in the browser.
