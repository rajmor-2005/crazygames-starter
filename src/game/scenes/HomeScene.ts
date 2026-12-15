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
import { UI_COLORS } from '../../engine/ui/theme';
import { showToast } from '../../engine/ui/toast';
import { getGameContext } from '../context';
import { STRINGS } from '../data/strings';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

let loadNoticeShown = false;

/**
 * The start screen: title, PLAY one tap (or Space) away, sound and music toggles. Keep it this
 * direct: no menus between page load and the first run (CrazyGames conversion metric).
 */
export class HomeScene extends ResponsiveScene {
  private backdrop!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private playButton!: Button;
  private soundButton!: IconButton;
  private musicButton!: IconButton;
  private starting = false;

  constructor() {
    super(SceneKey.Home);
  }

  create(): void {
    const { audio, scaler } = getEngineContext(this);
    const { session } = getGameContext(this);
    const vp = scaler.viewport;
    this.starting = false;

    this.backdrop = this.add.graphics();
    this.title = addText(this, 0, 0, STRINGS.title, { size: 64, strokeThickness: 10 }, vp)
      .setOrigin(0.5)
      .setColor(UI_COLORS.accent);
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
    this.soundButton = new IconButton(this, 0, 0, IconKey.sound, 58, () => {
      const on = !session.data.settings.sound;
      session.setSound(on);
      audio.setSoundEnabled(on);
      this.soundButton.setOff(!on);
    }).setOff(!audio.soundEnabled);
    this.musicButton = new IconButton(this, 0, 0, IconKey.music, 58, () => {
      const on = !session.data.settings.music;
      session.setMusic(on);
      audio.setMusicEnabled(on);
      this.musicButton.setOff(!on);
    }).setOff(!audio.musicEnabled);

    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (!event.repeat) this.play();
    });
    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (!event.repeat) this.play();
    });

    audio.startMusic();
    audio.setMusicIntensity(0.1);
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
    const cx = vp.width / 2;
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.title.setScale(1).setPosition(cx, vp.height * 0.3);
    if (this.title.width > vp.width - 40) this.title.setScale((vp.width - 40) / this.title.width);
    this.playButton.setPosition(cx, vp.height * 0.6);
    this.soundButton.setPosition(48, 48);
    this.musicButton.setPosition(48 + 70, 48);
  }

  private play(): void {
    if (this.starting || getGameContext(this).ads.busy) return;
    this.starting = true;
    this.scene.start(SceneKey.Play);
  }
}
