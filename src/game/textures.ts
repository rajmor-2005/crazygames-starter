import type Phaser from 'phaser';

/** Texture keys of the placeholder game's procedural art. */
export const TextureKey = {
  coin: 'coin',
  gem: 'gem',
  hazard: 'hazard',
  basket: 'basket',
  heart: 'heart',
  spark: 'spark',
} as const;

/** Drawn at this size and scaled down: crisp at any zoom up to 2× DPR on big screens. */
const SIZE = 128;

function bake(
  scene: Phaser.Scene,
  key: string,
  draw: (g: Phaser.GameObjects.Graphics, s: number) => void,
  width = SIZE,
  height = SIZE,
): void {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({}, false);
  draw(g, width);
  g.generateTexture(key, width, height);
  g.destroy();
}

/**
 * All art is generated in code at boot: nothing to download, nothing to license. Generate
 * rarely used textures lazily instead of here if this ever gets slow (see
 * docs/playbook/07-performance.md).
 */
export function generateGameTextures(scene: Phaser.Scene): void {
  bake(scene, TextureKey.coin, (g, s) => {
    const c = s / 2;
    g.fillStyle(0xb86e00, 1).fillCircle(c, c + 4, c - 6);
    g.fillStyle(0xffc83d, 1).fillCircle(c, c, c - 6);
    g.lineStyle(8, 0xffe9a0, 1).strokeCircle(c, c, c - 26);
    g.fillStyle(0xffffff, 0.55).fillEllipse(c - 18, c - 22, 26, 16);
  });
  bake(scene, TextureKey.gem, (g, s) => {
    const c = s / 2;
    const top = 10;
    const mid = 46;
    const bottom = s - 8;
    g.fillStyle(0x1d9bd1, 1).fillPoints(
      [
        { x: c - 50, y: mid },
        { x: c + 50, y: mid },
        { x: c, y: bottom },
      ],
      true,
    );
    g.fillStyle(0x6fe3ff, 1).fillPoints(
      [
        { x: c - 30, y: top },
        { x: c + 30, y: top },
        { x: c + 50, y: mid },
        { x: c - 50, y: mid },
      ],
      true,
    );
    g.fillStyle(0xffffff, 0.6).fillTriangle(c - 22, top + 6, c, top + 6, c - 32, mid - 4);
  });
  bake(scene, TextureKey.hazard, (g, s) => {
    const c = s / 2;
    const spikes: { x: number; y: number }[] = [];
    for (let i = 0; i < 20; i++) {
      const r = i % 2 === 0 ? c - 4 : c - 22;
      const a = (i / 20) * Math.PI * 2;
      spikes.push({ x: c + Math.cos(a) * r, y: c + Math.sin(a) * r });
    }
    g.fillStyle(0x7a1020, 1).fillPoints(spikes, true);
    g.fillStyle(0xe5383b, 1).fillCircle(c, c, c - 24);
    g.fillStyle(0xffffff, 0.9)
      .fillCircle(c - 12, c - 6, 9)
      .fillCircle(c + 12, c - 6, 9);
    g.fillStyle(0x2b0a10, 1)
      .fillCircle(c - 10, c - 4, 5)
      .fillCircle(c + 14, c - 4, 5);
  });
  bake(
    scene,
    TextureKey.basket,
    (g, w) => {
      const h = 96;
      g.fillStyle(0x6b3d1e, 1).fillRoundedRect(8, 22, w - 16, h - 26, 18);
      g.fillStyle(0xa8642e, 1).fillRoundedRect(8, 22, w - 16, h - 36, 18);
      g.lineStyle(6, 0x6b3d1e, 1);
      for (let x = 40; x < w - 20; x += 36) g.lineBetween(x, 30, x - 10, h - 10);
      g.fillStyle(0xd88a45, 1).fillRoundedRect(0, 10, w, 24, 12);
    },
    256,
    96,
  );
  bake(scene, TextureKey.heart, (g, s) => {
    g.fillStyle(0xff4d6d, 1);
    g.fillCircle(s * 0.32, s * 0.38, s * 0.22).fillCircle(s * 0.68, s * 0.38, s * 0.22);
    g.fillTriangle(s * 0.12, s * 0.48, s * 0.88, s * 0.48, s * 0.5, s * 0.9);
    g.fillStyle(0xffffff, 0.5).fillCircle(s * 0.28, s * 0.32, s * 0.07);
  });
  bake(
    scene,
    TextureKey.spark,
    (g) => {
      g.fillStyle(0xffffff, 1).fillCircle(16, 16, 16);
    },
    32,
    32,
  );
}
