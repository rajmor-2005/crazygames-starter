# 12. Setting up a new game's code

The kit has **no game in it**. It holds the CrazyGames knowledge and the reusable code: `src/core/` (SDK, saves, ads, viewport) and `src/engine/` (Phaser glue, including `bootGame()`). This chapter is the recipe a new game follows after `npm run init-game`. It adds the page, the start-up file and the first screens.

Every file below was built and tested on 2026-12-15, in a game made from the kit. The tests were:

- `npm run check`;
- `tools/qa/smoke.mjs`;
- all `tools/qa/ads-fake.mjs` scenarios;
- covers through `tools/store/assets.mjs`.

Copy them, then turn them into your game. The kit's tools expect a few names: the scenes `Home`, `Play` and `Results`, and the button labels PLAY, Finish and Continue. Keep those names, or update `tools/qa/` and `tools/store/videos.mjs` to match.

## What `bootGame()` does for you

`src/engine/bootGame.ts` wires a Phaser game the CrazyGames way:

- **SDK start-up.** The SDK initialises first, then `loadingStart` is called. Your Boot scene calls `loadingStop`.
- **Screen.** The canvas renders at device resolution, in any iframe and after any resize.
- **Audio.** Audio starts only from a user gesture, and the M key toggles all sound. The platform's mute setting and a playing ad both mute the game.
- **Ads.** An ad request blocks input; a playing ad pauses and mutes the game.
- **Saving.** The game saves when the page is hidden or closed.
- **Dev builds only:**
  - `window.__dev` hooks for the QA and store scripts;
  - the debug menu (skip time, relaxed ad pacing, and your own cheats);
  - `?cover=1` for the cover.

Your game supplies the following, and `bootGame()` does the rest:

- the scenes;
- a session (your progress object);
- ad rules;
- optionally, a cover scene and debug actions.

## The files

The order:

1. Put the page and start-up files in place.
2. Add the game's own state.
3. Add the screens.

### 1. The page and the start-up

The page keeps the CSS that CrazyGames requires (no text selection, no long-press menu, `touch-action: none`). `%GAME_TITLE%` and `%BACKGROUND_COLOR%` are filled in from `src/config.ts` by `vite.config.ts`, which also adds the SDK script tag in the basic and full builds.

`index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
    />
    <meta name="theme-color" content="%BACKGROUND_COLOR%" />
    <!-- Inline icon: avoids a favicon.ico 404 in the console (and an extra request). Replace per game. -->
    <link
      rel="icon"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%2314213d'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%23ffc83d'/%3E%3C/svg%3E"
    />
    <title>%GAME_TITLE%</title>
    <style>
      html,
      body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: %BACKGROUND_COLOR%;
        /* CrazyGames technical requirement: no text selection / magnifier on mobile. */
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
        touch-action: none;
        overscroll-behavior: none;
      }
      #game {
        position: fixed;
        inset: 0;
        overflow: hidden;
      }
      #game canvas {
        display: block;
        touch-action: none;
        outline: none;
      }
    </style>
  </head>
  <body>
    <div id="game"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`src/main.ts`

```ts
import { BACKGROUND_COLOR, GAME_ID, VIEWPORT_OPTIONS } from './config';
import { clock } from './core/clock';
import { KeyValueSaveService } from './core/save/SaveService';
import { bootGame } from './engine/bootGame';
import { setGameContext } from './game/context';
import { AD_RULES } from './game/data/ads';
import { SAVE_CODEC } from './game/save/migrations';
import { BootScene } from './game/scenes/BootScene';
import { HomeScene } from './game/scenes/HomeScene';
import { PlayScene } from './game/scenes/PlayScene';
import { ResultsScene } from './game/scenes/ResultsScene';
import { GameSession } from './game/session';

