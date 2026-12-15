# 02. Choosing an engine

Pick the engine in Phase 1, before you write game code. This page helps you decide, and says how much of the kit you keep with each choice.

## Quick decision

| Your situation                                                                                        | Choose                                       | What you keep from the kit                                                                           |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| A 2D game, and you want the kit's code and tools ready on day one                                     | **Phaser 3** (the kit default)               | Everything                                                                                           |
| A 2D or 3D game in another JavaScript or TypeScript engine (Phaser 4, PixiJS, Three.js, plain canvas) | That engine                                  | `src/core/`, most tools, the playbook and the skill. You rewrite `src/engine/` and adapt the scenes. |
| You already work in Unity, Godot, Construct or GameMaker                                              | That engine, with CrazyGames' own SDK for it | The playbook and the process. Not the kit's TypeScript code.                                         |

Whatever you choose, the CrazyGames rules are the same. See [01-requirements.md](01-requirements.md).

## Phaser 3: the kit default

The kit uses Phaser 3.90, TypeScript and Vite (`"phaser": "^3.90.0"` in `package.json`). The kit's engine glue (`src/engine/`) and the game recipe in [12-game-setup.md](12-game-setup.md) are built on it.

### Why Phaser 3

- **Made for 2D browser games.** It has scenes, cameras (follow, shake, zoom), tweens, particle emitters, pointer and keyboard input, and texture generation from drawing code.
- **Proven on CrazyGames' targets.** Reference: a Phaser 3 game built with this kit (December 2026), measured in its performance phase:
  - build: 1.29 MB, 356 KB gzipped, 2 files;
  - first frame: 0.73 s at 10 Mbps, 3.6 s on slow 4G with a 4× slower CPU;
  - play button → first play frame: 77 ms on desktop;
  - 60 FPS during a full run with a 4× slower CPU, on desktop and on a 390×844 phone viewport at 2× density.
- **Art and audio in code.** You can draw every texture with Phaser graphics at runtime and make every sound with Web Audio. The reference game shipped zero asset files.
- **The kit is ready.** `src/engine/` (`bootGame()`, scaler, scene base, cover-scene base, UI widgets, audio), the QA scripts and the store tools all work with Phaser 3 today.

### The size cost

