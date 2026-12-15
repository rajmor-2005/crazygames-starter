import Phaser from 'phaser';
import type { Viewport } from '../core/viewport';
import { getEngineContext } from './context';
import { VIEWPORT_CHANGED } from './ResponsiveScaler';

/** Points a camera at the design-unit rectangle [0, vp.width] × [0, vp.height]. */
export function fitCameraToDesignUnits(
  camera: Phaser.Cameras.Scene2D.Camera,
  viewport: Viewport,
): void {
  camera.setViewport(0, 0, viewport.pixelWidth, viewport.pixelHeight);
  camera.setZoom(viewport.zoom);
  camera.centerOn(viewport.width / 2, viewport.height / 2);
}

/**
 * Base class for scenes that lay out in design units. Call {@link enableResponsiveLayout} at
 * the end of `create()`. {@link layout} then runs immediately and again after every resize.
 */
export abstract class ResponsiveScene extends Phaser.Scene {
  private currentViewport: Viewport | null = null;

  protected get viewport(): Viewport {
    if (!this.currentViewport) throw new Error('enableResponsiveLayout() has not been called');
    return this.currentViewport;
  }

  protected enableResponsiveLayout(): void {
    const onViewportChanged = (viewport: Viewport): void => {
      this.applyViewport(viewport);
    };
    this.game.events.on(VIEWPORT_CHANGED, onViewportChanged);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(VIEWPORT_CHANGED, onViewportChanged);
    });
    this.applyViewport(getEngineContext(this).scaler.viewport);
  }

  /** Sets up cameras for `viewport`. Default: the main camera shows design units. */
  protected fitCameras(viewport: Viewport): void {
    fitCameraToDesignUnits(this.cameras.main, viewport);
  }

  /** Position everything for `viewport` (sizes in design units). */
  protected abstract layout(viewport: Viewport): void;

  private applyViewport(viewport: Viewport): void {
    this.currentViewport = viewport;
    this.fitCameras(viewport);
    this.layout(viewport);
  }
}