bootGame({
  backgroundColor: BACKGROUND_COLOR,
  viewport: VIEWPORT_OPTIONS,
  scenes: [BootScene, HomeScene, PlayScene, ResultsScene],
  coverScene: async () => (await import('./game/scenes/CoverScene')).CoverScene,
  createSession: (platform) =>
    GameSession.start(new KeyValueSaveService(platform.createStore(), GAME_ID, SAVE_CODEC), () =>
      clock.now(),
    ),
  adRules: AD_RULES,
  onCreate: ({ game, session, ads }) => {
    setGameContext(game, { session, ads });
  },
  debugActions: (session) => [
    [
      'Reset save',
      () => {
        if (window.confirm('Delete all progress?')) session.debugReset();
      },
    ],
  ],
}).catch((error: unknown) => {
  console.error('[boot] failed to start', error);
});
```

### 2. The game's own state

- `session.ts` holds the player's progress and every rule that changes it. It is engine-free, so it can be unit-tested.
- The save schema starts at version 1. After the first release, every change to the save shape needs a migration (see [04-sdk-integration.md](04-sdk-integration.md) and `tests/save.test.ts`).
- `data/` holds every number and string.

`src/game/context.ts`

```ts
import type Phaser from 'phaser';
import type { AdService } from '../core/ads/AdService';
import type { RewardedKind } from './data/ads';
import type { GameSession } from './session';

/** Game-level services shared by every scene (engine services: src/engine/context.ts). */
export interface GameContext {
  readonly session: GameSession;
  readonly ads: AdService<RewardedKind>;
}

const GAME_CONTEXT_KEY = 'game:context';

export function setGameContext(game: Phaser.Game, context: GameContext): void {
  game.registry.set(GAME_CONTEXT_KEY, context);
}

export function getGameContext(scene: Phaser.Scene): GameContext {
  const context = scene.registry.get(GAME_CONTEXT_KEY) as GameContext | undefined;
  if (!context) throw new Error('GameContext has not been initialised');
  return context;
}
```

`src/game/session.ts`

```ts
import type { LoadStatus, SaveService } from '../core/save/SaveService';
import type { SaveData } from './save/schema';

/**
 * The player's progress and every rule that changes it. Engine-free: scenes call these
 * methods and redraw; tests drive it directly. Every change is saved at once: losing progress
 * is the one bug players never forgive. Add your game's rules (rewards, unlocks, upgrades) here.
 */
export class GameSession {
  private readonly listeners = new Set<() => void>();

  private constructor(
    private readonly saves: SaveService<SaveData>,
    private readonly now: () => number,
    private state: SaveData,
    /** How the save loaded: scenes show a notice for a restored or reset save. */
    readonly loadStatus: LoadStatus,
  ) {}

  static start(saves: SaveService<SaveData>, now: () => number): GameSession {
    const { data, status } = saves.load(now());
    const session = new GameSession(saves, now, data, status);
    session.persist();
    return session;
  }

  get data(): Readonly<SaveData> {
    return this.state;
  }

  /** Books a finished run and returns the new run count. */
  finishRun(): number {
    this.state.runs += 1;
    this.changed();
    return this.state.runs;
  }

  setMusic(on: boolean): void {
    this.state.settings.music = on;
    this.changed();
  }

  setSound(on: boolean): void {
    this.state.settings.sound = on;
    this.changed();
  }

  /** Saves now (also call it when the page is hidden or closed). */
  persist(): void {
    this.state.lastSeenAt = this.now();
    this.saves.save(this.state);
  }

  /** `listener` runs after every change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Development only: deletes all progress. */
  debugReset(): void {
    this.saves.clear();
    this.state = this.saves.load(this.now()).data;
    this.changed();
  }

  private changed(): void {
    this.persist();
    for (const listener of this.listeners) listener();
  }
}
```

`src/game/save/schema.ts`

```ts
import { asRecord, readBoolean, readNumber } from '../../core/save/migrations';

/**
 * The game's save format. Add your game's fields here (with defaults in `createNewSave` and
 * checks in `sanitizeSave`). After the first release, every change of shape needs a new
 * migration in `migrations.ts` and a bumped SAVE_VERSION.
 */
export const SAVE_VERSION = 1;

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Finished runs (rounds of play). */
  runs: number;
  settings: { music: boolean; sound: boolean };
  readonly createdAt: number;
  lastSeenAt: number;
}

