<!-- Template: `npm run init-game` wrote this README from docs/game/README.md. Fill in every <PLACEHOLDER>, then delete the guidance comments. Links are relative to the repository root. -->

# `<GAME TITLE>`

`<ONE-LINE PITCH: what the player does, and why it is fun.>`

<!-- Render the screenshots from the game: run `npm run dev`, then `node tools/store/assets.mjs http://localhost:5173/ screenshots`. They go to docs/images/. -->

![Screenshot](docs/images/desktop-play.jpg)

**Play:** [`<GAME TITLE>` in your browser](https://USERNAME.github.io/REPOSITORY/)

<!-- The public demo on GitHub Pages. Replace USERNAME and REPOSITORY. The workflow .github/workflows/deploy-pages.yml publishes it on every push to main. -->

## Features

- `<FEATURE WITH A NUMBER, for example "5 worlds, 60 levels">`
- `<FEATURE>`
- `<FEATURE>`
- Plays on desktop and mobile, with mouse, touch or keyboard
- Progress saves automatically

## Controls

<!-- Name the real keys. Keep this in step with docs/store-listing.md. -->

| Action          | Mouse        | Touch        | Keyboard       |
| --------------- | ------------ | ------------ | -------------- |
| `<MAIN ACTION>` | `<HOW>`      | `<HOW>`      | `<KEYS>`       |
| Start a round   | Click PLAY   | Tap PLAY     | Space or Enter |
| Sound on or off | Sound button | Sound button | M              |

## Tech stack

- Phaser 3, TypeScript (strict) and Vite. Vitest for the unit tests.
- The CrazyGames HTML5 SDK, in the CrazyGames builds only (`npm run build:basic` and `npm run build:full`). The public demo has no SDK.
- `<ART AND AUDIO: GENERATED IN CODE, OR CC0>`

## Commands

| Command                   | What it does                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run dev`             | Dev build at http://localhost:5173/, with the debug menu                                  |
| `npm run check`           | Typecheck, lint, formatting and unit tests                                                |
| `npm run build`           | The public demo in `dist/` (no SDK)                                                       |
| `npm run package`         | Check, build both CrazyGames versions, validate them, write the upload zips in `release/` |
| `npm run size`            | The size of each build against the budget                                                 |
| `node tools/qa/smoke.mjs` | Home → play → results on desktop and a phone, with no errors (needs `npm run dev`)        |

More QA scripts: [tools/qa/README.md](tools/qa/README.md). Design and launch notes: [docs/design.md](docs/design.md).

Built from the CrazyGames Game Kit. A snapshot of its playbook is in [docs/playbook/](docs/playbook/00-overview.md).

## Credits

See [CREDITS.md](CREDITS.md).

## Licence

`<LICENCE: for example "© YEAR YOUR NAME. All rights reserved.", or MIT with a LICENSE file>`
