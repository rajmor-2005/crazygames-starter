import Phaser from 'phaser';
import { getEngineContext } from '../context';
import { IconKey } from './icons';
import { UI_FILLS } from './theme';

/**
 * A square, wordless button (sound, music, menus). Optional red slash for "off" and a red dot
 * for "something new". At 58 DU it stays above the 44 px tap-target guideline on phones.
 */
export class IconButton extends Phaser.GameObjects.Container {
  private readonly slash: Phaser.GameObjects.Image;
  private readonly dot: Phaser.GameObjects.Graphics;
  private pressed = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    icon: string,
    size: number,
    onClick: () => void,
  ) {
    super(scene, x, y);
    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.25).fillRoundedRect(-size / 2, -size / 2 + 4, size, size, 14);
    bg.fillStyle(UI_FILLS.iconShade, 1).fillRoundedRect(-size / 2, -size / 2, size, size, 14);
    bg.fillStyle(UI_FILLS.icon, 1).fillRoundedRect(-size / 2, -size / 2, size, size - 5, 14);
    const image = scene.add.image(0, -2, icon).setDisplaySize(size * 0.62, size * 0.62);
    this.slash = scene.add
      .image(0, -2, IconKey.muted)
      .setDisplaySize(size * 0.62, size * 0.62)
      .setVisible(false);
    this.dot = scene.add.graphics();
    this.dot.fillStyle(UI_FILLS.newBadge, 1).fillCircle(size / 2 - 4, -size / 2 + 4, 9);
    this.dot.lineStyle(3, 0xffffff, 1).strokeCircle(size / 2 - 4, -size / 2 + 4, 9);
    this.dot.setVisible(false);
    this.add([bg, image, this.slash, this.dot]);
    this.setSize(size, size);
    this.setInteractive({ useHandCursor: true });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.pressed = true;
      this.setScale(0.92);
      getEngineContext(scene).audio.play('click');
    });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      this.pressed = false;
      this.setScale(1);
    });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      if (!this.pressed) return;
      this.pressed = false;
      this.setScale(1);
      onClick();
    });
    scene.add.existing(this);
  }

  setOff(off: boolean): this {
    this.slash.setVisible(off);
    return this;
  }

  setDot(visible: boolean): this {
    this.dot.setVisible(visible);
    return this;
  }
}