export function createNewSave(now: number): SaveData {
  return {
    version: SAVE_VERSION,
    runs: 0,
    settings: { music: true, sound: true },
    createdAt: now,
    lastSeenAt: now,
  };
}

/**
 * Builds a valid current-version save from migrated but untrusted data: every field is
 * checked and clamped, and anything missing falls back to the new-save default.
 */
export function sanitizeSave(raw: Readonly<Record<string, unknown>>, now: number): SaveData {
  const settings = asRecord(raw.settings);
  const createdAt = readNumber(raw.createdAt, now, 0, now);
  return {
    version: SAVE_VERSION,
    runs: Math.floor(readNumber(raw.runs, 0)),
    settings: {
      music: readBoolean(settings.music, true),
      sound: readBoolean(settings.sound, true),
    },
    createdAt,
    lastSeenAt: readNumber(raw.lastSeenAt, now, createdAt),
  };
}
```

`src/game/save/migrations.ts`

```ts
import { runMigrations, type Migration } from '../../core/save/migrations';
import type { SaveCodec } from '../../core/save/SaveService';
import { createNewSave, sanitizeSave, SAVE_VERSION, type SaveData } from './schema';

/**
 * `MIGRATIONS[n]` turns a version-n save into a version-(n + 1) save. None yet: the first
 * release is version 1. When you change the save shape after a release:
 *
 *   1. bump SAVE_VERSION in schema.ts (say to 2);
 *   2. add `1: (raw) => ({ ...raw, newField: defaultValue })` here;
 *   3. add a test that a version-1 save loads with the new field.
 *
 * Never edit a migration after release: players' saves depend on it.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

/** Parses an untrusted, possibly old save into the current {@link SaveData} shape. */
export function parseSave(raw: unknown, now: number): SaveData {
  return sanitizeSave(runMigrations(raw, SAVE_VERSION, MIGRATIONS), now);
}

export const SAVE_CODEC: SaveCodec<SaveData> = { parse: parseSave, create: createNewSave };
```

`src/game/data/ads.ts`

```ts
import type { AdRules } from '../../core/ads/adPolicy';

/**
 * Ad pacing for the Full Launch build (ads are compiled out of every other build). The rules
 * behind these numbers are in docs/playbook/05-ads.md; they are starting points to tune.
 *
 * The starting screens have one ad moment: a midgame ad at the break between a run and the
 * results (`PlayScene.endRun`). To add rewarded offers, name them here and give them rules:
 *
 *   export type RewardedKind = 'doubleReward' | 'extraLife';
 *   rewarded: {
 *     // On the results screen: "watch a video to double this run's reward".
 *     doubleReward: { minTotalRuns: 2, minIntervalMs: 3 * 60_000, minValue: 10 },
 *     // During a run, when it is lost: "watch a video to keep going". Once per run.
 *     extraLife: { minTotalRuns: 2, minIntervalMs: 5 * 60_000, duringRun: true },
 *   },
 *
 * then use `ads.canOffer(kind, runs, value)`, `ads.markOffered(kind)` and
 * `await ads.showRewarded()` (true only if the ad played to the end) in your scenes.
 */
export type RewardedKind = never;

export const AD_RULES: AdRules<RewardedKind> = {
  midgame: {
    minTotalRuns: 3,
    minSessionMs: 3 * 60_000,
    minIntervalMs: 3 * 60_000,
  },
  rewarded: {},
};
```

`src/game/data/strings.ts`

```ts
import { GAME_TITLE } from '../../config';

/**
 * Every player-facing string, in one place for future translation. Keep text short: icons and
 * numbers read faster than words, and long strings break small phone layouts.
 */
