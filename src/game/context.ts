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
