import Phaser from 'phaser';
import { markOnce, PerfMark } from '../../core/perf';
import { DEV_COVER } from '../../debug/devFlags';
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
