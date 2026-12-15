# QA scripts

Browser automation behind the test matrix in [docs/playbook/08-qa.md](../../docs/playbook/08-qa.md). They drive an installed **Microsoft Edge** by default; set `QA_BROWSER=chrome` to use Google Chrome. They run headless through `playwright-core` (a dev dependency that brings no browser of its own). Screenshots go to `tools/qa/out/`, which git ignores.

Scripts that need a **dev** build use the dev-only hooks on `window.__dev` (game, session, ads, platform, audio, scaler, clock) to start runs, find buttons by label and read state. Scripts that need a **production** build only use the timing marks (`game:*`, see `src/core/perf.ts`) and `localStorage`.

## Servers

| Server                                                            | Command                                                     | Used by                        |
| ----------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------ |
| Dev build                                                         | `npm run dev` (http://localhost:5173/)                      | `smoke`, `matrix`, store tools |
| Production preview                                                | `npm run build && npm run preview` (http://localhost:4173/) | `startup`, `browsers`          |
| Full Launch dev build (CrazyGames SDK in its localhost test mode) | `npm run dev:full` (http://localhost:5173/)                 | `ads-real`, `ads-fake`         |

Pass another URL as the first argument when a server runs on another port.

## Scripts

| Script                                        | What it checks                                                                                                                                                                                                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node tools/qa/smoke.mjs [devUrl]`            | Home → play → results → home on desktop and a phone: a save is written, no errors. The quickest check after any change.                                                                                                                                                               |
| `node tools/qa/startup.mjs [url] [runs]`      | Cold-load timings (median of `runs`) under three profiles: no throttling; 10 Mbps / 40 ms; slow 4G with a 4× slower CPU. HTML loaded, boot, textures, first frame, PLAY → first play frame, bytes transferred.                                                                        |
| `node tools/qa/browsers.mjs [url]`            | Chrome, Edge, Firefox and WebKit: renderer, first frame, frame rate during play, errors and warnings, save after a run. Firefox and WebKit need `npx playwright-core install firefox webkit` and are reported as failed if they cannot start (Windows Smart App Control blocks them). |
| `node tools/qa/matrix.mjs [devUrl] [section]` | `iframes` (the 10 CrazyGames sizes plus extremes: canvas fills the frame, PLAY inside it), `touch` (emulated phones: tap PLAY, drag to steer), `background` (saved and audio suspended when hidden), `saves` (corrupted main save restored from the backup).                          |
| `node tools/qa/ads-real.mjs [url]`            | The real SDK in its `local` test mode: a midgame ad at the break; a rewarded "+1 life" continues the run; paused and muted while an ad plays.                                                                                                                                         |
| `node tools/qa/ads-fake.mjs [url] [scenario]` | A scriptable fake SDK for the error paths: `doubleCoins`, `extraLife`, `rewardedError`, `adblock`, `mute`, `dataModule`, `sdkBlocked`, `adsDisabledForSession`. Exit code 1 if any scenario fails.                                                                                    |

## For a new game

The scripts find buttons by their **label** (`clickButton(page, 'Home', 'PLAY')`) and scenes by **key**. When you rename scenes or buttons, update the labels here. The ad scripts end a run by setting `sim.time` on the `Play` scene; point them at your game's equivalent.

**Measurement noise.** CPU-throttled runs multiply any background load on the machine. Repeat a run that looks out of line before drawing conclusions.

**Headless frame-rate caps.** A headless browser can be capped below 60 fps by the machine itself (power saving, on battery). On 2026-12-15 an empty page measured 27 fps and the game 30 fps on a laptop that measured 60 fps for a similar game on mains power. Before you blame the game, sample `about:blank` with the same browser (`sampleFrames` in `lib.mjs`), or plug the laptop in.
