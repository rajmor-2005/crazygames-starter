import type Phaser from 'phaser';
import { addText } from './text';
import { UI_FILLS } from './theme';
import type { Viewport } from '../../core/viewport';

/** A message near the top of the screen that fades away by itself. */
export function showToast(
  scene: Phaser.Scene,
  message: string,
  viewport: Viewport,
  y = 120,
  holdMs = 4000,
): Phaser.GameObjects.Container {
  const maxWidth = Math.min(viewport.width - 40, 640);
  const text = addText(scene, 0, 0, message, { size: 22, strokeThickness: 0 }, viewport)
    .setOrigin(0.5)
    .setWordWrapWidth(maxWidth - 32);
  const bg = scene.add.graphics();
  const w = Math.min(maxWidth, text.width + 40);
  const h = text.height + 24;
  bg.fillStyle(UI_FILLS.panel, 0.92).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
  bg.lineStyle(3, UI_FILLS.affordable, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

  const toast = scene.add.container(viewport.width / 2, y, [bg, text]).setDepth(1000);
  toast.setScale(0.6).setAlpha(0);
  scene.tweens.add({ targets: toast, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
  scene.tweens.add({
    targets: toast,
    alpha: 0,
    delay: holdMs,
    duration: 400,
    onComplete: () => {
      toast.destroy();
    },
  });
  return toast;
}
