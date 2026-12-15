/**
 * Development-only scene that paints the store cover art at the window's size (loaded with a
 * dynamic import behind `?cover=1`, never part of production builds). `tools/store/assets.mjs`
 * screenshots it at 1920×1080, 800×1200 and 800×800.
 *
 * CrazyGames cover rules (docs/playbook/09-store-assets.md): one focal point, no text except
 * the title, no borders, not a plain screenshot, consistent across the sizes. The art below is a
 * placeholder: draw your game's hero moment instead, and keep the layout logic (title placement,
 * label zone).
 */
import type Phaser from 'phaser';
import { GAME_TITLE } from '../config';
import { createRng } from '../core/random';
import type { Viewport } from '../core/viewport';
import { ResponsiveScene } from '../engine/ResponsiveScene';
import { generateUiIcons } from '../engine/ui/icons';
import { addText } from '../engine/ui/text';
import { drawBackdrop } from '../game/scenes/backdrop';
import { SceneKey } from '../game/scenes/keys';

/**
 * CrazyGames overlays labels ("NEW", "HOT", …) on the top-left corner of covers. Measured from
 * the Developer Portal's "Show label zone" preview (2026-12-13), with a small safety margin.
 * The title never enters it. Re-measure if the portal's preview changes.
 */
export const LABEL_ZONES = {
  landscape: { w: 0.41, h: 0.21 },
  square: { w: 0.36, h: 0.31 },
  portrait: { w: 0.42, h: 0.11 },
} as const;

export type CoverShape = keyof typeof LABEL_ZONES;

export function coverShape(width: number, height: number): CoverShape {
  const aspect = width / height;
  return aspect >= 1.15 ? 'landscape' : aspect >= 0.8 ? 'square' : 'portrait';
}

export class CoverScene extends ResponsiveScene {
  private root: Phaser.GameObjects.Container | null = null;

  constructor() {
    super(SceneKey.Cover);
  }

  create(): void {
    generateUiIcons(this);
    this.enableResponsiveLayout();
  }

  protected layout(vp: Viewport): void {
    this.root?.destroy();
    const root = this.add.container(0, 0);
    this.root = root;
    const W = vp.width;
    const H = vp.height;
    const shape = coverShape(W, H);
    const unit = Math.min(W, H);
    const cx = W / 2;
    const zone = { right: W * LABEL_ZONES[shape].w, bottom: H * LABEL_ZONES[shape].h };
    const margin = unit * 0.025;
    const rng = createRng(7);

    const back = this.add.graphics();
    drawBackdrop(back, W, H);
    root.add(back);

    // The title (the only text allowed on a cover) is placed first, outside the label zone:
    // right of it on wide covers, below it on portrait ones.
    const titleSize = unit * (shape === 'portrait' ? 0.17 : 0.15);
    const lines = shape === 'portrait' ? GAME_TITLE.split(' ') : [GAME_TITLE];
    const title = addText(
      this,
      cx,
      0,
      lines.join('\n'),
      { size: titleSize, strokeThickness: titleSize * 0.16, color: '#ffd23f' },
      vp,
    )
      .setOrigin(0.5)
      .setAngle(-3)
      .setLineSpacing(-titleSize * 0.18)
      .setStroke('#0b1630', titleSize * 0.16)
      .setShadow(0, titleSize * 0.09, '#050a18', 0, true, true);
    const gradient = title.context.createLinearGradient(0, 0, 0, title.height);
    gradient.addColorStop(0, '#fff3a0');
    gradient.addColorStop(0.5, '#ffc83d');
    gradient.addColorStop(1, '#f07a1a');
    title.setFill(gradient);
    if (shape === 'portrait') {
      if (title.displayWidth > W * 0.92) title.setScale((W * 0.92) / title.displayWidth);
      title.setPosition(cx, zone.bottom + margin + title.displayHeight / 2);
    } else {
      const left = zone.right + margin;
      const right = W - margin;
      if (title.displayWidth > right - left) title.setScale((right - left) / title.displayWidth);
      title.setPosition((left + right) / 2, margin * 1.5 + title.displayHeight / 2);
    }
    const titleBottom = title.y + title.displayHeight / 2;

    // The single focal point (placeholder): one big glowing shape below the title. Replace it
    // with your game's main character or object, large and centred.
    const heroY = Math.max(titleBottom + unit * 0.3, H * 0.55);
    const glow = this.add.graphics();
    for (let i = 8; i > 0; i--) {
      glow.fillStyle(0xffc83d, 0.045 * (9 - i)).fillCircle(cx, heroY, unit * 0.05 * i * 0.6);
    }
    glow.fillStyle(0xffc83d, 1).fillCircle(cx, heroY, unit * 0.13);
    glow.fillStyle(0xfff3a0, 1).fillCircle(cx - unit * 0.04, heroY - unit * 0.04, unit * 0.04);
    root.add(glow);
    // A few small, dim shapes around it add depth without competing with the focal point.
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = cx + side * unit * rng.range(0.3, 0.55);
      const y = rng.range(titleBottom + unit * 0.05, H - unit * 0.1);
      root.add(this.add.circle(x, y, unit * rng.range(0.02, 0.04), 0x6fe3ff, 0.5));
    }
    root.add(title);

    // Development aid: `&zones=1` outlines the label zone to check the layout against it.
    if (new URLSearchParams(window.location.search).has('zones')) {
      root.add(
        this.add
          .rectangle(0, 0, zone.right, zone.bottom, 0x7e57c2, 0.55)
          .setOrigin(0, 0)
          .setStrokeStyle(3, 0xffffff, 0.9),
      );
    }

    // A still image: freeze the clock so a tween is never caught half-way.
    this.time.paused = true;
    this.tweens.pauseAll();
  }
}
