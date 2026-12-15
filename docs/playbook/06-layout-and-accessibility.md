# 06. Layout and accessibility

How to make one layout work in any iframe size and orientation, stay sharp on every screen, and stay readable and tappable on phones.

## Sources

| Short name             | Page (verified 2026-12-13)                          |
| ---------------------- | --------------------------------------------------- |
| requirements/technical | https://docs.crazygames.com/requirements/technical/ |
| requirements/gameplay  | https://docs.crazygames.com/requirements/gameplay/  |
| requirements/quality   | https://docs.crazygames.com/requirements/quality/   |

## 1. The CrazyGames rules

| Rule                                                                                                                                                                                                                | Source (verified 2026-12-13)                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Text and images must be **readable at devicePixelRatio 1** at these iframe sizes: desktop 907×510, 1216×684, 1077×606, 821×462; fullscreen 1366×768, 1920×1080, 1536×864, 1280×720; mobile 800×450; tablet 1080×607 | [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/)   |
| Should be playable in **landscape on desktop**. Portrait games are allowed (shown with bars)                                                                                                                        | [requirements/technical](https://docs.crazygames.com/requirements/technical/) |
| Mobile orientation is **set at submission**, and the site asks users to rotate                                                                                                                                      | [requirements/technical](https://docs.crazygames.com/requirements/technical/) |
| Support **mouse, keyboard and touch** (touch if mobile is supported)                                                                                                                                                | [requirements/technical](https://docs.crazygames.com/requirements/technical/) |
| Do **not** detect mobile through touch APIs (`ontouchstart`, `maxTouchPoints`). Use the SDK's system info if you need device-specific behaviour                                                                     | [requirements/technical](https://docs.crazygames.com/requirements/technical/) |
| `user-select: none` on the body (mobile long-press and double-tap)                                                                                                                                                  | [requirements/technical](https://docs.crazygames.com/requirements/technical/) |
| **No custom in-game fullscreen button.** The platform provides one                                                                                                                                                  | [requirements/gameplay](https://docs.crazygames.com/requirements/gameplay/)   |
| Avoid **Escape** (it exits fullscreen) and **Ctrl/Cmd+W**. Prefer layout-aware key bindings (for example ZQSD on AZERTY)                                                                                            | [requirements/quality](https://docs.crazygames.com/requirements/quality/)     |
| Onboarding: simple and skippable, visuals over text (a recommended guideline)                                                                                                                                       | [requirements/quality](https://docs.crazygames.com/requirements/quality/)     |

A full read of the requirements pages (2026-12-13) found no exact numbers for tap-target size, minimum font size or colour contrast. The numbers in [section 7](#7-accessibility-basics) are the kit's own targets. If you need a platform number, check the current docs: https://docs.crazygames.com/requirements/quality/.

## 2. Any iframe size, any orientation

CrazyGames shows your game in an iframe. Its size changes with the player's window, it can go fullscreen, and phones rotate. So:

- **Never assume an aspect ratio.** The same game must work at 16:9, 9:16, square, and very wide.
- **Lay out from the viewport size only.** Never from "is this a phone?" (see the touch-API rule above). Pick the arrangement from the width, height and orientation.
- **Re-layout on every change.** Each screen has one `layout(viewport)` function that places everything, and it runs again on every resize.
- **Both orientations, one codebase.** Lay out every screen for landscape and portrait. Even if you submit as landscape-only for mobile, desktop windows can still be tall.

## 3. Design units

Scenes never think in device pixels. They lay out in **design units (DU)**, and a camera zoom maps DU to canvas pixels.

| Setting (in `VIEWPORT_OPTIONS`) | Value | What it does                                                                                          |
| ------------------------------- | ----- | ----------------------------------------------------------------------------------------------------- |
| `designShortSide`               | 540   | The short side is 540 DU on roomy screens (desktop iframes, tablets)                                  |
| `compactShortSide`              | 460   | The short side is 460 DU on phones. Fewer units make everything bigger                                |
| `compactBelowCss`               | 420   | At a short side of 420 CSS px or less, use 460 DU                                                     |
| `fullAboveCss`                  | 600   | At 600 CSS px or more, use 540 DU. In between, blend linearly                                         |
| `minLongSide`                   | 820   | The long side is never less than 820 DU, so near-square windows zoom out a little instead of cramping |
| `maxDpr`                        | 2     | Render at most at 2× device pixels. Beyond 2×, phones pay fill rate for little visible gain           |

The long side grows with the aspect ratio. Worked examples (computed with the kit's `computeViewport`):

| Window (CSS px)               | Visible area (DU) | CSS px per DU | 20 DU body text | 58 DU button |
| ----------------------------- | ----------------- | ------------- | --------------- | ------------ |
| 1216×684 desktop iframe       | 960×540           | 1.27          | 25 px           | 73 px        |
| 800×450 (CrazyGames "mobile") | about 841×473     | 0.95          | 19 px           | 55 px        |
| 360×640 phone, portrait       | about 461×820     | 0.78          | 15.6 px         | 45 px        |
| 390×844 phone, portrait       | about 460×995     | 0.85          | 17 px           | 49 px        |
| 800×800 square window         | 820×820           | 0.98          | 19.5 px         | 57 px        |

- Use `cssPerUnit` to check real on-screen sizes: `size in CSS px = size in DU × cssPerUnit`.
- Use system fonts. The kit uses a system font stack (`FONT_FAMILY` in `src/engine/ui/theme.ts`): no font download, no licence question.

In the kit: `src/core/viewport.ts` (engine-free, unit-tested) and `VIEWPORT_OPTIONS` in `src/config.ts`.

## 4. The backing store at device resolution

Render the canvas at **CSS size × DPR** (capped at 2), then display it at its CSS size. Text and vector art then stay crisp on high-DPI phones. Example: a 390×844 phone at DPR 3 gets a 780×1688 backing store (DPR capped to 2).

How the kit does it with Phaser 3 (`src/engine/ResponsiveScaler`):

1. Run Phaser in `Scale.NONE` mode. The kit sizes the canvas itself.
2. On every change, call `game.scale.resize(pixelWidth, pixelHeight)`, **then** `game.scale.setZoom(1 / dpr)`. The order matters: `setZoom` rewrites the canvas CSS size and refreshes the input bounds.
3. Pointer input stays correct, because Phaser maps CSS pixels to canvas pixels with the display scale.
4. Skip the resize when the pixel size and DPR have not changed.
5. Emit a "viewport changed" event. Each scene re-runs its layout.

## 5. Fullscreen and rotation

The platform's fullscreen button, a rotation, an iframe resize and dragging the window to another monitor all change the size or the DPR. Listen to all of them:

| Source                                         | Catches                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `ResizeObserver` on the game container         | iframe resizes, fullscreen, rotation                                                             |
| `window` `resize` and `orientationchange`      | A fallback for the same changes                                                                  |
| `matchMedia('(resolution: <dpr>dppx)')` change | DPR changes (another monitor, browser zoom). Re-arm the query with the new DPR after each change |

Two compatibility traps (the kit's `ResponsiveScaler` handles both):

- **Guard `ResizeObserver`.** Check that it exists before using it.
- **Old Safari.** `MediaQueryList.addEventListener` does not exist before Safari 14 (iOS 13), and a game that used it threw at boot there. Fall back to the legacy `addListener` / `removeListener`.

## 6. Touch, selection and the long-press magnifier

The touch CSS from the game's `index.html` in [12-game-setup.md](12-game-setup.md). Keep it when you change the page:

```css
html,
body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* CrazyGames technical requirement: no text selection / magnifier on mobile. */
  -webkit-user-select: none;
  -moz-user-select: none;
  -ms-user-select: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: none;
  overscroll-behavior: none;
}
#game canvas {
  display: block;
  touch-action: none;
  outline: none;
}
```

| Property                                   | Why                                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `user-select: none` (with prefixes)        | Required: no text selection on long-press or double-tap                                   |
| `-webkit-touch-callout: none`              | No long-press callout or magnifier on iOS                                                 |
| `-webkit-tap-highlight-color: transparent` | No grey flash on every tap                                                                |
| `touch-action: none`                       | The browser does not pan, pinch-zoom or double-tap-zoom, so drags and taps reach the game |
| `overscroll-behavior: none`                | No pull-to-refresh or bounce while dragging                                               |
| `overflow: hidden`                         | No scrollbars when the canvas is resized                                                  |

Also:

- The viewport meta tag: `width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover`.
- Phaser's `disableContextMenu: true`: no right-click or long-press menu over the canvas.

## 7. Accessibility basics

| Item             | Kit target                                                                                       | How the kit meets it                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tap targets      | **At least 44 CSS px** on every screen (a common WCAG/platform guideline, not a CrazyGames rule) | Buttons of 58 DU or more (`MIN_TAP_TARGET_CSS_PX` in `theme.ts`). A unit test checks 58 DU ≥ 44 CSS px on 360 px phones                                                                      |
| Body text        | At least 16 CSS px on every CrazyGames iframe size listed in section 1                           | Body text is 20 DU. A unit test checks every listed size                                                                                                                                     |
| Smallest text    | **No smaller than about 12 CSS px**, even on a 360 px phone                                      | Secondary text is 16 DU or more. A unit test checks 16 DU ≥ 12 CSS px on 360 px phones                                                                                                       |
| Contrast         | Light text on dark backgrounds, with an outline                                                  | Near-white text (`#fffaf0`) with a dark navy outline (`#0b1630`): `UI_COLORS` in `theme.ts`. Game colours chosen for their background                                                        |
| Not colour alone | Important states also differ in shape                                                            | Your game's job: the recipe has no game items. For example, spiky hazards and round coins; item tiers can add detail per tier (a ring, studs, a double ring, rays, rays and stars)           |
| Little reading   | Icons and numbers first. All strings in one file                                                 | The recipe keeps all strings in `src/game/data/strings.ts`, ready for translation. Your game adds wordless hints, for example a `← →` hint on the first run that goes once the player steers |
| Sound control    | Separate music and sound toggles, plus a key                                                     | Two buttons on the recipe's Home screen, and **M** toggles both (`bootGame()`). The platform mute overrides them                                                                             |
| Keyboard         | Keys by physical position (`KeyboardEvent.code`), never Escape                                   | In the recipe, Space or Enter presses the main button on every screen. No Escape. Your game adds its own keys (for example the arrow keys and A/D)                                           |

Check contrast with any contrast checker on a screenshot. Check sizes with the unit tests and the matrix script (section 9).

## 8. Layout lessons

These come from a real game built with this kit. They apply to any game with a HUD, panels or cards.

**HUD overlap on phones.** On narrow phones, a two-digit counter ran into the icon next to it, and a long number readout ran into a progress bar.

- Fix: lay out HUD rows from **measured text widths**. Place the left and right items first, then fit the bar into the space between them.
- Test with the longest values the game can show (big numbers, two-digit counts), not with the values of a fresh save.

**Wrapped text.** When text wraps, its height changes with the screen width. A panel with a fixed height lets wrapped text overlap the buttons below it.

- Fix: take panel heights from the **measured** text height:

```ts
const hint = addText(scene, 0, 124, longText, style, vp).setWordWrapWidth(w - 40);
const buttonY = 124 + hint.height + 24 + 36; // below the wrapped text, whatever its height
const panelHeight = buttonY + 36 + 24;
```

**Cards in tall portrait windows.** Upgrade cards squeezed their level and effect lines together in a 1080×1920 window and on a 390×844 phone. Fix: each card picks one of three layouts (roomy, medium, compact) from the height it really needs.

**Shrinking text to fit breaks the floor.** A long effect line was shrunk to fit its card and fell below 12 px on phones. Fix: shorten the text instead, and unit-test the string.

## 9. How to check

**Unit tests** (`npm test`, the kit's viewport tests):

- [ ] Body text is at least 16 CSS px at every listed CrazyGames iframe size.
- [ ] On 360 px phones, the smallest text is at least 12 CSS px and tap targets are at least 44 CSS px.

**`tools/qa/matrix.mjs`** (needs `npm run dev` in a game made from the kit; see [08-qa.md](08-qa.md#3-qa-scripts)):

- [ ] **iframes:** the game inside an `<iframe>`, as CrazyGames embeds games, at 17 sizes. The canvas must fill the frame, PLAY must be inside it, and there must be no errors. Check by hand that keyboard input works inside the frame after one click.

| Group                       | Sizes                                                                                                                             |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Every size CrazyGames lists | desktop 907×510, 1216×684, 1077×606, 821×462; fullscreen 1366×768, 1920×1080, 1536×864, 1280×720; mobile 800×450; tablet 1080×607 |
| Tiny                        | 320×180, 480×270                                                                                                                  |
| Huge                        | 2560×1440, 3840×2160                                                                                                              |
| Square and portrait         | 600×600, 360×640, 1080×1920                                                                                                       |

- [ ] **touch:** emulated phones in Chromium (390×844 portrait, 844×390 landscape, 360×640): tap PLAY to start, then tap Finish, no errors. When your game has touch controls (for example dragging to steer), add them to the script.

At 320×180 everything should be present and usable, but small. That is below CrazyGames' smallest listed size.

**By hand:**

- [ ] Resize the browser window slowly from wide to tall: nothing overlaps at any step.
- [ ] Use the platform's fullscreen button in the Preview tool, and leave fullscreen again.
- [ ] Drag the window to a monitor with a different DPR: the game stays sharp.
- [ ] On a real phone: rotate during play, long-press the screen (no magnifier, no menu), double-tap (no zoom), drag down (no pull-to-refresh).
- [ ] Every screen at 360×640 and 640×360: no text under 12 CSS px, no tap target under 44 CSS px. (A one-off browser script that measures every text object and tap target on every screen makes this quick.)

## Other engines

Unity, Godot, Construct and GameMaker have their own scaling modes. The goals are the same: no fixed aspect ratio, a backing store at device resolution (with a DPR cap), layout from the real viewport size, and checks at the sizes listed in section 1. The CSS in section 6 belongs in whatever HTML page wraps your engine's build.