export const STRINGS = {
  title: GAME_TITLE,
  play: 'PLAY',
  finish: 'Finish',
  yourGameHere: 'Your game goes here',
  results: 'Run over',
  continue: 'Continue',
  runs: (runs: number) => `Runs played: ${String(runs)}`,
  saveRestored: 'Your last save was damaged: restored the previous one.',
  saveReset: 'Your save was damaged and could not be restored.',
} as const;
```

### 3. The screens

- `Boot` generates textures, calls `loadingStop` and opens `Home`. Keep it this direct: no menus between page load and the first run.
- `Play` calls `gameplayStart` when play starts. It runs the rules in fixed steps (put your game in `step(dt)`, or in an engine-free sim class under `src/game/sim/`). At the end it calls `gameplayStop`, books the run, plays the midgame ad at the break, then opens `Results`.
- `?demo=1` makes the screens press their own buttons, for recording the videos (09-store-assets).

`src/game/scenes/keys.ts`

```ts
/** Scene keys, in one place (the QA and store scripts use them too). */
export const SceneKey = {
  Boot: 'Boot',
  Home: 'Home',
  Play: 'Play',
  Results: 'Results',
  Cover: 'Cover',
} as const;
```

`src/game/scenes/backdrop.ts`

```ts
import type Phaser from 'phaser';

/** The shared background: a night-sky gradient with a few soft stars (seeded, so stable). */
export function drawBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number): void {
  g.clear();
  g.fillGradientStyle(0x1d3a6e, 0x1d3a6e, 0x0b1630, 0x0b1630, 1);
  g.fillRect(0, 0, width, height);
  let seed = 11;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const count = Math.round((width * height) / 9000);
  for (let i = 0; i < count; i++) {
    g.fillStyle(0xffffff, 0.15 + next() * 0.35);
    g.fillCircle(next() * width, next() * height * 0.85, 0.8 + next() * 1.8);
  }
}
```

`src/game/scenes/BootScene.ts`

```ts
import Phaser from 'phaser';
import { markOnce, PerfMark } from '../../core/perf';
import { DEV_COVER } from '../../engine/debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { generateUiIcons } from '../../engine/ui/icons';
import { SceneKey } from './keys';

/**
 * First scene: generates every texture in code (there is nothing to download), tells the
 * platform loading is over, and goes straight to the home screen: one tap from playing.
 * Generate your game's own textures here too (rarely used ones lazily, on first use).
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKey.Boot);
  }

  create(): void {
    markOnce(PerfMark.texturesStart);
    generateUiIcons(this);
    markOnce(PerfMark.texturesReady);
    getEngineContext(this).platform.loadingStop();
    this.scene.start(DEV_COVER ? SceneKey.Cover : SceneKey.Home);
  }
}
```

`src/game/scenes/HomeScene.ts`

```ts
import Phaser from 'phaser';
import { markOnce, PerfMark } from '../../core/perf';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO } from '../../engine/debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { IconButton } from '../../engine/ui/IconButton';
import { IconKey } from '../../engine/ui/icons';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { showToast } from '../../engine/ui/toast';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

let loadNoticeShown = false;

/**
 * The start screen: title, PLAY one tap (or Space) away, sound and music toggles. Keep it this
 * direct: no menus between page load and the first run (CrazyGames conversion metric).
 */
