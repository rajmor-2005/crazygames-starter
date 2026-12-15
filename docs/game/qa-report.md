> **Template:** fill this in during the QA phase, then delete the guidance comments. Playbook: [08-qa.md](playbook/08-qa.md) and [07-performance.md](playbook/07-performance.md).

# QA report: `<GAME TITLE>`

Measured on `<DATE>` against the production builds. Every number can be re-measured with the scripts in `tools/qa/`.

<!-- Write each result as a number with its unit. Mark a row ✅ only when it meets the target. Anything not tested goes under "Open issues", never into a green row. -->

## Summary

| Item                                | Target                                   | Result                              | Status           |
| ----------------------------------- | ---------------------------------------- | ----------------------------------- | ---------------- |
| Build size                          | under 5 MB (`npm run size`)              | `<RAW KB / GZIPPED KB, FILE COUNT>` | `<✅ / ⚠️ / ❌>` |
| First frame on a normal connection  | under 3 s                                | `<MS AT 10 Mbps>`                   | `<STATUS>`       |
| First play within 10 s of page load | under 10 s                               | `<MS>`                              | `<STATUS>`       |
| Actions respond quickly             | under 100 ms                             | `<PLAY → FIRST PLAY FRAME, MS>`     | `<STATUS>`       |
| FPS with a 4× slower CPU            | about 60                                 | `<AVG FPS, 99TH PERCENTILE FRAME>`  | `<STATUS>`       |
| No memory leaks                     | flat over 50+ rounds                     | `<RESULT>`                          | `<STATUS>`       |
| Browsers and devices                | Chrome and Edge pass; phones tested      | `<RESULT>`                          | `<STATUS>`       |
| Orientations, tiny and huge iframes | all render                               | `<RESULT>`                          | `<STATUS>`       |
| Tab switching and backgrounding     | pauses, no fast-forward, saves on hide   | `<RESULT>`                          | `<STATUS>`       |
| Corrupted save                      | recovered or reset, never a crash        | `<RESULT>`                          | `<STATUS>`       |
| First-time vs returning player      | new: no popups; returning: rewards shown | `<RESULT>`                          | `<STATUS>`       |
| All tests green                     | `npm run check` passes                   | `<NUMBER OF UNIT TESTS>`            | `<STATUS>`       |

## Method

<!-- Machine, GPU, browser versions, the automation (Playwright with the installed Edge or Chrome), the throttling profiles, and how many repeats each number is a median of. -->

- **Machine:** `<OS, CPU, GPU>`
- **Browsers:** `<NAMES AND VERSIONS>`
- **Builds:** `<WHICH BUILDS, SERVED HOW>`
- **Throttling:** `<CPU SLOWDOWN; NETWORK PROFILES, for example 10 Mbps / 40 ms and slow 4G 1.6 Mbps / 150 ms>`
- **Repeats:** `<MEDIAN OF N COLD LOADS>`

## Build size

| Build                               | Raw    | Gzipped | Files |
| ----------------------------------- | ------ | ------- | ----- |
| `dist/` (demo, no SDK)              | `<KB>` | `<KB>`  | `<N>` |
| `dist-basic/` (CrazyGames, ads off) | `<KB>` | `<KB>`  | `<N>` |
| `dist-full/` (CrazyGames, ads on)   | `<KB>` | `<KB>`  | `<N>` |

## Startup

<!-- From the timing marks: game:boot, game:textures-start, game:textures-ready, game:first-frame (home screen drawn), game:first-play (first play frame drawn). Times in ms since navigation started. tools/qa/startup.mjs measures them. -->

| Profile                          | `game:boot` | Textures ready | **`game:first-frame`** | PLAY → first play frame | `game:first-play` (PLAY pressed at once) |
| -------------------------------- | ----------- | -------------- | ---------------------- | ----------------------- | ---------------------------------------- |
| Local, no throttling             | `<MS>`      | `<MS>`         | `<MS>`                 | `<MS>`                  | `<MS>`                                   |
| Broadband 10 Mbps, 40 ms         | `<MS>`      | `<MS>`         | `<MS>`                 | `<MS>`                  | `<MS>`                                   |
| Slow 4G 1.6 Mbps, 150 ms, CPU 4× | `<MS>`      | `<MS>`         | `<MS>`                 | `<MS>`                  | `<MS>`                                   |

## Frame rate

<!-- Use scenarios that stress the game: a first round with a fresh save, and a late-game round with everything unlocked (the busiest screen your game has). -->

| Scenario                                       | Avg FPS | Median frame | 95th pct | 99th pct | Frames over 50 ms |
| ---------------------------------------------- | ------- | ------------ | -------- | -------- | ----------------- |
| Desktop 1216×684, first round, CPU 1×          | `<FPS>` | `<MS>`       | `<MS>`   | `<MS>`   | `<N>`             |
| Desktop 1216×684, first round, CPU 4×          | `<FPS>` | `<MS>`       | `<MS>`   | `<MS>`   | `<N>`             |
| Desktop 1216×684, late game, CPU 4×            | `<FPS>` | `<MS>`       | `<MS>`   | `<MS>`   | `<N>`             |
| Phone 390×844 at 2× density, late game, CPU 4× | `<FPS>` | `<MS>`       | `<MS>`   | `<MS>`   | `<N>`             |
| Desktop 1920×1080, late game, CPU 4×           | `<FPS>` | `<MS>`       | `<MS>`   | `<MS>`   | `<N>`             |

## Memory across `<N>` rounds

<!-- Sample after a forced garbage collection. Every count should stay flat; the heap may move a little with no trend. -->

