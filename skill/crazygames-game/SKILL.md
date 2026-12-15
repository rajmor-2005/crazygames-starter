---
name: crazygames-game
description: Make, ship and maintain HTML5 web games for CrazyGames with the user's CrazyGames Game Kit (starter template, playbook, QA, cover and video tools). Use when the user wants to start a new CrazyGames or browser game, continue one made from the kit, asks about CrazyGames requirements, the SDK, ads, covers, preview videos or the Developer Portal submission, wants to update the kit because CrazyGames changed its docs, or wants to record lessons after a launch.
---

# CrazyGames Game Kit

The user keeps a general-purpose kit for making **any** HTML5 game for CrazyGames (any genre; the code is Phaser 3 by default, the playbook also covers other engines). Every new game starts from it:

- **Playbook:** `reference/playbook/` (copied from the kit at install time). Chapters 00–11, `lessons-learned.md`, `deprecated.md`, `CHANGELOG.md`, `sources.json`. Every CrazyGames rule there cites its docs page and a verified date.
- **Starter template repo:** Vite + TypeScript + Phaser 3 with an engine-free core (platform/SDK wrapper, saves, ad pacing, viewport), QA scripts, store tools and an empty starting game (title, PLAY, empty play screen, results). Its location: `reference/kit.json` (`localPath`, `repository`).
- **Templates for each game:** `reference/templates/` (design, store listing, submission checklist, QA report, playtest guide, preview video).

Pick the mode that matches the request, then follow it. Read the playbook chapter before acting on its topic; do not rely on memory for CrazyGames rules.

## Always

1. **Freshness check first.** Read `reference/kit.json`. If the kit's `localPath` exists, run `npm run docs:check` there (it fetches the CrazyGames docs pages and compares them with the stored hashes; Node built-ins only). If pages changed, failed or are stale, tell the user, and offer to run **Update the kit** before going on. If the installed skill is older than the kit (`version` in the kit's `package.json` is newer than `kit.json`'s), suggest `npm run skill:install`.
2. **The docs win.** If a playbook rule disagrees with the current CrazyGames docs, follow the docs, tell the user, cite the page, and offer to update the kit.
3. **Hard rules for every game:**
   - no third-party ads, no tracking or analytics, no external links in a game build;
   - only the CrazyGames SDK, and only in the CrazyGames builds;
   - all content original: no other game's names, characters, art, music, levels or look;
   - assets generated in code or CC0, recorded in `CREDITS.md`;
   - never put the user's personal details into requests to outside services.
4. **Work phase by phase** ([03-phases.md](reference/playbook/03-phases.md)). At every checkpoint:
   - run the game and `npm run check`;
   - commit with a small, meaningful message;
   - summarise what to play or check;
   - **stop for the user's confirmation** before the next phase.
5. **Processes.** Stop only the dev servers and processes you started, by their task or process ID. On Windows, a stopped `npx vite` can leave node listening: find it by port and stop that PID.

## Mode 1: New game