export class HomeScene extends ResponsiveScene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private playButton!: Button;
  private soundButton!: IconButton;
  private musicButton!: IconButton;
  private starting = false;

  constructor() {
    super(SceneKey.Home);
  }

  create(): void {
    const { audio, scaler } = getEngineContext(this);
    const { session } = getGameContext(this);
    const vp = scaler.viewport;
    this.starting = false;

    this.backdrop = this.add.graphics();
    this.title = addText(this, 0, 0, STRINGS.title, { size: 64, strokeThickness: 10 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
    this.playButton = new Button(
      this,
      0,
      0,
      { width: 300, height: 104, label: STRINGS.play, fontSize: 52 },
      vp,
      () => {
        this.play();
      },
    );
    this.tweens.add({
      targets: this.playButton,
      scale: 1.06,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.soundButton = new IconButton(this, 0, 0, IconKey.sound, 58, () => {
      const on = !session.data.settings.sound;
      session.setSound(on);
      audio.setSoundEnabled(on);
      this.soundButton.setOff(!on);
    }).setOff(!audio.soundEnabled);
    this.musicButton = new IconButton(this, 0, 0, IconKey.music, 58, () => {
      const on = !session.data.settings.music;
      session.setMusic(on);
      audio.setMusicEnabled(on);
      this.musicButton.setOff(!on);
    }).setOff(!audio.musicEnabled);

    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.play();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.play();
    });

    audio.startMusic();
    audio.setMusicIntensity(0.1);
    this.enableResponsiveLayout();
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      markOnce(PerfMark.firstFrame);
    });

    if (!loadNoticeShown) {
      loadNoticeShown = true;
      if (session.loadStatus === 'restoredFromBackup') showToast(this, STRINGS.saveRestored, vp);
      if (session.loadStatus === 'resetAfterCorruption') showToast(this, STRINGS.saveReset, vp);
    }
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(1200, () => {
        this.play();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.title.setScale(1).setPosition(cx, vp.height * 0.3);
    if (this.title.width > vp.width - 40) this.title.setScale((vp.width - 40) / this.title.width);
    this.playButton.setPosition(cx, vp.height * 0.6);
    this.soundButton.setPosition(48, 48);
    this.musicButton.setPosition(48 + 70, 48);
  }

  private play(): void {
    if (this.starting || getGameContext(this).ads.busy) return;
    this.starting = true;
    this.scene.start(SceneKey.Play);
  }
}
```

`src/game/scenes/PlayScene.ts`

```ts
import Phaser from 'phaser';
import { FixedStepRunner } from '../../core/fixedStep';
import { markOnce, PerfMark } from '../../core/perf';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO, DEV_TIME_SCALE } from '../../engine/debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

/** Simulation step: game rules advance in fixed steps, whatever the frame rate. */
const STEP = 1 / 60;

/**
 * An empty run: replace its contents with your game. What it already does correctly, and what
 * your game must keep doing:
 * - `gameplayStart` when play starts (and when it resumes after a break);
 * - a fixed-step update loop (put your simulation in `step`);
 * - at the end: `gameplayStop`, book the run, the midgame ad break, then the results.
 */
export class PlayScene extends ResponsiveScene {
  private readonly runner = new FixedStepRunner(STEP);
  private playing = false;
  private elapsed = 0;
  private backdrop!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.Text;
  private timer!: Phaser.GameObjects.Text;
  private finishButton!: Button;

  constructor() {
    super(SceneKey.Play);
  }

  create(): void {
    const { platform, audio, scaler } = getEngineContext(this);
    const { ads } = getGameContext(this);
    const vp = scaler.viewport;
    this.runner.reset();
    this.elapsed = 0;
    this.playing = true;

    this.backdrop = this.add.graphics();
    this.label = addText(
      this,
      0,
      0,
      STRINGS.yourGameHere,
      { size: 40, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);
    this.timer = addText(this, 0, 0, '0.0 s', { size: 28, color: UI_COLORS.textDim }, vp).setOrigin(
      0.5,
    );
    this.finishButton = new Button(
      this,
      0,
      0,
      { width: 260, height: 84, label: STRINGS.finish, fontSize: 36 },
      vp,
      () => {
        this.endRun();
      },
    );
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.endRun();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.endRun();
    });

    ads.startRun();
    platform.gameplayStart();
    audio.play('start');
    audio.setMusicIntensity(0.45);
    this.enableResponsiveLayout();
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      markOnce(PerfMark.firstPlay);
    });
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(8000, () => {
        this.endRun();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.label.setPosition(cx, vp.height * 0.42);
    this.timer.setPosition(cx, vp.height * 0.42 + 56);
    this.finishButton.setPosition(cx, vp.height * 0.78);
  }

  override update(_time: number, deltaMs: number): void {
    if (!this.playing) return;
    this.runner.advance((deltaMs / 1000) * DEV_TIME_SCALE, (dt) => {
      this.step(dt);
    });
    this.timer.setText(`${this.elapsed.toFixed(1)} s`);
  }

  /** One fixed simulation step: your game's rules go here (or in an engine-free sim class). */
  private step(dt: number): void {
    this.elapsed += dt;
  }

  private endRun(): void {
    if (!this.playing) return;
    this.playing = false;
    const { platform, audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    platform.gameplayStop();
    audio.play('end');
    const runs = session.finishRun();
    // The natural break: a midgame ad may play here (Full Launch build only).
    void ads.midgameBreak(runs).then(() => {
      this.scene.start(SceneKey.Results);
    });
  }
}
```

`src/game/scenes/ResultsScene.ts`

```ts
import type Phaser from 'phaser';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO } from '../../engine/debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

