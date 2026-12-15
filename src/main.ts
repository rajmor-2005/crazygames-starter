import Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_ID, VIEWPORT_OPTIONS } from './config';
import { AdService } from './core/ads/AdService';
import { clock } from './core/clock';
import { markOnce, PerfMark } from './core/perf';
import { ADS_ENABLED, createPlatform } from './core/platform/build';
import { KeyValueSaveService } from './core/save/SaveService';
import { DEV_COVER, DEV_DEMO } from './debug/devFlags';
import { AudioService } from './engine/audio/AudioService';
import { setEngineContext } from './engine/context';
import { ResponsiveScaler } from './engine/ResponsiveScaler';
import { setGameContext } from './game/context';
import { BALANCE } from './game/data/balance';
import { AD_RULES } from './game/data/ads';
import { SAVE_CODEC } from './game/save/migrations';
import { BootScene } from './game/scenes/BootScene';
import { HomeScene } from './game/scenes/HomeScene';
import { PlayScene } from './game/scenes/PlayScene';
import { ResultsScene } from './game/scenes/ResultsScene';
import { GameSession } from './game/session';

function createGame(
  container: HTMLElement,
  scaler: ResponsiveScaler,
  devScenes: Phaser.Types.Scenes.SceneType[],
): Phaser.Game {
  const initial = scaler.viewport;
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: BACKGROUND_COLOR,
    banner: false,
    disableContextMenu: true,
    scale: {
      // We size the canvas ourselves (see ResponsiveScaler) to render at device resolution.
      mode: Phaser.Scale.NONE,
      width: initial.pixelWidth,
      height: initial.pixelHeight,
      zoom: 1 / initial.dpr,
      expandParent: false,
    },
    render: {
      antialias: true,
      roundPixels: false,
      powerPreference: 'high-performance',
    },
    input: { activePointers: 3 },
    // All audio is procedural Web Audio (src/engine/audio); Phaser's sound system is unused.
    audio: { noAudio: true },
    scene: [BootScene, HomeScene, PlayScene, ResultsScene, ...devScenes],
  });
}

async function main(): Promise<void> {
  markOnce(PerfMark.boot);
  const container = document.getElementById('game');
  if (!container) throw new Error('Missing #game container in index.html');

  // The SDK must finish initialising before anything else (it preloads the Data module save).
  const platform = createPlatform();
  await platform.init();
  platform.loadingStart();

  const saves = new KeyValueSaveService(platform.createStore(), GAME_ID, SAVE_CODEC);
  const session = GameSession.start(saves, () => clock.now());
  if (import.meta.env.DEV && DEV_DEMO) {
    // Attract mode (recordings): a few upgrades for a good-looking run, and coins to buy one
    // more on camera.
    session.debugAddCoins(400);
    for (let i = 0; i < 4; i++) session.buyUpgrade();
  }
  const scaler = new ResponsiveScaler(container, VIEWPORT_OPTIONS);
  const audio = new AudioService();
  audio.setMusicEnabled(session.data.settings.music);
  audio.setSoundEnabled(session.data.settings.sound);
  // Browsers (and iOS especially) only allow audio to start or resume inside a user gesture.
  const unlockAudio = () => {
    audio.unlock();
  };
  for (const type of ['pointerdown', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, unlockAudio, { passive: true });
  }
  // M toggles all sound from anywhere.
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyM' || event.repeat) return;
    const on = !(session.data.settings.music || session.data.settings.sound);
    session.setMusic(on);
    session.setSound(on);
    audio.setMusicEnabled(on);
    audio.setSoundEnabled(on);
  });
  // Development only: the store cover scene (?cover=1), never bundled into production.
  const devScenes: Phaser.Types.Scenes.SceneType[] =
    import.meta.env.DEV && DEV_COVER ? [(await import('./debug/CoverScene')).CoverScene] : [];
  const game = createGame(container, scaler, devScenes);

  // The platform's mute setting overrides the in-game toggles; an ad playing mutes too.
  let adPlaying = false;
  const applyPlatformMute = () => {
    audio.setPlatformMuted(platform.muted || adPlaying);
  };
  applyPlatformMute();
  platform.onMutedChange(applyPlatformMute);
  const ads = new AdService(platform, ADS_ENABLED, AD_RULES, () => clock.now(), {
    // From request to answer the UI is blocked; while the ad plays the game is paused and muted.
    onBusy: (busy) => {
      game.input.enabled = !busy;
      if (game.input.keyboard) game.input.keyboard.enabled = !busy;
    },
    onPlaying: (playing) => {
      adPlaying = playing;
      applyPlatformMute();
      if (playing) game.pause();
      else game.resume();
    },
  });
  setEngineContext(game, { scaler, platform, audio });
  setGameContext(game, { session, ads });

  // Progress for the platform (0–100, only moves forward). Here: the basket upgrade level.
  let reportedProgress = -1;
  const reportProgress = () => {
    const percent = Math.round((session.data.upgrades.basket / BALANCE.basket.maxLevel) * 100);
    if (percent <= reportedProgress) return;
    reportedProgress = percent;
    platform.reportProgress(percent);
  };
  reportProgress();
  session.subscribe(reportProgress);
  // The scale manager needs the booted canvas before it can be resized.
  game.events.once(Phaser.Core.Events.READY, () => {
    scaler.attach(game);
  });
  // Create the audio context in idle time once the home screen is up (see AudioService).
  const prepareAudio = () => {
    audio.prepare();
  };
  const whenFirstFrameDrawn = () => {
    if (performance.getEntriesByName(PerfMark.firstFrame).length > 0) {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(prepareAudio, { timeout: 1500 });
      } else {
        setTimeout(prepareAudio, 300);
      }
    } else {
      setTimeout(whenFirstFrameDrawn, 100);
    }
  };
  whenFirstFrameDrawn();

  // Save whenever the page is hidden or closed; silence audio while hidden.
  document.addEventListener('visibilitychange', () => {
    const hidden = document.visibilityState === 'hidden';
    audio.setHidden(hidden);
    if (hidden) session.persist();
  });
  window.addEventListener('pagehide', () => {
    session.persist();
  });

  if (import.meta.env.DEV) {
    // Handy in the browser console, and used by the QA and store scripts (dev builds only).
    Object.assign(window, { __dev: { game, session, clock, audio, ads, platform, scaler } });
    if (!DEV_COVER && !DEV_DEMO) {
      const { installDebugMenu } = await import('./debug/DebugMenu');
      installDebugMenu(session, { ads, platform });
    }
  }
}

main().catch((error: unknown) => {
  console.error('[boot] failed to start', error);
});
