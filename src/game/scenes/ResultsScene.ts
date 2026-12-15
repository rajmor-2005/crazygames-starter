import type Phaser from 'phaser';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO } from '../../debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { IconKey } from '../../engine/ui/icons';
import { addText } from '../../engine/ui/text';
import { UI_COLORS } from '../../engine/ui/theme';
import { showToast } from '../../engine/ui/toast';
import { STRINGS } from '../data/strings';
import { getGameContext } from '../context';
import type { RunReport } from '../session';
import { TextureKey } from '../textures';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

/**
 * The rewarded button and the button that skips it must look the same: same size, font and
 * colour (CrazyGames ad requirements). Only the video mark differs.
 */
const CHOICE_BUTTON = { width: 300, height: 92, fontSize: 36 } as const;

/**
 * The results of a run: the score and coins count up, a new best is celebrated, and — in the
 * Full Launch build, when the pacing allows — an optional "2× coins" rewarded video sits next
 * to an equally easy Continue. The player always chooses; nothing is forced.
 */
export class ResultsScene extends ResponsiveScene {
  private report!: RunReport;
  private backdrop!: Phaser.GameObjects.Graphics;
  private heading!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private coinsText!: Phaser.GameObjects.Text;
  private coinIcon!: Phaser.GameObjects.Image;
  private bestBadge: Phaser.GameObjects.Text | null = null;
  private continueButton!: Button;
  private doubleButton: Button | null = null;
  private notice: Phaser.GameObjects.Text | null = null;
  private shownCoins = 0;
  private leaving = false;

  constructor() {
    super(SceneKey.Results);
  }

  init(data: { report: RunReport }): void {
    this.report = data.report;
  }

  create(): void {
    const { audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    const vp = getEngineContext(this).scaler.viewport;
    const report = this.report;
    this.leaving = false;
    this.shownCoins = 0;
    this.doubleButton = null;
    this.notice = null;
    this.bestBadge = null;

    this.backdrop = this.add.graphics();
    this.heading = addText(
      this,
      0,
      0,
      STRINGS.results,
      { size: 40, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);
    this.scoreText = addText(this, 0, 0, '0', { size: 96, strokeThickness: 12 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
    this.coinIcon = this.add.image(0, 0, TextureKey.coin).setDisplaySize(44, 44);
    this.coinsText = addText(
      this,
      0,
      0,
      STRINGS.coinsEarned(0),
      { size: 36, strokeThickness: 6 },
      vp,
    ).setOrigin(0, 0.5);

    // Numbers always go up visibly: count the score and the coins up.
    const counter = { value: 0 };
    this.tweens.add({
      targets: counter,
      value: report.score,
      duration: Math.min(1200, 300 + report.score * 25),
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        this.scoreText.setText(String(Math.round(counter.value)));
      },
      onComplete: () => {
        this.countCoins(report.coins);
        if (report.newBest) this.celebrateBest();
      },
    });

    this.continueButton = new Button(
      this,
      0,
      0,
      { ...CHOICE_BUTTON, label: STRINGS.continue },
      vp,
      () => {
        this.leave();
      },
    );
    if (ads.canOffer('doubleCoins', session.data.runs, report.coins)) {
      ads.markOffered('doubleCoins');
      this.doubleButton = new Button(
        this,
        0,
        0,
        { ...CHOICE_BUTTON, label: STRINGS.doubleCoins, icon: IconKey.video },
        vp,
        () => {
          void this.watchForDouble();
        },
      );
    } else if (ads.offerBlocked('doubleCoins', session.data.runs, report.coins)) {
      ads.markOffered('doubleCoins');
      this.notice = addText(
        this,
        0,
        0,
        STRINGS.adBlocked,
        { size: 22, color: UI_COLORS.textDim },
        vp,
      ).setOrigin(0.5);
    }

    const keyboard = this.input.keyboard;
    keyboard?.on('keydown-SPACE', () => {
      this.leave();
    });
    keyboard?.on('keydown-ENTER', () => {
      this.leave();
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
    const W = vp.width;
    const H = vp.height;
    const cx = W / 2;
    drawBackdrop(this.backdrop, W, H);
    // Rows are stacked with fixed gaps (not screen fractions), so they never overlap.
    this.heading.setPosition(cx, H * 0.14);
    this.scoreText.setPosition(cx, H * 0.3);
    this.bestBadge?.setPosition(cx, this.badgeY);
    this.placeCoins();
    const y = Math.max(H * 0.72, this.coinsY + 100);
    if (this.doubleButton) {
      // Two equal choices side by side (stacked on narrow screens).
      if (W >= 680) {
        this.doubleButton.setPosition(cx - 160, y);
        this.continueButton.setPosition(cx + 160, y);
      } else {
        this.doubleButton.setPosition(cx, y - 56);
        this.continueButton.setPosition(cx, y + 56);
      }
    } else {
      this.continueButton.setPosition(cx, y);
    }
    this.notice?.setPosition(cx, y + 76);
  }

  /** Row of the NEW BEST badge (reserved even when there is none, so nothing jumps). */
  private get badgeY(): number {
    return this.viewport.height * 0.3 + 72;
  }

  private get coinsY(): number {
    return this.badgeY + 58;
  }

  private placeCoins(): void {
    const vp = this.viewport;
    const total = 44 + 12 + this.coinsText.width;
    const left = vp.width / 2 - total / 2;
    const y = this.coinsY;
    this.coinIcon.setPosition(left + 22, y);
    this.coinsText.setPosition(left + 56, y);
  }

  private countCoins(target: number): void {
    const { audio } = getEngineContext(this);
    const counter = { value: this.shownCoins };
    this.tweens.add({
      targets: counter,
      value: target,
      duration: 500,
      onUpdate: () => {
        const value = Math.round(counter.value);
        if (value !== this.shownCoins) audio.play('coin', 1 + (value % 8) * 0.03);
        this.shownCoins = value;
        this.coinsText.setText(STRINGS.coinsEarned(value));
        this.placeCoins();
      },
    });
  }

  private celebrateBest(): void {
    const { audio } = getEngineContext(this);
    const vp = this.viewport;
    audio.play('success');
    this.bestBadge = addText(
      this,
      vp.width / 2,
      this.badgeY,
      STRINGS.newBest,
      { size: 34, strokeThickness: 6 },
      vp,
    )
      .setOrigin(0.5)
      .setColor(UI_COLORS.good)
      .setScale(0.4);
    this.tweens.add({ targets: this.bestBadge, scale: 1, duration: 300, ease: 'Back.easeOut' });
  }

  private async watchForDouble(): Promise<void> {
    const { audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    const button = this.doubleButton;
    if (!button || ads.busy) return;
    const rewarded = await ads.showRewarded();
    if (!this.scene.isActive()) return;
    button.destroy();
    this.doubleButton = null;
    if (rewarded && session.doubleLastRun()) {
      audio.play('reward');
      this.countCoins(this.report.coins * 2);
    } else {
      showToast(this, STRINGS.noVideo, this.viewport);
    }
    this.layout(this.viewport);
  }

  private leave(): void {
    if (this.leaving || getGameContext(this).ads.busy) return;
    this.leaving = true;
    this.scene.start(SceneKey.Home);
  }
}
