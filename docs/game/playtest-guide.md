> **Template:** fill this in before the first playtest, then delete the guidance comments. Playbook: [08-qa.md](playbook/08-qa.md) and [10-submission.md](playbook/10-submission.md#2-the-before-you-submit-checks).

# Playtest guide: `<GAME TITLE>`

<!-- The portal asks, before submission, that someone other than you has tested and played the game start to finish, and that it is tested on mobile (Developer Portal "Before you submit" list, seen 2026-12-13). Playing to the end takes `<HOURS>`, so the test has two parts: a cold first session (what reviewers judge) and a shortened play-through to the end. -->

## 1. Get the game to a tester

- **Demo link:** `<GITHUB PAGES URL>`. It works on phones and desktops. Progress stays in the tester's browser.
- **Same Wi-Fi, before the demo is live:** run `npm run dev -- --host` and send the **Network** address Vite prints, for example `http://192.168.1.20:5173/`. This is the dev build, so it also has the debug menu for part 3.
- **If the phone says "site can't be reached":** the router probably isolates Wi-Fi devices ("client isolation"). Use the demo link, or put the PC on the phone's hotspot and run the command again.
- **The CrazyGames build on a phone:** `npm run build:basic`, then `npm run preview:basic -- --host`, and add `?useLocalSdk=true` to the address. Off localhost the SDK otherwise waits 7 s and runs without CrazyGames features (source: [sdk/intro](https://docs.crazygames.com/sdk/intro/), verified 2026-12-13).

## 2. Part one: the first session, cold (`<MINUTES>` minutes per tester)

**Rules:** explain nothing. Hand over the device and say "play for a bit". If they ask, say "what do you think?"

**Watch the first minute and write down:**

- how long until they press `<PLAY BUTTON>`;
- whether they use the controls on the first round, or the hint has to show them;
- whether they find `<THE SHOP, UPGRADES OR NEXT LEVEL>` and use it after the first rounds;
- every hesitation, misclick or "what is this?".

<!-- Add game-specific things to watch, for example "do they notice the goals panel?" -->

- `<GAME-SPECIFIC CHECK>`

Let them play for 10–15 minutes, or until they want to stop. Write down how far they got and the moment they lost interest.

**At least one tester on a phone**, in portrait and landscape. On iPhone, check that sound starts after the first tap and comes back after switching apps.

## 3. Part two: start to finish (`<MINUTES>` minutes, dev build)

<!-- Use the debug menu to shorten the play-through. List the buttons your game's debug menu has, for example add coins, unlock the next level, skip 1 hour, skip 1 day. -->

1. Open the debug menu: `<HOW, for example the DEV button or the backquote key>`.
2. `<ADD CURRENCY, BUY UPGRADES OR UNLOCK LEVELS, PLAY. REPEAT TO THE END>`
3. Reach the end: `<THE ENDING, THE LAST LEVEL, OR A LATE-GAME STATE FOR AN ENDLESS GAME>`.
4. Check `<THE OTHER SCREENS: COLLECTION, GOALS, SETTINGS>`.
5. Skip time (`<SKIP 1 H / SKIP 1 DAY>`) to see the returning-player flow: `<DAILY BONUS, STREAK, OFFLINE EARNINGS, IF THE GAME HAS THEM>`.

**Check on the way:** every new area or level, every hazard or enemy, new item types, the results screens, upgrades or unlocks reaching their maximum, no stuck states, no visual glitches, no console errors.

## 4. Feedback form (copy and send)

1. In the first 10 seconds, did you know what to do? What did you think the goal was?
2. Were the controls comfortable? Which did you use: mouse, touch or keyboard?
3. Did anything feel confusing, unfair or boring? When?
4. Did you understand how to make progress (upgrades, unlocks, new levels)? What did you work towards first, and why?
5. Was there a moment you thought "one more round"? What caused it?
6. Would you come back tomorrow? Why or why not?
7. Device, browser, portrait or landscape. Any bugs: what happened, what you did just before, a screenshot if possible.

<!-- Add up to two game-specific questions. Keep the form short. -->

## 5. Results

| Tester                 | Device and browser  | Orientation | Time to first `<PLAY>` | Used the controls unaided? | First progress | Played for | Stopped because | Bugs            |
| ---------------------- | ------------------- | ----------- | ---------------------- | -------------------------- | -------------- | ---------- | --------------- | --------------- |
| `<NAME OR "TESTER 1">` | `<DEVICE, BROWSER>` | `<P / L>`   | `<S>`                  | `<yes / no>`               | `<WHAT, WHEN>` | `<MIN>`    | `<REASON>`      | `<NONE / LIST>` |

## 6. After the tests

- Fix anything that more than one tester tripped over. The levers for onboarding and pacing are in [11-post-launch.md](playbook/11-post-launch.md#3-the-levers-for-each-metric).
- Tick the two items in [submission-checklist.md](submission-checklist.md) ("tested on mobile" and "someone other than you") only after a real phone and someone other than you have played.
