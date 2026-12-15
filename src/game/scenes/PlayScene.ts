import Phaser from 'phaser';
import { FixedStepRunner } from '../../core/fixedStep';
import { markOnce, PerfMark } from '../../core/perf';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO, DEV_TIME_SCALE } from '../../debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

/** Simulation step: game rules advance in fixed steps, whatever the frame rate. */
const STEP = 1 / 60;

/**
 * An empty run: replace its contents with your game. What it already does correctly, and what
 * your game must keep doing:
 * - `gameplayStart` when play starts (and when it resumes after a break);
 * - a fixed-step update loop (put your simulation in `step`);
 * - at the end: `gameplayStop`, book the run, the midgame ad break, then the results.
 */
export class PlayScene extends ResponsiveScene {
  private readonly runner = new FixedStepRunner(STEP);
  private playing = false;
  private elapsed = 0;
  private backdrop!: Phaser.GameObjects.Graphics;
  private label!: Phaser.GameObjects.Text;
  private timer!: Phaser.GameObjects.Text;
  private finishButton!: Button;

  constructor() {
    super(SceneKey.Play);
  }

  create(): void {
    const { platform, audio, scaler } = getEngineContext(this);
    const { ads } = getGameContext(this);
    const vp = scaler.viewport;
    this.runner.reset();
    this.elapsed = 0;
    this.playing = true;

    this.backdrop = this.add.graphics();
    this.label = addText(
      this,
      0,
      0,
      STRINGS.yourGameHere,
      { size: 40, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);
    this.timer = addText(this, 0, 0, '0.0 s', { size: 28, color: UI_COLORS.textDim }, vp).setOrigin(
      0.5,
    );
    this.finishButton = new Button(
      this,
      0,
      0,
      { width: 260, height: 84, label: STRINGS.finish, fontSize: 36 },
      vp,
      () => {
        this.endRun();
      },
    );
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.endRun();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.endRun();
    });

    ads.startRun();
    platform.gameplayStart();
    audio.play('start');
    audio.setMusicIntensity(0.45);
    this.enableResponsiveLayout();
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      markOnce(PerfMark.firstPlay);
    });
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(8000, () => {
        this.endRun();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.label.setPosition(cx, vp.height * 0.42);
    this.timer.setPosition(cx, vp.height * 0.42 + 56);
    this.finishButton.setPosition(cx, vp.height * 0.78);
  }

  override update(_time: number, deltaMs: number): void {
    if (!this.playing) return;
    this.runner.advance((deltaMs / 1000) * DEV_TIME_SCALE, (dt) => {
      this.step(dt);
    });
    this.timer.setText(`${this.elapsed.toFixed(1)} s`);
  }

  /** One fixed simulation step: your game's rules go here (or in an engine-free sim class). */
  private step(dt: number): void {
    this.elapsed += dt;
  }

  private endRun(): void {
    if (!this.playing) return;
    this.playing = false;
    const { platform, audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    platform.gameplayStop();
    audio.play('end');
    const runs = session.finishRun();
    // The natural break: a midgame ad may play here (Full Launch build only).
    void ads.midgameBreak(runs).then(() => {
      this.scene.start(SceneKey.Results);
    });
  }
}
