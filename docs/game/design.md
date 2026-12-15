> **Template:** fill this in during Phase 1, then delete the guidance comments. Playbook: [03-phases.md](playbook/03-phases.md).

# `<GAME TITLE>`: design summary

<!-- Keep this to one page. It is the reference for every later decision. Fill in each section in a few lines; long explanations belong in other docs. The sections fit any genre: delete what your game does not use. -->

> `<ONE-LINE PITCH: what the player does, and why it is fun. One sentence.>`

Genre: `<GENRE IN PLAIN WORDS, for example a "catch, dodge, upgrade" arcade game, or a "slide tiles, clear levels" puzzle game>`. All names, art, characters and text are original.

Platform: CrazyGames, HTML5, desktop and mobile, `<landscape | portrait | both>`. The platform rules are in [01-requirements.md](playbook/01-requirements.md).

<!-- Originality: CrazyGames rejects clones and asset flips. Share a genre, never a design, a name or assets. Write which games inspired the genre only in your own notes, not here. -->

## 1. The four launch metrics

<!-- Every design choice must serve at least one metric. Benchmarks: docs home and resources/basic-launch-metrics, verified 2026-12-13. When in doubt, choose: faster load, faster first fun, clearer goals, more reasons to come back tomorrow. -->

| Metric (benchmark)                                                     | What serves it in `<GAME TITLE>`                                                                        |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Conversion**: 80%+ of visits play at least 1 min; load in under 10 s | `<SMALL BUILD, NO MENUS BEFORE PLAY, ONE BUTTON TO START, A FIRST REWARD IN THE FIRST MINUTE>`          |
| **Play time**: 10+ min per play                                        | `<SHORT ROUNDS, VISIBLE PROGRESS, GOALS, SOMETHING NEW EVERY FEW MINUTES>`                              |
| **Day-1 retention**: 10–15%                                            | `<A REASON TO RETURN THAT FITS THE GENRE: DAILY CHALLENGE OR BONUS, STREAK, UNLOCKS, OFFLINE EARNINGS>` |
| **Thumbnail CTR**: top 20% of the category                             | `<THE COVER: ONE FOCAL POINT, GENRE CLEAR AT A GLANCE>`                                                 |

## 2. Core loop

<!-- Number the steps. Say how a round (a run, a level, a match, a wave) starts, what the player controls, what can go wrong, how it ends, and what the player gets. The round length fits the genre: see the suggested targets per game type in playbook/11-post-launch.md, section 3. Mistakes should feel fair: the player sees what went wrong and gets back into play fast. -->

One round (`<RUN | LEVEL | MATCH | WAVE>`) lasts about `<SECONDS>` s.

1. **Start:** `<HOW A ROUND STARTS: ONE TAP OR KEY>`
2. **Play:** `<WHAT THE PLAYER CONTROLS, WITH WHICH INPUTS: MOUSE, TOUCH, KEYBOARD>`
3. **Challenge:** `<WHAT GOES WRONG, AND WHAT IT COSTS>`
4. **End:** `<WHEN THE ROUND ENDS: TIME, LIVES, GOAL REACHED>`
5. **Reward:** `<THE RESULTS SCREEN: WHAT POPS IN, WHAT COUNTS UP>`
6. **Progress:** `<WHAT THE PLAYER SPENDS, UNLOCKS OR MOVES ON TO, THEN PLAYS AGAIN>`

**Built-in decision:** `<ONE INTERESTING CHOICE THE PLAYER MAKES EVERY ROUND>`

## 3. Progression

<!-- What changes as the player goes further: areas, worlds, level sets, waves or tiers. Each step should bring something new: a look, a challenge, a mechanic, items. Keep all of it in data files (src/game/data/), not in scenes. An endless game can list difficulty steps instead. -->

| #     | Area, world or level set | Unlocks at | New challenge or mechanic | New content                         |
| ----- | ------------------------ | ---------- | ------------------------- | ----------------------------------- |
| 1     | `<NAME>`                 | start      | `<CHALLENGE>`             | `<CONTENT>`                         |
| 2     | `<NAME>`                 | `<WHEN>`   | `<CHALLENGE>`             | `<CONTENT>`                         |
| `<N>` | `<FINAL STEP>`           | `<WHEN>`   | `<CHALLENGE>`             | `<CONTENT, AND THE ENDING, IF ANY>` |

**Upgrades or unlocks:**

<!-- If the game has upgrades: each has its own level and a growing price, for example price = costBase × costGrowth^level. Unlocks without a price (characters, levels, modes) go here too, with their condition. Put the numbers in a data file in src/game/data/ (for example balance.ts). -->

