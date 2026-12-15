import type Phaser from 'phaser';
import {
  computeViewport,
  sameViewport,
  type Viewport,
  type ViewportOptions,
} from '../core/viewport';

/** Emitted on `game.events` with the new {@link Viewport} whenever the canvas is resized. */
export const VIEWPORT_CHANGED = 'viewport-changed';

/**
 * Keeps the Phaser canvas matched to its container at device resolution.
 *
 * Phaser runs in `Scale.NONE` mode: we size the backing store ourselves (CSS size × DPR) and
 * set the scale-manager zoom to 1/DPR, so the canvas is displayed at exactly its CSS size.
 * Phaser keeps pointer input correct because it maps CSS → canvas pixels with the display
 * scale. Resizes come from a ResizeObserver (iframe resizes, fullscreen, rotation), with
 * window `resize` as a fallback, and from DPR changes (e.g. dragging between monitors).
 */
export class ResponsiveScaler {
  private current: Viewport;
  private game: Phaser.Game | null = null;
  private observer: ResizeObserver | null = null;
  private dprQuery: MediaQueryList | null = null;
  private readonly onResize = (): void => {
    this.apply(false);
  };
  private readonly onDprChange = (): void => {
    this.watchDpr();
    this.apply(false);
  };

  constructor(
    private readonly container: HTMLElement,
    private readonly options: ViewportOptions,
  ) {
    this.current = this.measure();
  }

  get viewport(): Viewport {
    return this.current;
  }

  /** Starts tracking size changes for `game`, whose initial size should be {@link viewport}. */
  attach(game: Phaser.Game): void {
    this.game = game;
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.onResize);
      this.observer.observe(this.container);
    }
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.watchDpr();
    this.apply(true);
  }

  detach(): void {
    this.observer?.disconnect();
    this.observer = null;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    if (this.dprQuery) listenToMediaQuery(this.dprQuery, this.onDprChange, false);
    this.dprQuery = null;
    this.game = null;
  }

  private measure(): Viewport {
    const rect = this.container.getBoundingClientRect();
    return computeViewport(rect.width, rect.height, window.devicePixelRatio, this.options);
  }

  private watchDpr(): void {
    if (this.dprQuery) listenToMediaQuery(this.dprQuery, this.onDprChange, false);
    if (typeof window.matchMedia !== 'function') return;
    this.dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    listenToMediaQuery(this.dprQuery, this.onDprChange, true);
  }

  private apply(force: boolean): void {
    const game = this.game;
    if (!game) return;
    const next = this.measure();
    if (!force && sameViewport(next, this.current)) return;
    this.current = next;

    // Order matters: resize() sets the backing store; setZoom() then always rewrites the
    // canvas CSS size and refreshes input bounds (see Phaser ScaleManager.updateScale).
    game.scale.resize(next.pixelWidth, next.pixelHeight);
    game.scale.setZoom(1 / next.dpr);
    game.events.emit(VIEWPORT_CHANGED, next);
  }
}

/** The pre-2020 MediaQueryList API, still the only one in Safari before 14 (iOS 13). */
interface LegacyMediaQueryList {
  addListener(listener: () => void): void;
  removeListener(listener: () => void): void;
}

/** Adds or removes a change listener, falling back to the legacy API on old Safari. */
function listenToMediaQuery(query: MediaQueryList, listener: () => void, add: boolean): void {
  if (typeof query.addEventListener === 'function') {
    if (add) query.addEventListener('change', listener);
    else query.removeEventListener('change', listener);
    return;
  }
  const legacy = query as unknown as LegacyMediaQueryList;
  if (add) legacy.addListener(listener);
  else legacy.removeListener(listener);
}