1. **Ask what you cannot infer:**
   - the pitch and core loop;
   - the engine: default Phaser 3 with this kit; for other engines see [02-engine-choice.md](reference/playbook/02-engine-choice.md);
   - a working title (remind the user to search CrazyGames to check it isn't taken);
   - where to create the project.
2. **Create the project from the template.** One repository per game. Prefer GitHub's **"Use this template"** on the kit repository (`repository` in `reference/kit.json`): the user clicks it in the browser and gives you the new repository URL, which you clone. Without GitHub, use `git clone <kit localPath> <new folder>`, then `git remote remove origin`.
3. **Initialise it:**
   1. Run `npm ci`.
   2. Run `npm run init-game -- "<Title>"`, adding `--id <id>` if the title makes a poor id. The script:
      - sets the title and the id (`GAME_ID` is used in save keys and zip names, so never change it after launch);
      - copies the templates into `docs/`;
      - writes the game's `README.md`, `CHANGELOG.md` and `CLAUDE.md`;
      - keeps `docs/playbook/` as a snapshot;
      - removes the kit-only parts.

      It refuses to run inside the kit itself.

   3. Run `npm run check` and commit.
   4. Pick `BACKGROUND_COLOR` in `src/config.ts` and a favicon in `index.html`.

   **The playbook to follow is this skill's `reference/playbook/`** (the live kit version), not the game's snapshot. The game's `AGENTS.md` (written by `init-game`) holds the short version of the rules for any AI agent.

4. **Phase 1:**
   - re-read the CrazyGames requirements pages listed in `sources.json`, and record what changed;
   - write `docs/design.md` from the template;
   - put every balance number in data files.
5. **Build the game inside the empty starting game.** The template's `src/game/` already does the platform plumbing correctly:
   - Home: title, PLAY, sound toggles;
   - Play: an empty fixed-step `step(dt)`, a Finish button, `gameplayStart`/`gameplayStop`, the midgame ad at the break;
   - Results;
   - a version-1 save of `runs` and `settings`.

   Add your game to it:
   - the rules in `PlayScene.step` or an engine-free sim class in `src/game/sim/`;
   - the numbers in `src/game/data/`;
   - new save fields in `src/game/save/schema.ts`;
   - your art (generated in code at boot);
   - rewarded offers from the commented example in `src/game/data/ads.ts`;
   - a test in `tests/` for every rule.

   Keep `src/core/`, `src/engine/`, the `main.ts` wiring and the tools. Keep the scene names `Home` / `Play` / `Results` and the button labels, or update the QA and store scripts that click them.

6. **Continue with Phases 2–8** from [03-phases.md](reference/playbook/03-phases.md). For each phase, use:

   | Topic        | Chapter                                                 |
   | ------------ | ------------------------------------------------------- |
   | Requirements | [01](reference/playbook/01-requirements.md)             |
   | SDK          | [04](reference/playbook/04-sdk-integration.md)          |
   | Ads          | [05](reference/playbook/05-ads.md)                      |
   | Layout       | [06](reference/playbook/06-layout-and-accessibility.md) |
   | Performance  | [07](reference/playbook/07-performance.md)              |
   | QA           | [08](reference/playbook/08-qa.md)                       |
   | Store assets | [09](reference/playbook/09-store-assets.md)             |
   | Submission   | [10](reference/playbook/10-submission.md)               |
   | Post-launch  | [11](reference/playbook/11-post-launch.md)              |

   Check [lessons-learned.md](reference/playbook/lessons-learned.md) before each phase: most pitfalls have a known fix.

## Mode 2: Continue a game or answer a question

- Find the project: the current directory, or ask.
- Read the project's `CLAUDE.md` and `docs/` first, then the matching playbook chapter.
- For Developer Portal questions, answer from [10-submission.md](reference/playbook/10-submission.md). It has the exact form answers used so far, field by field. Say when the portal may have changed since then.

## Mode 3: Update the kit

Use this when CrazyGames changed its docs (the monthly GitHub issue, `npm run docs:check`, or news from the user), or when something in the kit became outdated. Work in the kit's `localPath`.

1. Run `npm run docs:check` and read every changed, failed or stale page on docs.crazygames.com.
   - Each page's `usedIn` in `docs/playbook/sources.json` lists the chapters that depend on it.
   - A changed hash does not always mean a changed rule: compare the meaning.
2. Update the playbook chapters, the kit code (and its tests), `skill/crazygames-game/SKILL.md`, and the `docs/game/` templates.
   - Cite the page with today's date as the verified date.
   - For a new docs page, add it to `sources.json`.
3. Move every rule or API that is no longer true to `docs/playbook/deprecated.md`, with the old text, the date, the source and what replaced it. Remove or mark the matching code path.
4. Bump `version` in `package.json`, and add an entry to `docs/playbook/CHANGELOG.md`.
5. Run:
   1. `npm run check`;
   2. the affected QA scripts (for example `tools/qa/ads-fake.mjs` after SDK changes);
   3. `npm run docs:check:update`, which stores the new hashes and verified dates;
   4. `npm run skill:install`.
6. Commit with a clear message (for example `docs: CrazyGames now requires X (requirements/technical, 2027-02-01)`). Push only if the user asks.
7. Tell the user what changed and whether existing games need the same change.

## Mode 4: Record lessons after a launch or a phase

1. Ask what went wrong or was surprising. Also check the game's `docs/qa-report.md`, its `CHANGELOG.md` and the portal feedback.
2. Add each lesson to the kit's `docs/playbook/lessons-learned.md` in the right section: Symptom | Cause | Fix | In the kit. Newest game first.
3. If the fix belongs in the kit's code or tools, make it there too, with a test.
4. Update the submission answers in `10-submission.md` if the portal form changed.
5. Add a CHANGELOG entry, bump the version, then `npm run check` and `npm run skill:install`, and commit.

## Optional: a monthly routine

If the user wants the kit checked automatically beyond the GitHub Action, offer to set up a scheduled cloud task (the `/schedule` skill) that runs Mode 3 once a month and opens a pull request. Do not create it without the user asking.
