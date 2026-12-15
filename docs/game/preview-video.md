> **Template:** plan the preview videos here before you edit `tools/store/videos.mjs`, then delete the guidance comments. Playbook: [09-store-assets.md](playbook/09-store-assets.md#4-preview-video-rules).

# Preview videos: `<GAME TITLE>`

## Rules (summary)

| Rule        | Value                                                                                                                                                         | Source (verified 2026-12-13)                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Videos      | Two, both mandatory: landscape 1080p 16:9 and portrait 1080p 2:3                                                                                              | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Pixel sizes | 1920×1080 and 1080×1620                                                                                                                                       | Developer Portal upload form, seen 2026-12-13                                     |
| Length      | 15–20 s; longer videos are cut at 20 s                                                                                                                        | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| File size   | At most 50 MB                                                                                                                                                 | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Format      | MP4 or MOV                                                                                                                                                    | Developer Portal upload form, seen 2026-12-13                                     |
| Sound       | None                                                                                                                                                          | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| First frame | The static cover                                                                                                                                              | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |
| Not allowed | Fast-forwarding (cuts are fine), a black screen or logo intro, black bars, the default mouse cursor, promotional text such as "Play now", app or social icons | [requirements/game-covers](https://docs.crazygames.com/requirements/game-covers/) |

## Shot list

<!-- 4-6 shots. The total, including the 1 s cover, must be 15-20 s. Open with the main action right after the cover; end with the reward or the loop closing. Each shot after the cover is a skipUntil(condition) + shoot(seconds) pair in tools/store/videos.mjs. Write the condition from your own scenes and state (window.__dev.game). Times are game time at 30 FPS: every recorded second is a real second of play. -->

| #   | Time      | Length          | Shot                                                                                        | Why                             | Start condition (`skipUntil`)                           |
| --- | --------- | --------------- | ------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| 1   | 0.0–1.0 s | 1 s             | The cover (`cover-landscape-1920x1080.png`; portrait: `cover-video-portrait-1080x1620.png`) | Required opening frame          | none: drawn from the PNG                                |
| 2   | `<TIME>`  | `<S>`           | `<THE MAIN ACTION: THE ROUND STARTS>`                                                       | `<SHOWS THE MAIN VERB AT ONCE>` | `<for example game.scene.isActive('Home')>`             |
| 3   | `<TIME>`  | `<S>`           | `<A SKILL MOMENT>`                                                                          | `<WHY>`                         | `<CONDITION>`                                           |
| 4   | `<TIME>`  | `<S>`           | `<VARIETY OR PROGRESS: A NEW AREA OR LEVEL, A RARE FIND>`                                   | `<WHY>`                         | `<CONDITION>`                                           |
| 5   | `<TIME>`  | `<S>`           | `<THE REWARD: THE RESULTS SCREEN>`                                                          | `<WHY>`                         | `<CONDITION>`                                           |
| 6   | `<TIME>`  | `<S>`           | `<THE LOOP CLOSES: AN UPGRADE, AN UNLOCK, THE NEXT LEVEL>`                                  | `<WHY>`                         | `<CONDITION; A ONE-OFF ACTION IN THE onFrame CALLBACK>` |
|     | **Total** | **`<15-20 S>`** |                                                                                             |                                 |                                                         |

## Demo mode setup

<!-- What ?demo=1 must prepare so nothing covers the hero and nothing blocks the automatic start. Demo mode is dev-only. -->

- Starting save: `<MID-GAME UPGRADES AND CURRENCY>`
- Pre-unlocked content (no first-time banners): `<AREAS OR LEVELS MARKED AS REACHED>`
- Tutorial flags set: `<FLAGS>`
- Popups dismissed: `<WELCOME PANEL, DAILY BONUS>`
- Who plays: `<AUTOPILOT; WHICH BUTTONS PRESS THEMSELVES>`

## Output

| File                                           | Length | Size   | Audio track | First frame is the cover | Checked full screen |
| ---------------------------------------------- | ------ | ------ | ----------- | ------------------------ | ------------------- |
| `store-assets/preview-landscape-1920x1080.mp4` | `<S>`  | `<MB>` | `<none>`    | `<yes / no>`             | `<DATE>`            |
| `store-assets/preview-portrait-1080x1620.mp4`  | `<S>`  | `<MB>` | `<none>`    | `<yes / no>`             | `<DATE>`            |

## Final check

- [ ] Covers rendered first (`node tools/store/assets.mjs http://localhost:5173/ covers`).
- [ ] Both videos rendered (`node tools/store/videos.mjs`) from `http://localhost:5173/`, not a LAN address (WebCodecs needs a secure context).
- [ ] Checked by decoding with mediabunny (`Input` + `CanvasSink`), not by seeking a `<video>` element.
- [ ] 15–20 s each, under 50 MB, no audio track.
- [ ] No cursor, no black frames, no banner over the hero, no text other than the game's own UI.
- [ ] Watched once full screen.