- **Phaser itself is about 1.2 MB minified.** That was almost all of the reference game's 1.29 MB build.
- That is far below the CrazyGames limits (50 MB initial download, 20 MB for the mobile homepage; source: https://docs.crazygames.com/requirements/technical/, verified 2026-12-13) and inside the kit's 5 MB budget.
- If you need more speed on slow phones: a custom Phaser build without unused systems (physics, tilemaps and so on) could roughly halve the bundle. The reference game did not need it.

### Phaser 3 pitfalls

| Problem or choice                                                                                                                                                                                                         | What works                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A `TileSprite` keeps a canvas as large as the sprite, even in WebGL. A few world-sized background overlays allocated about 128 megapixels (roughly 500 MB of canvas) on every run. Play button → first frame took 750 ms. | One screen-sized overlay that follows the camera and scrolls its texture. Play button → first frame: 77 ms.                                                    |
| All sound is synthesised, so Phaser's audio system is not needed.                                                                                                                                                         | Phaser audio disabled. A Web Audio `AudioService` instead (`src/engine/audio/`).                                                                               |
| Building all textures at boot cost 938 ms on a 4× slower CPU.                                                                                                                                                             | Build what the first screen needs, then the rest in idle time in small slices. Boot textures: 163 ms.                                                          |
| Particles and many objects per run.                                                                                                                                                                                       | Phaser's particle emitters already reuse dead particles. An object pool was measured and not needed (60 FPS, no growth over 60 runs). Measure before you pool. |

### Phaser 4

Phaser 4 is out (4.3 on npm in December 2026). The kit stays on 3.90: its engine glue, tools and measurements are for Phaser 3. Treat Phaser 4 as a port: follow the "Other JavaScript or TypeScript engines" checklist below, and expect API changes.

## Other JavaScript or TypeScript engines

Examples: Phaser 4, PixiJS, Three.js, or plain canvas.

The kit is built so this is possible:

| Folder                                                                     | What to do                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`                                                                | **Keep it.** It is engine-free (ESLint forbids importing Phaser there) and unit-tested: platform and SDK wrapper, saves and migrations, ads and ad pacing, viewport maths, fixed step, seeded random, timing marks, clock. |
| `src/engine/`                                                              | **Replace it.** This is the Phaser 3 glue.                                                                                                                                                                                 |
| Your game's `src/game/scenes/` (from [12-game-setup.md](12-game-setup.md)) | **Adapt it.** Scenes use the engine directly.                                                                                                                                                                              |
| Your game's `src/game/` (data, save schema, session, simulation)           | Keep the engine-free parts.                                                                                                                                                                                                |
| `tools/`                                                                   | Keep. The QA and store scripts use the dev hooks and timing marks below, so keep those working.                                                                                                                            |

### Port checklist

- [ ] **Scaler** (`src/engine/ResponsiveScaler.ts`). Size the canvas to the parent at device resolution, with the DPR capped by `MAX_DEVICE_PIXEL_RATIO` (2). On every resize, call `computeViewport` from `src/core/viewport.ts` and pass the design-unit size to the scenes.
- [ ] **Scene base** (`src/engine/ResponsiveScene.ts`). Re-layout on every viewport change. Remove all listeners when a scene shuts down. Check this with a memory test over 50+ runs.
- [ ] **UI widgets** (`src/engine/ui/`: `Button`, `IconButton`, `text`, `theme`, `toast`, `icons`). Keep tap targets at least 44 CSS px and text readable at the CrazyGames iframe sizes (see 06-layout-and-accessibility.md).
- [ ] **Audio hookup** (`src/engine/audio/`). The synth is Web Audio and does not need Phaser. Rewire it: call `unlock()` from every user gesture (iOS rule T9), suspend while the tab is hidden, follow the platform mute (`PlatformService.onMutedChange`), and turn off the new engine's own audio if you do not use it.
- [ ] **Game loop and pause.** Drive `FixedStepRunner` (`src/core/fixedStep.ts`) from the engine's frame callback. The ad flow must be able to pause the loop and block input.
- [ ] **Cover scene** (`src/engine/CoverSceneBase.ts`). Redraw it in the new engine. The label-zone maths in `src/core/coverLayout.ts` is engine-free: keep using it. Keep `?cover=1`, `&zones=1` and the label-zone check, so `tools/store/assets.mjs` still works.
- [ ] **Start-up and QA hooks** (`src/engine/bootGame.ts`). Rewrite `bootGame()` for the new engine. In dev builds, keep `window.__dev = { game, session, clock, audio, ads, platform, scaler }`, the debug menu, and the flags `?timescale=3` and `?demo=1` (attract mode for `tools/store/videos.mjs`) from `src/engine/debug/devFlags.ts`.
- [ ] **Timing marks.** Keep the User Timing marks from `src/core/perf.ts`: `game:boot`, `game:textures-start`, `game:textures-ready`, `game:first-frame` (home screen drawn), `game:first-play` (first play frame drawn). `tools/qa/startup.mjs` reads them.
- [ ] **Lint rule.** Change the ESLint rule that forbids `phaser` in `src/core/` to forbid the new engine instead.
- [ ] **Size.** Run `npm run size` after the switch. The 5 MB budget still applies.

## Unity, Godot, Construct and GameMaker

These engines have their own CrazyGames SDK or integration. The details change, so **check the current docs** for your engine: https://docs.crazygames.com/

- **The kit's TypeScript code does not apply.** You use the engine's CrazyGames SDK instead of `src/core/platform/`, and the engine's tools instead of the kit's build and QA scripts.
- **The playbook still applies:**
  - the 8 phases and their checkpoints ([03-phases.md](03-phases.md));
  - the four metrics and the pacing targets ([00-overview.md](00-overview.md));
  - every rule in [01-requirements.md](01-requirements.md): size, files, input, iframe sizes, refresh rates, English, originality;
  - the ad rules and pacing (05-ads.md): never during play, equal "continue" buttons, never reward on error, mute only when the ad starts;
  - store assets (09-store-assets.md), submission (10-submission.md), QA (08-qa.md) and post-launch (11-post-launch.md).
- **Build size matters more.** Engine runtimes are usually much larger than a 2D JavaScript library. Check your build against the limits early: ≤ 50 MB initial download, ≤ 20 MB for the mobile homepage, ≤ 1500 files (source: https://docs.crazygames.com/requirements/technical/, verified 2026-12-13).
- **Compression.** sdk/intro says "Only compressed builds (Brotli/Gzip)". The kit reads this as a rule for engine builds such as Unity. Check the current text for your engine: https://docs.crazygames.com/sdk/intro/ (verified 2026-12-13).
- **Upload form.** For a Phaser game the "Game engine" field is "HTML5" (Developer Portal, seen 2026-12-13). For another engine, pick it from the form's list.
- **Keep the rules engine-free where you can.** A balance simulator can run the real game rules only if they do not depend on the engine (see Phase 3 in [03-phases.md](03-phases.md)). The same idea works in C#, GDScript or any other language.

## Comparison

General and relative. Your own game will differ, so measure your build.

| Option                  | Build size                     | Mobile performance                                        | Iteration speed                                  | Fit for "first fun in 10 s"                          |
| ----------------------- | ------------------------------ | --------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| **Phaser 3 + this kit** | Small: about 1.2 MB for Phaser | Good for 2D. Reference game: 60 FPS with a 4× slower CPU. | Fastest here: code, tests and tools are ready    | Reference: first frame in 0.73 s, play one tap later |
| Phaser 4                | Small (measure it)             | Expected to be similar (test it)                          | Fast once the engine glue is ported              | Good                                                 |
| PixiJS                  | Small (mostly a renderer)      | Good for 2D                                               | Medium: you add scenes, tweens and UI yourself   | Good                                                 |
| Three.js                | Medium                         | 3D costs more GPU; test on weak phones                    | Medium                                           | Possible; watch the load time                        |
| Plain canvas            | Smallest                       | Fine for simple scenes                                    | Slow: you build everything                       | Good                                                 |
| Unity                   | Usually large (engine runtime) | Test on phones early                                      | Fast in the editor; slower build and upload loop | Possible; watch size and load time closely           |
| Godot                   | Usually large (engine runtime) | Test on phones early                                      | Fast in the editor; slower build and upload loop | Possible; watch size and load time closely           |
| Construct               | Small to medium                | Good for 2D                                               | Fast in the editor                               | Good                                                 |
| GameMaker               | Medium; depends on the export  | Good for 2D; test on phones                               | Fast in the editor                               | Possible; check the web export                       |
