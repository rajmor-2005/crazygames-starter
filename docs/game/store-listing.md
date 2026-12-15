> **Template:** fill this in before you submit, then delete the guidance comments. Playbook: [09-store-assets.md](playbook/09-store-assets.md#9-listing-text) and [10-submission.md](playbook/10-submission.md#4-the-form-answers).

# Store listing (CrazyGames)

<!-- The text and settings for the game page in the Developer Portal. Rules: English is required; no links to other sites, games or stores (requirements/gameplay, verified 2026-12-13). The docs publish no length limits and no tag list: follow the portal's fields and trim to fit. -->

## Title

**`<GAME TITLE>`**

Name check: on `<DATE>`, a search of CrazyGames found `<RESULT>`. Close variants checked: `<VARIANTS>`.

<!-- The title is GAME_TITLE in src/config.ts. If it must change, change only GAME_TITLE, never GAME_ID (the save keys use it), and re-render the covers and videos. -->

## Short description

<!-- One or two sentences: the main action and the goal. -->

> `<SHORT DESCRIPTION>`

## Description

<!-- 1. One bold line with the verbs of the loop.
     2. One short paragraph: what you do, and the goal.
     3. One short paragraph: the loop after a round, and what you spend rewards on or unlock.
     4. A Features list of 5-7 concrete items with numbers.
     5. One short closing line that names the goal. No "Play now". -->

> **`<VERB. VERB. VERB.>`**
>
> `<WHAT YOU DO, AND THE GOAL>`
>
> `<THE LOOP: WHAT HAPPENS AFTER A ROUND, WHAT YOU SPEND REWARDS ON>`
>
> **Features**
>
> - `<FEATURE WITH A NUMBER>`
> - `<FEATURE WITH A NUMBER>`
> - `<FEATURE WITH A NUMBER>`
> - `<FEATURE>`
> - Progress saves automatically
>
> `<CLOSING LINE>`

## Controls

<!-- Group by input. Name the real keys. Don't bind anything to Escape: it exits fullscreen (requirements/quality, verified 2026-12-13). -->

> **`<MAIN ACTION, for example "Move">`**
>
> - Mouse: `<HOW>`
> - Touch: `<HOW>`
> - Keyboard: `<KEYS>`
>
> **Other**
>
> - `<KEY OR TAP>`: start a round
> - Tap or click: `<BUY, CLAIM, OPEN>`
> - M: mute or unmute

## Category and tags

<!-- One category and at most 5 tags, from the portal's own lists (Developer Portal, seen 2026-12-13). Categories: .io, action, adventure, arcade, beauty, board, card, clicker, driving, puzzle, shooting, simulation, sport, strategy, trivia, word. How to choose: the category is the main thing the player does; the tags name the mechanics first, then the style (2D, 3D, pixel) and the mood. Tags must describe what is really in the game. Example, a simple 2D arcade game where the player collects things: Arcade; Skill, 2D, Collect. -->

- **Category:** `<CATEGORY>`
- **Tags (max 5):** `<TAG 1>`, `<TAG 2>`, `<TAG 3>`, `<TAG 4>`, `<TAG 5>`

## Submission settings

<!-- The upload form answers. See the full table in playbook chapter 10, section 4. -->

| Field              | Value                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------- |
| Name               | `<GAME TITLE>`                                                                                                 |
| Game engine        | HTML5 `<or your engine, if the portal lists it>`                                                               |
| Upload files       | The contents of `dist-basic/` (`index.html` + `assets/`). Full Launch only: the contents of `dist-full/`.      |
| Save progress      | Yes, using the Data Module                                                                                     |
| Mobile support     | `<Ticked / Not ticked>`                                                                                        |
| SDK mute support   | `<Ticked / Not ticked>`                                                                                        |
| Multiplayer        | `<Not ticked>`                                                                                                 |
| Orientation        | `<landscape / portrait / both>`                                                                                |
| Languages          | English `<+ OTHERS>`                                                                                           |
| AI tool disclosure | `<THE TOOL ACTUALLY USED>`                                                                                     |
| Covers             | `store-assets/cover-landscape-1920x1080.png`, `cover-portrait-800x1200.png`, `cover-square-800x800.png`        |
| Preview videos     | `store-assets/preview-landscape-1920x1080.mp4`, `preview-portrait-1080x1620.mp4` (`<LENGTH>` s each, no sound) |
| QA checklist       | Terms/Privacy: `<N/A if the game has no accounts>`. Others: `<Yes>`                                            |
