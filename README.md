# CrazyGames Game Kit

Everything needed to make and upload HTML5 games to [CrazyGames](https://docs.crazygames.com/), in one place, so neither you nor an AI agent has to research it again. **There is no game in this repository.** It holds:

- **The knowledge.** [`docs/playbook/`](docs/playbook/00-overview.md) covers every CrazyGames rule (each with its source link and the date it was checked), the step-by-step process from idea to submission, the SDK, ads, saving, phones and screen sizes, performance, testing, covers and videos, the Developer Portal form field by field, and the mistakes to avoid.
- **Instructions for AI agents.** [`AGENTS.md`](AGENTS.md) is for any agent (Claude, Codex, Cursor, Copilot, Gemini…); [`CLAUDE.md`](CLAUDE.md) loads it for Claude Code; and the skill `/crazygames-game` lives in `skill/`. You describe your game; the agent already knows the rest.
- **Reusable CrazyGames code.**
  - `src/core/` (no engine): the SDK wrapper, saves, ad pacing, screen sizing and cover layout.
  - `src/engine/` (Phaser 3): `bootGame()`, the whole start-up wiring in one call, plus UI and audio helpers.
- **Tools.** Build the upload zips, check the size, test in browsers and phones, and render covers and preview videos.
- **Self-updating.** A monthly check flags changes in CrazyGames' docs.

## Make a new game

1. On GitHub, click **Use this template** → **Create a new repository**. Make one repository per game, and clone it.
2. Initialise it:

   ```sh
   npm ci
   npm run init-game -- "My Game Title"
   ```

   This sets the title and id, copies the document templates into `docs/`, and writes the game's `README.md`, `CHANGELOG.md`, `AGENTS.md` and `CLAUDE.md`.

3. Create the game's files from [docs/playbook/12-game-setup.md](docs/playbook/12-game-setup.md). That chapter gives the page, the start-up file and the first screens, all tested. With Claude Code, just run `/crazygames-game` and describe your game.
4. Run `npm run check` and `npm run dev`, then follow the phases in [docs/playbook/03-phases.md](docs/playbook/03-phases.md) to submission.

## What is inside

| Path                     | What it is                                                                                                                                                                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`, `CLAUDE.md` | Instructions for AI agents: what this repo is, where each rule is, the steps for a new game, the hard rules, the code map, the commands, and a CrazyGames quick reference                                                                 |
| `docs/playbook/`         | The handbook, chapters 00–12, plus `lessons-learned.md`, `deprecated.md`, `CHANGELOG.md` and `sources.json` (the docs pages it relies on)                                                                                                 |
| `docs/game/`             | Templates for a game's own documents: design, store listing, submission checklist, QA report, playtest guide, preview video, README, and the agent instructions                                                                           |
| `src/core/platform/`     | The CrazyGames SDK v3 wrapper. It falls back to local play if the script is blocked or fails, saves through the Data module, and follows the platform's mute setting.                                                                     |
| `src/core/save/`         | Versioned saves with a backup copy and migrations                                                                                                                                                                                         |
| `src/core/ads/`          | `AdService` and the pure pacing rules: ads only at breaks, one ad moment per break, rewards only after a finished ad                                                                                                                      |
| `src/core/*.ts`          | Screen sizing in design units, a fixed-step loop, a seeded random generator, timing marks, a skippable clock, and the cover label-zone layout                                                                                             |
| `src/engine/`            | Phaser 3 glue: `bootGame()`, the responsive scaler and scene base, buttons, toasts, procedural audio, `CoverSceneBase` and the dev-only debug menu                                                                                        |
| `tests/`                 | Unit tests for all of the above                                                                                                                                                                                                           |
| `tools/`                 | `init-game.mjs`, `package.ts` (validated upload zips), `check-size.ts`, `check-sources.mjs`, `install-skill.mjs`, `qa/` (browser tests) and `store/` (covers, videos). The `qa/` and `store/` tools run against a game made from the kit. |
| `skill/crazygames-game/` | The Claude Code skill source                                                                                                                                                                                                              |

## Commands

These work in the kit:

| Command                        | What it does                                                       |
| ------------------------------ | ------------------------------------------------------------------ |
| `npm run check`                | Typecheck, lint, formatting and unit tests                         |
| `npm run docs:check`           | Have any of the CrazyGames docs pages behind the playbook changed? |
| `npm run docs:check:update`    | After re-checking the changed pages, store their new state         |
| `npm run skill:install`        | Install or update `/crazygames-game` in `~/.claude/skills/`        |
| `npm run init-game -- "Title"` | Once, in a new repository made from this template                  |

These work in a game made from the kit:

- `npm run dev`, `dev:basic` and `dev:full`;
- `npm run build`, `build:basic` and `build:full`;
- `npm run size` and `npm run package`;
- the `tools/qa/` and `tools/store/` scripts.

They are described in [AGENTS.md](AGENTS.md) and the playbook.

## Keeping the kit current

- **Monthly docs check.** The GitHub Action `check-crazygames-docs.yml` re-checks every CrazyGames docs page the playbook relies on. It opens an issue when a page changes, or when a page hasn't been re-verified for 90 days.
- **Dependency updates.** Dependabot opens weekly update pull requests.
- **Updating the kit.** Tell your AI agent "update the kit". It:
  1. re-reads the changed pages;
  2. fixes the playbook, the code, `AGENTS.md` and the skill;
  3. moves outdated rules to [`deprecated.md`](docs/playbook/deprecated.md);
  4. logs the change in [`CHANGELOG.md`](docs/playbook/CHANGELOG.md).
- **Lessons learned.** After each game, new pitfalls go into [`lessons-learned.md`](docs/playbook/lessons-learned.md).

## Credits and licence

The code generates its own art and audio. The libraries used are listed in [CREDITS.md](CREDITS.md).

© 2026 the author. **All rights reserved.** This repository is a template for my own games. To let others reuse it, add a `LICENSE` file (for example MIT) and update this section.
