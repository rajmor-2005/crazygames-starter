import type Phaser from 'phaser';

/** The shared background: a night-sky gradient with a few soft stars (seeded, so stable). */
export function drawBackdrop(g: Phaser.GameObjects.Graphics, width: number, height: number): void {
  g.clear();
  g.fillGradientStyle(0x1d3a6e, 0x1d3a6e, 0x0b1630, 0x0b1630, 1);
  g.fillRect(0, 0, width, height);
  let seed = 11;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const count = Math.round((width * height) / 9000);
  for (let i = 0; i < count; i++) {
    g.fillStyle(0xffffff, 0.15 + next() * 0.35);
    g.fillCircle(next() * width, next() * height * 0.85, 0.8 + next() * 1.8);
  }
}