| After round | JS heap | Textures | DOM nodes | Game listeners | Timers |
| ----------- | ------- | -------- | --------- | -------------- | ------ |
| 10          | `<MB>`  | `<N>`    | `<N>`     | `<N>`          | `<N>`  |
| 20          | `<MB>`  | `<N>`    | `<N>`     | `<N>`          | `<N>`  |
| 50          | `<MB>`  | `<N>`    | `<N>`     | `<N>`          | `<N>`  |

## Test matrix

### Browsers (production build, landscape 1216×684)

| Browser        | Version | Renderer           | First frame | PLAY → play | FPS     | Errors / warnings | Progress saved | Result                |
| -------------- | ------- | ------------------ | ----------- | ----------- | ------- | ----------------- | -------------- | --------------------- |
| Google Chrome  | `<VER>` | `<WebGL / Canvas>` | `<S>`       | `<MS>`      | `<FPS>` | `<N / N>`         | `<yes / no>`   | `<✅ / ❌ / not run>` |
| Microsoft Edge | `<VER>` | `<RENDERER>`       | `<S>`       | `<MS>`      | `<FPS>` | `<N / N>`         | `<yes / no>`   | `<RESULT>`            |
| Firefox        | `<VER>` | `<RENDERER>`       | `<S>`       | `<MS>`      | `<FPS>` | `<N / N>`         | `<yes / no>`   | `<RESULT>`            |
| Safari         | `<VER>` | `<RENDERER>`       | `<S>`       | `<MS>`      | `<FPS>` | `<N / N>`         | `<yes / no>`   | `<RESULT>`            |

### Phones

| Device            | Real or emulated    | Orientation              | Start       | Controls    | Sound       | Errors | Result     |
| ----------------- | ------------------- | ------------------------ | ----------- | ----------- | ----------- | ------ | ---------- |
| `<ANDROID PHONE>` | `<real / emulated>` | `<portrait / landscape>` | `<✅ / ❌>` | `<✅ / ❌>` | `<✅ / ❌>` | `<N>`  | `<RESULT>` |
| `<IPHONE>`        | `<real / emulated>` | `<portrait / landscape>` | `<✅ / ❌>` | `<✅ / ❌>` | `<✅ / ❌>` | `<N>`  | `<RESULT>` |

### Window and iframe sizes

<!-- Test inside an <iframe>, as CrazyGames embeds games. Include every size CrazyGames lists as needing to be readable (see playbook/06-layout-and-accessibility.md), plus tiny, huge and portrait sizes. -->

| Group                    | Sizes                                | Result     |
| ------------------------ | ------------------------------------ | ---------- |
| CrazyGames' listed sizes | `<SIZES>`                            | `<RESULT>` |
| Tiny                     | `<for example 320×180, 480×270>`     | `<RESULT>` |
| Huge                     | `<for example 2560×1440, 3840×2160>` | `<RESULT>` |
| Portrait                 | `<for example 360×640, 1080×1920>`   | `<RESULT>` |

### Backgrounding

| Case                 | Expected                                                              | Result     |
| -------------------- | --------------------------------------------------------------------- | ---------- |
| Tab switch mid-round | paused, no fast-forward on return                                     | `<RESULT>` |
| Hide and show        | audio suspended, progress saved on hide                               | `<RESULT>` |
| Long absence         | `<IF THE GAME HAS TIME-BASED REWARDS: CREDITED, WELCOME PANEL SHOWN>` | `<RESULT>` |

### Saves

| Case                                       | Expected                                                      | Result     |
| ------------------------------------------ | ------------------------------------------------------------- | ---------- |
| Main save corrupted, no backup             | fresh game; the broken copy kept; playable                    | `<RESULT>` |
| Main save corrupted, backup intact         | restored from the backup; playable                            | `<RESULT>` |
| Save from a future version                 | loaded best-effort; playable                                  | `<RESULT>` |
| Save from the previous version             | migrated; playable                                            | `<RESULT>` |
| Storage blocked                            | playable; console warning                                     | `<RESULT>` |
| Data module on and off (CrazyGames builds) | on: saves in the Data module; off: falls back to localStorage | `<RESULT>` |

### First-time vs returning player

- **First visit:** `<RESULT: no popups, PLAY ready>`
- **Returning after `<HOURS>`:** `<RESULT: progress kept; what the welcome panel showed, if the game has one>`

### Ads (CrazyGames builds)

- `npm run dev:full` (SDK test mode): `<RESULT>`
- `npm run dev:basic` (ads off): `<RESULT: no video buttons>`
- Fake-SDK error paths: `<RESULT>`

## Fixes made during QA

<!-- One numbered item per fix: the problem, the fix, the measured result. -->

1. `<PROBLEM → FIX → RESULT>`

## Open issues

<!-- Everything not yet tested or not yet fixed. Real phones, Firefox, Safari and a low-end device usually end up here until you test them by hand. -->

- [ ] **Android phone, Chrome:** `<WHAT TO CHECK>`
- [ ] **iPhone, Safari:** sound after the first tap, after switching apps and after locking the screen; both orientations
- [ ] **Desktop Firefox and Safari:** load, play, results, progress (upgrade, unlock or next level), reload and check progress
- [ ] **A low-end device** (an older phone, or a 4 GB ChromeOS device)
- [ ] **CrazyGames Preview tool:** the checks in [10-submission.md](playbook/10-submission.md#step-6-preview-tool-and-qa-checklist)

Known minor items, not blocking:

- `<ITEM>`
