import Phaser from 'phaser';
import { markOnce, PerfMark } from '../../core/perf';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO } from '../../debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { IconButton } from '../../engine/ui/IconButton';
import { IconKey } from '../../engine/ui/icons';
import { addText } from '../../engine/ui/text';
import { UI_COLORS, UI_FILLS } from '../../engine/ui/theme';
import { showToast } from '../../engine/ui/toast';
import { STRINGS } from '../data/strings';
import { getGameContext } from '../context';
import { TextureKey } from '../textures';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

let loadNoticeShown = false;

/**
 * The start screen *is* the game's front door: title, PLAY one tap (or Space) away, the coin
 * count and one upgrade. No menus between page load and the first run.
 */
export class HomeScene extends ResponsiveScene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private best!: Phaser.GameObjects.Text;
  private coinIcon!: Phaser.GameObjects.Image;
  private coins!: Phaser.GameObjects.Text;
  private playButton!: Button;
  private upgradeButton!: Button;
  private upgradeCost!: Phaser.GameObjects.Text;
  private soundButton!: IconButton;
  private musicButton!: IconButton;
  private hero!: Phaser.GameObjects.Image;
  private upgradePulse: Phaser.Tweens.Tween | null = null;
  private starting = false;

  constructor() {
    super(SceneKey.Home);
  }

  create(): void {
    const { audio } = getEngineContext(this);
    const { session } = getGameContext(this);
    const vp = getEngineContext(this).scaler.viewport;
    this.starting = false;

    this.backdrop = this.add.graphics();
    this.hero = this.add.image(0, 0, TextureKey.coin).setDisplaySize(96, 96);
    this.tweens.add({
      targets: this.hero,
      y: '-=14',
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.title = addText(this, 0, 0, STRINGS.title, { size: 64, strokeThickness: 10 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
    this.best = addText(this, 0, 0, '', { size: 26, color: UI_COLORS.textDim }, vp).setOrigin(0.5);
    this.coinIcon = this.add.image(0, 0, TextureKey.coin).setDisplaySize(40, 40);
    this.coins = addText(this, 0, 0, '', { size: 32, strokeThickness: 6 }, vp).setOrigin(1, 0.5);

    this.playButton = new Button(
      this,
      0,
      0,
      { width: 300, height: 104, label: STRINGS.play, fontSize: 52 },
      vp,
      () => {
        this.play();
      },
    );
    this.tweens.add({
      targets: this.playButton,
      scale: 1.06,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.upgradeButton = new Button(
      this,
      0,
      0,
      {
        width: 380,
        height: 76,
        label: '',
        fontSize: 26,
        fill: UI_FILLS.buttonAlt,
        shade: UI_FILLS.buttonAltDark,
      },
      vp,
      () => {
        this.buyUpgrade();
      },
    );
    this.upgradeCost = addText(
      this,
      0,
      0,
      '',
      { size: 22, color: UI_COLORS.textDim },
      vp,
    ).setOrigin(0.5);

    this.soundButton = new IconButton(this, 0, 0, IconKey.sound, 58, () => {
      const on = !session.data.settings.sound;
      session.setSound(on);
      audio.setSoundEnabled(on);
      this.refresh();
    });
    this.musicButton = new IconButton(this, 0, 0, IconKey.music, 58, () => {
      const on = !session.data.settings.music;
      session.setMusic(on);
      audio.setMusicEnabled(on);
      this.refresh();
    });

    const keyboard = this.input.keyboard;
    keyboard?.on('keydown-SPACE', () => {
      this.play();
    });
    keyboard?.on('keydown-ENTER', () => {
      this.play();
    });
    const unsubscribe = session.subscribe(() => {
      this.refresh();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);

    audio.startMusic();
    audio.setMusicIntensity(0.1);
    this.refresh();
    this.enableResponsiveLayout();
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      markOnce(PerfMark.firstFrame);
    });

    if (!loadNoticeShown) {
      loadNoticeShown = true;
      if (session.loadStatus === 'restoredFromBackup') showToast(this, STRINGS.saveRestored, vp);
      if (session.loadStatus === 'resetAfterCorruption') showToast(this, STRINGS.saveReset, vp);
    }
    if (import.meta.env.DEV && DEV_DEMO) {
      this.time.delayedCall(1200, () => {
        this.play();
      });
    }
  }

  protected layout(vp: Viewport): void {
    const W = vp.width;
    const H = vp.height;
    const cx = W / 2;
    drawBackdrop(this.backdrop, W, H);
    const portrait = vp.orientation === 'portrait';
    this.title.setPosition(cx, H * (portrait ? 0.2 : 0.2));
    if (this.title.width > W - 40) this.title.setScale((W - 40) / this.title.width);
    else this.title.setScale(1);
    this.hero.setPosition(cx, H * (portrait ? 0.37 : 0.44));
    this.best.setPosition(cx, this.title.y + 54);
    this.playButton.setPosition(cx, H * (portrait ? 0.56 : 0.62));
    this.upgradeButton.setPosition(cx, H * (portrait ? 0.74 : 0.82));
    this.upgradeCost.setPosition(cx, this.upgradeButton.y + 56);
    this.coins.setPosition(W - 24, 40);
    this.coinIcon.setPosition(this.coins.x - this.coins.width - 28, 40);
    this.soundButton.setPosition(48, 48);
    this.musicButton.setPosition(48 + 70, 48);
  }

  private refresh(): void {
    const { session } = getGameContext(this);
    const { audio } = getEngineContext(this);
    const data = session.data;
    this.best.setText(data.bestScore > 0 ? STRINGS.best(data.bestScore) : '');
    this.coins.setText(STRINGS.coins(data.coins));
    this.coinIcon.setX(this.coins.x - this.coins.width - 28);
    const cost = session.nextUpgradeCost;
    this.upgradeButton.setLabel(STRINGS.upgrade(data.upgrades.basket));
    this.upgradeCost.setText(cost === null ? STRINGS.upgradeMax : STRINGS.upgradeCost(cost));
    this.upgradeButton.setEnabled(session.canAffordUpgrade);
    // The first upgrade the player can afford pulses: wordless onboarding for the shop.
    const pulse = session.canAffordUpgrade && data.upgrades.basket === 0;
    if (pulse && !this.upgradePulse) {
      this.upgradePulse = this.tweens.add({
        targets: this.upgradeButton,
        scale: 1.08,
        duration: 420,
        yoyo: true,
        repeat: -1,
      });
    } else if (!pulse && this.upgradePulse) {
      this.upgradePulse.stop();
      this.upgradePulse = null;
      this.upgradeButton.setScale(1);
    }
    this.soundButton.setOff(!audio.soundEnabled);
    this.musicButton.setOff(!audio.musicEnabled);
  }

  private buyUpgrade(): void {
    const { session } = getGameContext(this);
    const { audio } = getEngineContext(this);
    const result = session.buyUpgrade();
    if (!result.ok) {
      audio.play('denied');
      return;
    }
    audio.play('success');
    // A rare, big moment (the SDK asks for `happytime` to be used sparingly): the basket is
    // fully upgraded. It can happen only once per game. Replace with your game's milestones.
    if (session.nextUpgradeCost === null) getEngineContext(this).platform.happyTime();
    // Pop from a known state, so quick repeated buys never leave the button enlarged.
    this.tweens.killTweensOf(this.upgradeButton);
    this.upgradePulse = null;
    this.upgradeButton.setScale(1);
    this.tweens.add({ targets: this.upgradeButton, scale: 1.12, duration: 90, yoyo: true });
  }

  private play(): void {
    if (this.starting || getGameContext(this).ads.busy) return;
    this.starting = true;
    this.scene.start(SceneKey.Play);
  }
}
