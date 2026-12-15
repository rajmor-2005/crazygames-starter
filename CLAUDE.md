# Working in this repository

This repository is the **CrazyGames Game Kit** (`crazygames-starter`): the general starting point for every CrazyGames game the user makes, in any genre. (A game created from it runs `npm run init-game`, which replaces this file with the game's own.) Keep everything here general: no wording, numbers or assumptions that belong to one particular game or genre. The kit is: a playbook (`docs/playbook/`), a starter game codebase, QA and store tools, and the source of the Claude Code skill `/crazygames-game` (`skill/crazygames-game/`).

## Rules

- **Use the playbook.** CrazyGames rules come from `docs/playbook/`. Each rule cites its docs.crazygames.com page with a verified date. If the live docs disagree, the docs win: say so, cite the page, and update the kit (skill Mode 3, "Update the kit").
- **Keep the layers apart.** `src/core/` and the game rules (`src/game/data`, `save`, `sim`, `session.ts`) never import Phaser or `src/engine` (ESLint enforces this). Every balance number lives in `src/game/data/`.
- **Never** add:
  - third-party ads, tracking, analytics or external links;
  - copied content from other games;
  - assets that are not generated in code or CC0 (record CC0 assets in `CREDITS.md`).
- **Saves are sacred.** Change the save shape only with a new migration and a bumped `SAVE_VERSION` (`src/game/save/`). Add a test for the migration.
- **Before each commit:** run `npm run check`. After gameplay changes, also run `node tools/qa/smoke.mjs`. Keep commits small and meaningful.
- **Work phase by phase** (`docs/playbook/03-phases.md`) and stop at each checkpoint for the user's confirmation.
- **Processes.** Stop only the processes you started (dev servers by task or process ID).

## Changing the kit itself

Every change follows the same steps:

1. Bump `version` in `package.json`.
2. Add an entry to `docs/playbook/CHANGELOG.md`.
3. Move outdated rules to `docs/playbook/deprecated.md` instead of deleting them.
4. Re-run `npm run docs:check:update` after re-verifying docs pages.
5. Run `npm run skill:install`, so the installed skill matches.
