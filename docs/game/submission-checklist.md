> **Template:** tick these off as you go, and keep the status line current. Playbook: [10-submission.md](playbook/10-submission.md).

# Submission checklist: `<GAME TITLE>`

> **Status (`<DATE>`):** `<not started | ready to submit | submitted for Basic Launch, waiting for QA | in Basic Launch | invited to Full Launch | in Full Launch>`. Next: `<NEXT STEP>`.

<!-- These are the steps only you can take: accounts, forms, uploads and real-device tests. Keep them in order. Add a date and a short note of the evidence when you tick an item. -->

## 0. The portal's "Before you submit" checks

<!-- The portal shows this list before submission (Developer Portal, seen 2026-12-13). Tick an item only with evidence. -->

- [ ] Loads and plays in desktop Chrome within 20 seconds, no errors. Evidence: `<FIRST FRAME, ERROR COUNT, LINK TO qa-report.md>`
- [ ] Tested and works on mobile, or it's marked desktop only. Evidence: `<PHONE MODELS, ORIENTATIONS>`
- [ ] Default language is English. Evidence: `<ALL STRINGS IN src/game/data/strings.ts>`
- [ ] The first minute makes it clear what to do, minimal reading or instructions needed. Evidence: `<COLD PLAYTEST NOTES>`
- [ ] Someone other than you has tested and played the game start to finish. Evidence: `<TESTER, DATE>`
- [ ] Not an asset-based template or a 1:1 clone. I own or have the rights to all code, art and sound. Evidence: `<CREDITS.md; YOUR OWN GAME, NAME, ART AND COVER IN PLACE OF THE RECIPE'S PLACEHOLDER SCREENS AND COVER>`

## 1. Before anything else

- [ ] **Name checked** on CrazyGames, with close variants. Date: `<DATE>`. Result: `<RESULT>`.
- [ ] **Playtest done** with [playtest-guide.md](playtest-guide.md): a cold first session and a play-through to the end.
- [ ] **Real devices tested** (see "Open issues" in [qa-report.md](qa-report.md)):
  - [ ] an Android phone (Chrome);
  - [ ] an iPhone (Safari: sound after the first tap and after switching apps);
  - [ ] desktop Firefox and Safari, if you can;
  - [ ] a low-end device, if you have one.
- [ ] **Release built:** `npm run package` passes and writes `release/<GAME_ID>-basic.zip` and `release/<GAME_ID>-full.zip`.

## 2. Public demo (optional, for a portfolio)

- [ ] Public GitHub repository created and pushed.
- [ ] **Settings → Pages → Build and deployment → Source:** GitHub Actions.
- [ ] The "deploy-pages" workflow ran. Demo URL: `<https://USERNAME.github.io/REPOSITORY/>`
- [ ] Demo link added to the README.

## 3. CrazyGames account and payouts

- [ ] Developer account created at developer.crazygames.com.
- [ ] **Account → Billing**, steps 1–4 done (tax form, payment method), or "hold payments" chosen in step 2.

## 4. Store assets

- [ ] Covers rendered (`node tools/store/assets.mjs http://localhost:5173/ covers`) and checked with `?cover=1&zones=1`:
  - [ ] `store-assets/cover-landscape-1920x1080.png`
  - [ ] `store-assets/cover-portrait-800x1200.png`
  - [ ] `store-assets/cover-square-800x800.png`
- [ ] Preview videos rendered (`node tools/store/videos.mjs`) and watched full screen:
  - [ ] `store-assets/preview-landscape-1920x1080.mp4`
  - [ ] `store-assets/preview-portrait-1080x1620.mp4`
- [ ] Listing text final in [store-listing.md](store-listing.md).

## 5. Upload and preview

- [ ] New game created. Name entered. Game engine: HTML5.
- [ ] Contents of `dist-basic/` uploaded (`index.html` + `assets/`).
- [ ] Save progress: "Yes, using the Data Module".
- [ ] Game options set: mobile support `<yes/no>`, SDK mute support `<yes/no>`, multiplayer `<no>`.
- [ ] Preview tool checks:
  - [ ] loads; the console shows the SDK environment `crazygames` and no errors;
  - [ ] PLAY fires `gameplayStart`; the end of a round fires `gameplayStop`;
  - [ ] progress survives a reload;
  - [ ] guest progress carries over when you log in;
  - [ ] the site's mute button silences the game;
  - [ ] phones work in both orientations.
- [ ] Automatic check "First gameplay start" is Yes (if not: Relaunch, then really start playing).
- [ ] Preview QA checklist answered (Terms/Privacy: `<N/A or Yes>`; others: Yes).
- [ ] Category, tags, AI tool disclosure, description and controls filled in.
- [ ] Covers uploaded; "Show label zone" checked on all three.
- [ ] Both preview videos uploaded.

## 6. Submit for Basic Launch

- [ ] Submitted on `<DATE>`. Status line updated.
- [ ] QA email received on `<DATE>`. Result: `<RESULT>`.
- [ ] Basic Launch started on `<DATE>`. The one allowed restart is only possible until `<START DATE + 7 DAYS>`.
- [ ] Metrics watched with [11-post-launch.md](playbook/11-post-launch.md).

## 7. If invited to Full Launch

- [ ] `npm run package` run again.
- [ ] Contents of `dist-full/` uploaded in place of the Basic build.
- [ ] Save progress still "Yes, using the Data Module".
- [ ] Full-build preview checks: midgame ad timing, rewarded offers, pause and mute during ads, an ad blocker, iOS audio after an ad.
- [ ] Submitted for the Full Launch QA review on `<DATE>`.
