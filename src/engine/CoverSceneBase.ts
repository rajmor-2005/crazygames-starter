import type Phaser from 'phaser';
import { GAME_TITLE } from '../config';
import { coverShape, labelZone, titleArea, type Rect } from '../core/coverLayout';
import type { Viewport } from '../core/viewport';
import { ResponsiveScene } from './ResponsiveScene';
import { addText } from './ui/text';

/**
 * Base class for a game's store-cover scene (dev only: `?cover=1`, rendered at the required
 * sizes by tools/store/assets.mjs). It places the title (the only text allowed on a cover)
 * outside CrazyGames' label zone and freezes the frame; the game draws the background and the
 * one focal point. `&zones=1` outlines the label zone to check the result.
 *
 * Cover rules: docs/playbook/09-store-assets.md (one focal point, title only, no borders, not a
 * plain screenshot, consistent across sizes).
 */
export abstract class CoverSceneBase extends ResponsiveScene {
  private root: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Cover');
  }

  create(): void {
    this.prepare();
    this.enableResponsiveLayout();
  }

  /** Generate the textures the cover needs. */
  protected prepare(): void {
    // Nothing by default.
  }

  /** Fill the whole cover (sky, ground, scenery). Add every object to `root`. */
  protected abstract drawBackground(
    root: Phaser.GameObjects.Container,
    width: number,
    height: number,
  ): void;

  /** Draw the single focal point inside `area` (the space below the title). */
  protected abstract drawHero(root: Phaser.GameObjects.Container, area: Rect, unit: number): void;

  /** Title colours: a vertical gradient, an outline and a drop shadow. Override to restyle. */
  protected titleStyle(): { stops: readonly string[]; outline: string; shadow: string } {
    return { stops: ['#fff3a0', '#ffc83d', '#f07a1a'], outline: '#0b1630', shadow: '#050a18' };
  }

  protected layout(vp: Viewport): void {
    this.root?.destroy();
    const root = this.add.container(0, 0);
    this.root = root;
    const W = vp.width;
    const H = vp.height;
    const unit = Math.min(W, H);
    const margin = unit * 0.025;
    const portrait = coverShape(W, H) === 'portrait';

    this.drawBackground(root, W, H);

    const area = titleArea(W, H, margin);
    const style = this.titleStyle();
    const size = unit * (portrait ? 0.17 : 0.15);
    const title = addText(
      this,
      0,
      0,
      (portrait ? GAME_TITLE.split(' ') : [GAME_TITLE]).join('\n'),
      { size, strokeThickness: size * 0.16 },
      vp,
    )
      .setOrigin(0.5)
      .setAngle(-3)
      .setLineSpacing(-size * 0.18)
      .setStroke(style.outline, size * 0.16)
      .setShadow(0, size * 0.09, style.shadow, 0, true, true);
    const gradient = title.context.createLinearGradient(0, 0, 0, title.height);
    style.stops.forEach((colour, i) => {
      gradient.addColorStop(i / Math.max(1, style.stops.length - 1), colour);
    });
    title.setFill(gradient);
    if (title.displayWidth > area.width) title.setScale(area.width / title.displayWidth);
    title.setPosition(area.x + area.width / 2, area.y + title.displayHeight / 2);
    const titleBottom = title.y + title.displayHeight / 2;

    const heroTop = titleBottom + margin;
    this.drawHero(root, { x: 0, y: heroTop, width: W, height: H - heroTop }, unit);
    root.add(title);

    if (new URLSearchParams(window.location.search).has('zones')) {
      const zone = labelZone(W, H);
      root.add(
        this.add
          .rectangle(0, 0, zone.width, zone.height, 0x7e57c2, 0.55)
          .setOrigin(0, 0)
          .setStrokeStyle(3, 0xffffff, 0.9),
      );
    }

    // A still image: freeze the clock so a tween is never caught half-way.
    this.time.paused = true;
    this.tweens.pauseAll();
  }
}
