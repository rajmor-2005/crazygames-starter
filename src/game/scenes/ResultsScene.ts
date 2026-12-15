import type Phaser from 'phaser';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO } from '../../debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

/**
 * After a run: show what the player achieved, then back home (Continue, Space or Enter).
 * Rewarded offers ("double your reward") belong here: see src/game/data/ads.ts.
 */
export class ResultsScene extends ResponsiveScene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private heading!: Phaser.GameObjects.Text;
  private runsText!: Phaser.GameObjects.Text;
  private continueButton!: Button;
  private leaving = false;

  constructor() {
    super(SceneKey.Results);
  }

  create(): void {
    const { audio, scaler } = getEngineContext(this);
    const { session } = getGameContext(this);
    const vp = scaler.viewport;
    this.leaving = false;

    this.backdrop = this.add.graphics();
    this.heading = addText(this, 0, 0, STRINGS.results, { size: 56, strokeThickness: 8 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
    this.runsText = addText(
      this,
      0,
      0,
      STRINGS.runs(session.data.runs),
      { size: 28, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);
    this.continueButton = new Button(
      this,
      0,
      0,
      { width: 300, height: 92, label: STRINGS.continue, fontSize: 36 },
      vp,
      () => {
        this.leave();
      },
    );
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.leave();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.leave();
    });
    audio.setMusicIntensity(0.2);
    this.enableResponsiveLayout();
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(3000, () => {
        this.leave();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.heading.setPosition(cx, vp.height * 0.3);
    this.runsText.setPosition(cx, vp.height * 0.3 + 64);
    this.continueButton.setPosition(cx, vp.height * 0.68);
  }

  private leave(): void {
    if (this.leaving || getGameContext(this).ads.busy) return;
    this.leaving = true;
    this.scene.start(SceneKey.Home);
  }
}
