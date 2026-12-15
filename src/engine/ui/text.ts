import type Phaser from 'phaser';
import { FONT_FAMILY, UI_COLORS } from './theme';
import type { Viewport } from '../../core/viewport';

export interface TextOptions {
  /** Font size in design units. */
  readonly size: number;
  readonly color?: string;
  readonly bold?: boolean;
  readonly stroke?: string;
  /** Outline thickness in design units (0 = none). */
  readonly strokeThickness?: number;
  readonly align?: 'left' | 'center' | 'right';
}

/**
 * Texture resolution for text, so glyphs are rasterised at the camera zoom and stay crisp.
 * Rounded to quarter steps so tiny resizes do not re-render every label.
 */
export function textResolution(viewport: Viewport): number {
  return Math.min(4, Math.max(1, Math.ceil(viewport.zoom * 4) / 4));
}

/** Adds a text object sized in design units and rasterised for the current viewport. */
export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  content: string,
  options: TextOptions,
  viewport: Viewport,
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, content, {
    fontFamily: FONT_FAMILY,
    fontSize: `${options.size}px`,
    fontStyle: options.bold === false ? 'normal' : 'bold',
    color: options.color ?? UI_COLORS.text,
    stroke: options.stroke ?? UI_COLORS.outline,
    strokeThickness: options.strokeThickness ?? 0,
    align: options.align ?? 'center',
    resolution: textResolution(viewport),
  });
}
