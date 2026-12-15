# AGENTS.md: instructions for AI coding agents

<GAME TITLE> is an HTML5 game for CrazyGames, created from the CrazyGames Game Kit <KIT VERSION> on <DATE> (https://github.com/rajmor-2005/crazygames-starter). Any AI agent (Claude, Codex, Cursor, Copilot, Gemini…) working here follows this file. The user should not have to explain the CrazyGames rules or the process again.

## Where the knowledge is

- **CrazyGames rules, process and pitfalls:** the kit's **live** playbook.
  - In Claude Code: the `/crazygames-game` skill (`~/.claude/skills/crazygames-game/reference/playbook/`).
  - Otherwise: the kit repository.

  `docs/playbook/` here is a snapshot from <DATE>. If they differ, the live playbook wins, and the live CrazyGames docs win over both: say so, and cite the page.

- **Start with:** `docs/playbook/01-requirements.md` (hard rules), `03-phases.md` (process), `lessons-learned.md` (pitfalls) and `10-submission.md` (the portal form, field by field).
- **This game's own documents:** `docs/design.md`, `docs/store-listing.md`, `docs/submission-checklist.md`, `docs/qa-report.md`, `docs/playtest-guide.md`, `docs/preview-video.md`.

## Hard rules

- **Never add** third-party ads, tracking, analytics, external links or an external login. The CrazyGames SDK is the only SDK, and only in the CrazyGames builds.
- **Original content only.** Assets are generated in code or are CC0, recorded in `CREDITS.md`. Content must suit PEGI 12 / 13+.
- **Layers.**
  - `src/core/` and the game rules (`src/game/data`, `save`, `sim`, `session.ts`) never import Phaser or `src/engine`.
  - Every balance number lives in `src/game/data/`.
- **Saves are sacred.** Change the save shape only with a new migration, a bumped `SAVE_VERSION` and a test. Never change `GAME_ID` after launch.
- **Platform events.** Call `gameplayStart()` when play starts or resumes, and `gameplayStop()` at every break.
- **Ads.**
  - Only at breaks, through `AdService`.
  - Rewards only for an ad that finished.
  - The rewarded button and its skip button look the same.
- **Before each commit:** run `npm run check`. After gameplay changes, also run `node tools/qa/smoke.mjs`.

## Commands

| Command                                         | Use                                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run dev`                                   | Play locally (no SDK). The DEV button opens the debug menu                                           |
| `npm run dev:full`                              | With the CrazyGames SDK in its test mode, including ads                                              |
| `npm run check`                                 | Typecheck, lint, formatting and unit tests                                                           |
| `npm run package`                               | Validated upload zips in `release/`                                                                  |
| `npm run size`                                  | Size of each build against the budget                                                                |
| `node tools/qa/*.mjs`, `node tools/store/*.mjs` | Testing, covers and preview videos (see `tools/qa/README.md` and `docs/playbook/09-store-assets.md`) |

## Working with the user

- Use plain, short English.
- **Do what was asked.** Ask before building anything big that wasn't asked for.
- **Work phase by phase** (`docs/playbook/03-phases.md`).
  - Stop at each checkpoint for the user's confirmation.
  - Keep commits small.
- Stop only the processes you started.
- **Lessons for future games** go to the kit's `docs/playbook/lessons-learned.md`, in general words.
