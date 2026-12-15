import type Phaser from 'phaser';

/** Texture keys of the generated UI icons. */
export const IconKey = {
  sound: 'icon-sound',
  music: 'icon-music',
  /** A red slash drawn over another icon to show "off". */
  muted: 'icon-muted',
  /** The rewarded-video mark: put it on every button that plays an ad. */
  video: 'icon-video',
} as const;

const SIZE = 96;

function bake(scene: Phaser.Scene, key: string, draw: (g: Phaser.GameObjects.Graphics) => void) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({}, false);
  draw(g);
  g.generateTexture(key, SIZE, SIZE);
  g.destroy();
}

/**
 * Draws the UI icons into textures once (no image files to download). Icons are white so a
 * tint can recolour them.
 */
export function generateUiIcons(scene: Phaser.Scene): void {
  bake(scene, IconKey.sound, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(14, 36, 18, 24);
    g.fillTriangle(30, 36, 54, 14, 54, 82);
    g.fillTriangle(30, 60, 54, 82, 30, 36);
    g.lineStyle(7, 0xffffff, 1);
    g.beginPath();
    g.arc(56, 48, 16, -0.9, 0.9);
    g.strokePath();
    g.beginPath();
    g.arc(56, 48, 30, -0.9, 0.9);
    g.strokePath();
  });
  bake(scene, IconKey.music, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(30, 72, 26, 20);
    g.fillEllipse(70, 62, 26, 20);
    g.fillRect(38, 18, 8, 56);
    g.fillRect(78, 10, 8, 54);
    g.fillPoints(
      [
        { x: 38, y: 18 },
        { x: 86, y: 8 },
        { x: 86, y: 22 },
        { x: 38, y: 32 },
      ],
      true,
    );
  });
  bake(scene, IconKey.muted, (g) => {
    g.lineStyle(12, 0xffffff, 1);
    g.lineBetween(14, 14, 82, 82);
    g.lineStyle(8, 0xe5383b, 1);
    g.lineBetween(14, 14, 82, 82);
  });
  bake(scene, IconKey.video, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(6, 20, 84, 56, 14);
    g.fillStyle(0x1d4fa8, 1);
    g.fillTriangle(38, 32, 38, 64, 64, 48);
  });
}
