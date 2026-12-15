> **Template:** fill this in during Phase 1, then delete the guidance comments. Playbook: [03-phases.md](../playbook/03-phases.md).

# `<GAME TITLE>`: design summary

<!-- Keep this to one page. It is the reference for every later decision. Fill in each section in a few lines; long explanations belong in other docs. -->

> `<ONE-LINE PITCH: what the player does, and why it is fun. One sentence.>`

Genre: `<GENRE IN PLAIN WORDS, for example "go deeper, collect, upgrade" incremental arcade>`. All names, art, characters and text are original.

Platform: CrazyGames, HTML5, desktop and mobile, `<landscape | portrait | both>`. The platform rules are in [01-requirements.md](../playbook/01-requirements.md).

<!-- Originality: CrazyGames rejects clones and asset flips. Share a genre, never a design, a name or assets. Write which games inspired the genre only in your own notes, not here. -->

## 1. The four launch metrics

<!-- Every design choice must serve at least one metric. Benchmarks: docs home and resources/basic-launch-metrics, verified 2026-12-13. When in doubt, choose: faster load, faster first fun, clearer goals, more reasons to come back tomorrow. -->

| Metric (benchmark)                                                     | What serves it in `<GAME TITLE>`                                                |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Conversion**: 80%+ of visits play at least 1 min; load in under 10 s | `<SMALL BUILD, NO MENUS BEFORE PLAY, ONE BUTTON TO START>`                      |
| **Play time**: 10+ min per play                                        | `<SHORT RUNS, FREQUENT UPGRADES, VISIBLE GOALS, NEW CONTENT EVERY FEW MINUTES>` |
| **Day-1 retention**: 10–15%                                            | `<OFFLINE EARNINGS, DAILY BONUS, STREAK, UNFINISHED COLLECTION>`                |
| **Thumbnail CTR**: top 20% of the category                             | `<THE COVER: ONE FOCAL POINT, GENRE CLEAR AT A GLANCE>`                         |

## 2. Core loop

<!-- One round should last `<20-60>` seconds. Number the steps. Say how a round starts, what the player controls, what can go wrong, how it ends, and what the reward is. Hazards should cost something, not end the run at once. -->

One round lasts about `<SECONDS>` s.

1. **Start:** `<HOW A ROUND STARTS: ONE TAP OR KEY>`
2. **Play:** `<WHAT THE PLAYER CONTROLS, WITH WHICH INPUTS: MOUSE, TOUCH, KEYBOARD>`
3. **Hazards:** `<WHAT GOES WRONG, AND WHAT IT COSTS>`
4. **End:** `<WHEN THE ROUND ENDS>`
5. **Reward:** `<THE RESULTS SCREEN: WHAT POPS IN, WHAT COUNTS UP>`
6. **Upgrade:** `<WHAT THE PLAYER SPENDS REWARDS ON, THEN PLAYS AGAIN>`

**Built-in decision:** `<ONE INTERESTING CHOICE THE PLAYER MAKES EVERY ROUND>`

## 3. Progression

<!-- Areas, levels or layers: what changes as the player goes further. Each area should bring something new: a look, a hazard, items. Keep all of it in data files (src/game/data/), not in scenes. -->

| #     | Area           | Unlocks at | New hazard or mechanic | New items                |
| ----- | -------------- | ---------- | ---------------------- | ------------------------ |
| 1     | `<AREA>`       | start      | `<HAZARD>`             | `<ITEMS>`                |
| 2     | `<AREA>`       | `<WHEN>`   | `<HAZARD>`             | `<ITEMS>`                |
| `<N>` | `<FINAL AREA>` | `<WHEN>`   | `<HAZARD>`             | `<ITEMS AND THE ENDING>` |

**Upgrades:**

<!-- Each upgrade has its own level and a growing price, for example price = costBase × costGrowth^level. Put the numbers in src/game/data/balance.ts. -->

| Upgrade     | Effect               | Price formula (max level) | Role              |
| ----------- | -------------------- | ------------------------- | ----------------- |
| `<UPGRADE>` | `<EFFECT PER LEVEL>` | `<FORMULA>` (`<MAX>`)     | `<WHY IT EXISTS>` |

**Collection:** `<WHAT THE PLAYER COLLECTS, AND WHAT COMPLETING IT GIVES>`

## 4. Retention hooks

<!-- Reasons to come back tomorrow. A brand-new player sees no popups: the first round must be one tap away. Credit rewards before you show a panel, so they can never be lost. -->

- **Offline earnings:** `<WHAT EARNS WHILE CLOSED, AND THE CAP IN HOURS>`
- **Daily bonus:** `<ONCE PER CALENDAR DAY, WHAT IT GIVES, WHERE THE COUNTDOWN IS SHOWN>`
- **Login streak:** `<REWARDS FOR CONSECUTIVE DAYS>`
- **Short goals:** `<1-3 GOALS ALWAYS VISIBLE, WITH REWARDS; NEW GOALS REPLACE COMPLETED ONES>`
- **Welcome-back panel:** `<WHAT IT SHOWS TO A RETURNING PLAYER>`
- **Saving:** automatic after every round and every purchase. Versioned, with migrations. Corrupted saves are recovered.

## 5. Pacing targets

<!-- Start from the defaults in 03-phases.md and tune them for this game. Check them with the simulation (src/game/sim/) and record the simulated values here. -->

| Target                   | Value                                     | Simulated  |
| ------------------------ | ----------------------------------------- | ---------- |
| First round starts       | `<≤ 10 s after load, no menus>`           | `<RESULT>` |
| First upgrade affordable | `<after round 1 or 2>`                    | `<RESULT>` |
| New area                 | `<every 3-6 min early on, slowing later>` | `<RESULT>` |
| First session            | `<area 3-4 in 10-15 min>`                 | `<RESULT>` |
| Reach the ending         | `<TOTAL HOURS>`                           | `<RESULT>` |
| Round length             | `<20-60 s>`                               | `<RESULT>` |

## 6. Onboarding

<!-- Wordless where possible: an animated hand for the controls that disappears once the player uses them; a glow on the first affordable upgrade. The UI uses icons and numbers. All strings go in src/game/data/strings.ts. -->

- First round: `<HOW THE CONTROLS ARE SHOWN WITHOUT TEXT>`
- First upgrade: `<HOW THE FIRST AFFORDABLE UPGRADE IS POINTED OUT>`
- Goals: `<THE FIRST FIXED GOALS THAT TEACH THE LOOP>`

## 7. Game feel (juice)

<!-- Every action responds within 100 ms. Numbers visibly go up. List the effects per moment. -->

| Moment              | Feedback                              |
| ------------------- | ------------------------------------- |
| `<HIT / COLLISION>` | `<SCREEN SHAKE, SOUND, PARTICLES>`    |
| `<COLLECT>`         | `<POP, FLOATING VALUE, RISING PITCH>` |
| `<RARE FIND>`       | `<SPARKLE, SPECIAL SOUND>`            |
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