| Upgrade or unlock | Effect               | Price or condition (max level)     | Role              |
| ----------------- | -------------------- | ---------------------------------- | ----------------- |
| `<NAME>`          | `<EFFECT PER LEVEL>` | `<FORMULA OR CONDITION>` (`<MAX>`) | `<WHY IT EXISTS>` |

**Collection (optional):** `<WHAT THE PLAYER COLLECTS, AND WHAT COMPLETING IT GIVES>`

## 4. Retention hooks

<!-- Reasons to come back tomorrow. Pick the hooks that fit the genre and delete the rest; suggested hooks per game type are in playbook/11-post-launch.md, section 3. A brand-new player sees no popups: the first round must be one tap away. Credit rewards before you show a panel, so they can never be lost. -->

- **Daily bonus or challenge:** `<ONCE PER CALENDAR DAY: WHAT IT GIVES, WHERE THE COUNTDOWN IS SHOWN>`
- **Streak:** `<REWARDS FOR CONSECUTIVE DAYS>`
- **Short goals:** `<1-3 GOALS ALWAYS VISIBLE, WITH REWARDS; NEW GOALS REPLACE COMPLETED ONES>`
- **Offline earnings (incremental and idle games):** `<WHAT EARNS WHILE CLOSED, AND THE CAP IN HOURS>`
- **Unfinished business:** `<WHAT IS ALMOST DONE WHEN A TYPICAL FIRST SESSION ENDS>`
- **Welcome-back panel:** `<WHAT IT SHOWS TO A RETURNING PLAYER>`
- **Saving:** automatic after every round and every purchase. Versioned, with migrations. Corrupted saves are recovered.

## 5. Pacing targets

<!-- Start from the pacing defaults in playbook/03-phases.md and the suggested targets for your game type in playbook/11-post-launch.md (section 3), and tune them for this game. These are kit guidance, not CrazyGames rules. Check them with your game's simulation (playbook/03-phases.md, Phase 3) and record the simulated values here. -->

| Target                           | Value                                         | Simulated  |
| -------------------------------- | --------------------------------------------- | ---------- |
| First round starts               | `<≤ 10 s after load, no menus>`               | `<RESULT>` |
| First reward or visible progress | `<within the first minute or two>`            | `<RESULT>` |
| Something new                    | `<every few minutes early on, slowing later>` | `<RESULT>` |
| First session                    | `<10+ min of reasons to keep playing>`        | `<RESULT>` |
| Long goal or ending              | `<TOTAL HOURS, or "none: endless">`           | `<RESULT>` |
| Round length                     | `<FITS THE GENRE, for example 30-90 s>`       | `<RESULT>` |

## 6. Onboarding

<!-- Wordless where possible: an animated hand or arrow keys for the controls that disappear once the player uses them; a glow on the first affordable upgrade or the next level. The UI uses icons and numbers. All strings go in src/game/data/strings.ts. -->

- First round: `<HOW THE CONTROLS ARE SHOWN WITHOUT TEXT>`
- First progress: `<HOW THE FIRST UPGRADE, UNLOCK OR NEXT LEVEL IS POINTED OUT>`
- Goals: `<THE FIRST FIXED GOALS THAT TEACH THE LOOP>`

## 7. Game feel (juice)

<!-- Every action responds within 100 ms. Numbers visibly go up. List the effects per moment. -->

| Moment              | Feedback                              |
| ------------------- | ------------------------------------- |
| `<HIT / COLLISION>` | `<SCREEN SHAKE, SOUND, PARTICLES>`    |
| `<COLLECT / SCORE>` | `<POP, FLOATING VALUE, RISING PITCH>` |
| `<RARE MOMENT>`     | `<SPARKLE, SPECIAL SOUND>`            |
| `<RESULTS>`         | `<COUNT-UP, FLYING COINS>`            |
| `<BUTTONS>`         | `<SQUASH AND STRETCH>`                |

**Art:** `<GENERATED IN CODE, OR CC0 WITH THE LICENCE IN CREDITS.md>`

**Audio:** `<PROCEDURAL EFFECTS AND MUSIC, OR CC0>`. Mute toggle; the platform mute has priority.

## 8. Technical notes

<!-- Only what differs from the kit's defaults. -->

- Stack: the kit (TypeScript, Phaser 3, Vite, Vitest). `<CHANGES, IF ANY>`
- Budget: under 5 MB, first frame under 3 s.
- Save format: version `<N>`. `<WHAT IS SAVED>`

## 9. Open questions and risks

- **Name:** `<DATE AND RESULT OF THE CRAZYGAMES NAME SEARCH>`
- `<RISK OR OPEN QUESTION>`
