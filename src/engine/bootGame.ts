import Phaser from 'phaser';
import type { AdRules } from '../core/ads/adPolicy';
import { AdService } from '../core/ads/AdService';
import { clock } from '../core/clock';
import { markOnce, PerfMark } from '../core/perf';
import { ADS_ENABLED, createPlatform } from '../core/platform/build';
import type { PlatformService } from '../core/platform/PlatformService';
import type { ViewportOptions } from '../core/viewport';
import { AudioService } from './audio/AudioService';
import { setEngineContext } from './context';
import type { DebugAction } from './debug/DebugMenu';
import { DEV_COVER, DEV_DEMO } from './debug/devFlags';
import { ResponsiveScaler } from './ResponsiveScaler';

/** What the start-up wiring needs from the game's own session (progress) object. */
export interface BootSession {
  readonly data: { readonly settings: { readonly music: boolean; readonly sound: boolean } };
  setMusic(on: boolean): void;
  setSound(on: boolean): void;
  /** Saves now. Called when the page is hidden or closed. */
  persist(): void;
}

export interface BootOptions<S extends BootSession, K extends string> {
  /** The element the canvas goes into (index.html: `<div id="game">`). */
  readonly containerId?: string;
  readonly backgroundColor: string;
  readonly viewport: ViewportOptions;
  /** The game's scenes; the first one starts (usually a Boot scene). */
  readonly scenes: Phaser.Types.Scenes.SceneType[];
  /** Dev-only scenes for `?cover=1` (a CoverSceneBase subclass), loaded only then. */
  readonly coverScene?: () => Promise<Phaser.Types.Scenes.SceneType>;
  /** Builds the game's session from the platform's store (Data module or localStorage). */
  readonly createSession: (platform: PlatformService) => S;
  /** Ad pacing rules (the game's src/game/data/ads.ts). */
  readonly adRules: AdRules<K>;
  /**
   * Runs right after the game is created, before its first frame: set the game's own context
   * (session, ads) here, so every scene can read it.
   */
  readonly onCreate?: (booted: BootedGame<S, K>) => void;
  /** The game's own cheats for the dev-only debug menu. */
  readonly debugActions?: (session: S) => readonly DebugAction[];
}

export interface BootedGame<S extends BootSession, K extends string> {
  readonly game: Phaser.Game;
  readonly platform: PlatformService;
  readonly session: S;
  readonly audio: AudioService;
  readonly ads: AdService<K>;
  readonly scaler: ResponsiveScaler;
}

/**
 * Starts a Phaser game the CrazyGames way, so every game gets the same, tested wiring:
 * - the SDK initialises before anything else (it preloads the Data module save), then
 *   `loadingStart` (the Boot scene calls `loadingStop`);
 * - the canvas renders at device resolution and follows every resize (any iframe, rotation);
 * - audio starts only from a user gesture; its context is created in idle time after the first
 *   frame; M toggles all sound; the platform's mute setting and a playing ad override toggles;
 * - an ad request blocks input; a playing ad pauses and mutes the game;
 * - the session is saved when the page is hidden or closed; audio is suspended while hidden;
 * - dev builds only: `window.__dev` hooks (QA and store scripts), the debug menu, `?cover=1`.
 *
 * The game's main.ts sets its own context (session, ads) in `onCreate`.
 */
export async function bootGame<S extends BootSession, K extends string>(
  options: BootOptions<S, K>,
): Promise<BootedGame<S, K>> {
  markOnce(PerfMark.boot);
  const container = document.getElementById(options.containerId ?? 'game');
  if (!container) throw new Error('Missing the game container in index.html');

  const platform = createPlatform();
  await platform.init();
  platform.loadingStart();

  const session = options.createSession(platform);
  const scaler = new ResponsiveScaler(container, options.viewport);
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

  const cover = import.meta.env.DEV && DEV_COVER && options.coverScene;
  const scenes = cover ? [...options.scenes, await cover()] : options.scenes;
  const initial = scaler.viewport;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: options.backgroundColor,
    banner: false,
    disableContextMenu: true,
    // We size the canvas ourselves (ResponsiveScaler) to render at device resolution.
    scale: {
      mode: Phaser.Scale.NONE,
      width: initial.pixelWidth,
      height: initial.pixelHeight,
      zoom: 1 / initial.dpr,
      expandParent: false,
    },
    render: { antialias: true, roundPixels: false, powerPreference: 'high-performance' },
    input: { activePointers: 3 },
    // All audio is procedural Web Audio (src/engine/audio); Phaser's sound system is unused.
    audio: { noAudio: true },
    scene: scenes,
  });

  // The platform's mute setting overrides the in-game toggles; an ad playing mutes too.
  let adPlaying = false;
  const applyPlatformMute = () => {
    audio.setPlatformMuted(platform.muted || adPlaying);
  };
  applyPlatformMute();
  platform.onMutedChange(applyPlatformMute);
  const ads = new AdService(platform, ADS_ENABLED, options.adRules, () => clock.now(), {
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
  const booted: BootedGame<S, K> = { game, platform, session, audio, ads, scaler };
  options.onCreate?.(booted);

  // The scale manager needs the booted canvas before it can be resized.
  game.events.once(Phaser.Core.Events.READY, () => {
    scaler.attach(game);
  });
  // Create the audio context in idle time once the first screen is drawn (see AudioService).
  const whenFirstFrameDrawn = () => {
    if (performance.getEntriesByName(PerfMark.firstFrame).length === 0) {
      setTimeout(whenFirstFrameDrawn, 100);
      return;
    }
    const prepare = () => {
      audio.prepare();
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(prepare, { timeout: 1500 });
    else setTimeout(prepare, 300);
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
    // The QA and store scripts (tools/) drive the game through these hooks.
    Object.assign(window, { __dev: { game, session, clock, audio, ads, platform, scaler } });
    if (!DEV_COVER && !DEV_DEMO) {
      const { installDebugMenu } = await import('./debug/DebugMenu');
      installDebugMenu({ ads, platform, actions: options.debugActions?.(session) ?? [] });
    }
  }
  return booted;
}
