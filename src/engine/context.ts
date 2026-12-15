import type Phaser from 'phaser';
import type { PlatformService } from '../core/platform/PlatformService';
import type { AudioService } from './audio/AudioService';
import type { ResponsiveScaler } from './ResponsiveScaler';

/** Engine-level services shared by every scene, stored once in the game registry. */
export interface EngineContext {
  readonly scaler: ResponsiveScaler;
  readonly platform: PlatformService;
  readonly audio: AudioService;
}

const ENGINE_CONTEXT_KEY = 'engine:context';

export function setEngineContext(game: Phaser.Game, context: EngineContext): void {
  game.registry.set(ENGINE_CONTEXT_KEY, context);
}

export function getEngineContext(scene: Phaser.Scene): EngineContext {
  const context = scene.registry.get(ENGINE_CONTEXT_KEY) as EngineContext | undefined;
  if (!context) throw new Error('EngineContext has not been initialised');
  return context;
}