/**
 * After a run: show what the player achieved, then back home (Continue, Space or Enter).
 * Rewarded offers ("double your reward") belong here: see src/game/data/ads.ts.
 */
export class ResultsScene extends ResponsiveScene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private heading!: Phaser.GameObjects.Text;
  private runsText!: Phaser.GameObjects.Text;
  private continueButton!: Button;
  private leaving = false;

  constructor() {
    super(SceneKey.Results);
  }

  create(): void {
    const { audio, scaler } = getEngineContext(this);
    const { session } = getGameContext(this);
    const vp = scaler.viewport;
    this.leaving = false;

    this.backdrop = this.add.graphics();
    this.heading = addText(this, 0, 0, STRINGS.results, { size: 56, strokeThickness: 8 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
    this.runsText = addText(
      this,
      0,
      0,
      STRINGS.runs(session.data.runs),
      { size: 28, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);
    this.continueButton = new Button(
      this,
      0,
      0,
      { width: 300, height: 92, label: STRINGS.continue, fontSize: 36 },
      vp,
      () => {
        this.leave();
      },
    );
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.leave();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.leave();
    });
    audio.setMusicIntensity(0.2);
    this.enableResponsiveLayout();
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(3000, () => {
        this.leave();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.heading.setPosition(cx, vp.height * 0.3);
    this.runsText.setPosition(cx, vp.height * 0.3 + 64);
    this.continueButton.setPosition(cx, vp.height * 0.68);
  }

  private leave(): void {
    if (this.leaving || getGameContext(this).ads.busy) return;
    this.leaving = true;
    this.scene.start(SceneKey.Home);
  }
}
```

### 4. The store cover (dev only)

`CoverSceneBase` places the title outside CrazyGames' label zone and freezes the frame. You draw the background and the one focal point. Render it with `node tools/store/assets.mjs <devUrl> covers`, and add `zones` to see the label zone.

`src/game/scenes/CoverScene.ts`

```ts
import type Phaser from 'phaser';
import type { Rect } from '../../core/coverLayout';
import { CoverSceneBase } from '../../engine/CoverSceneBase';
import { drawBackdrop } from './backdrop';

/** The store cover (dev only, `?cover=1`): replace the placeholder hero with your game's. */
export class CoverScene extends CoverSceneBase {
  protected drawBackground(
    root: Phaser.GameObjects.Container,
    width: number,
    height: number,
  ): void {
    const g = this.add.graphics();
    drawBackdrop(g, width, height);
    root.add(g);
  }

  protected drawHero(root: Phaser.GameObjects.Container, area: Rect, unit: number): void {
    const cx = area.x + area.width / 2;
    const cy = area.y + area.height * 0.45;
    const g = this.add.graphics();
    for (let i = 8; i > 0; i--)
      g.fillStyle(0xffc83d, 0.045 * (9 - i)).fillCircle(cx, cy, unit * 0.03 * i);
    g.fillStyle(0xffc83d, 1).fillCircle(cx, cy, unit * 0.13);
    root.add(g);
  }
}
```

## After the files are in place

1. Run `npm run check`, then `npm run dev`. Check that you can play a run: Home → PLAY → Play → Finish → Results → Continue.
2. Run `node tools/qa/smoke.mjs http://localhost:5173/`.
3. Add a test in `tests/` for every rule you add to the session.
4. Commit, then continue with Phase 2 in [03-phases.md](03-phases.md).
