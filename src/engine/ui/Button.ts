import Phaser from 'phaser';
import type { Viewport } from '../../core/viewport';
import { getEngineContext } from '../context';
import { addText } from './text';
import { UI_COLORS, UI_FILLS } from './theme';

export interface ButtonOptions {
  /** Size in design units. Keep height ≥ 64 DU so it stays ≥ 44 CSS px on phones. */
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly fontSize?: number;
  readonly fill?: number;
  readonly shade?: number;
  /** Optional icon texture drawn left of the label (e.g. `IconKey.video` for rewarded ads). */
  readonly icon?: string;
}

/**
 * Rounded, squashy button. It responds on press (under 100 ms) and fires `onClick` on
 * release over the button, so a drag that leaves the button cancels the click.
 */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly icon: Phaser.GameObjects.Image | null;
  private pressed = false;
  private enabled = true;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly options: ButtonOptions,
    viewport: Viewport,
    private readonly onClick: () => void,
  ) {
    super(scene, x, y);
    this.bg = scene.add.graphics();
    this.label = addText(
      scene,
      0,
      -3,
      options.label,
      { size: options.fontSize ?? 36, strokeThickness: 6 },
      viewport,
    ).setOrigin(0.5);
    this.icon = options.icon
      ? scene.add
          .image(0, -3, options.icon)
          .setDisplaySize(options.height * 0.5, options.height * 0.5)
      : null;
    this.add(this.icon ? [this.bg, this.icon, this.label] : [this.bg, this.label]);
    this.redraw();
    this.centerContent();

    this.setSize(options.width, options.height);
    this.setInteractive({ useHandCursor: true });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.pressed = true;
      this.setScale(1.06, 0.9);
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
      if (this.enabled) this.onClick();
    });
    scene.add.existing(this);
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.5);
    return this;
  }

  setLabel(text: string): this {
    this.label.setText(text);
    this.centerContent();
    return this;
  }

  /** Centres the icon and label as one group. */
  private centerContent(): void {
    if (!this.icon) return;
    const gap = 10;
    const total = this.icon.displayWidth + gap + this.label.width;
    this.icon.setX(-total / 2 + this.icon.displayWidth / 2);
    this.label.setX(-total / 2 + this.icon.displayWidth + gap + this.label.width / 2);
  }

  private redraw(): void {
    const { width: w, height: h } = this.options;
    const radius = Math.min(22, h / 2);
    this.bg.clear();
    this.bg.fillStyle(0x000000, 0.25).fillRoundedRect(-w / 2, -h / 2 + 6, w, h, radius);
    this.bg
      .fillStyle(this.options.shade ?? UI_FILLS.buttonDark, 1)
      .fillRoundedRect(-w / 2, -h / 2, w, h, radius);
    this.bg
      .fillStyle(this.options.fill ?? UI_FILLS.button, 1)
      .fillRoundedRect(-w / 2, -h / 2, w, h - 7, radius);
    this.bg.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, h * 0.28, {
      tl: radius - 6,
      tr: radius - 6,
      bl: 4,
      br: 4,
    });
    this.label.setColor(UI_COLORS.text);
  }
}
