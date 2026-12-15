import Phaser from 'phaser';
import { FixedStepRunner } from '../../core/fixedStep';
import { markOnce, PerfMark } from '../../core/perf';
import { randomSeed } from '../../core/random';
import type { Viewport } from '../../core/viewport';
import { DEV_DEMO, DEV_TIME_SCALE } from '../../debug/devFlags';
import { getEngineContext } from '../../engine/context';
import { ResponsiveScene } from '../../engine/ResponsiveScene';
import { Button } from '../../engine/ui/Button';
import { IconKey } from '../../engine/ui/icons';
import { addText } from '../../engine/ui/text';
import { UI_COLORS, UI_FILLS } from '../../engine/ui/theme';
import { BALANCE } from '../data/balance';
import { STRINGS } from '../data/strings';
import { getGameContext } from '../context';
import { autopilotTarget, CatchSim, type FallingItem, type SimEvent } from '../sim/catchSim';
import { TextureKey } from '../textures';
import { drawBackdrop } from './backdrop';
import { SceneKey } from './keys';

const STEP = 1 / 60;

/**
 * The rewarded "+1 life" and "No thanks" must look the same: same size, font and colour
 * (CrazyGames ad requirements). Only the video mark differs.
 */
const OFFER_BUTTON = { width: 340, height: 80, fontSize: 32 } as const;

type Phase = 'playing' | 'offer' | 'ending';

/**
 * One run: the engine-free {@link CatchSim} runs at a fixed 60 Hz, this scene only draws it
 * (interpolated) and turns its events into juice. Platform events: `gameplayStart` when play
 * starts or resumes, `gameplayStop` at every break (offer, end of run).
 */
export class PlayScene extends ResponsiveScene {
  private sim!: CatchSim;
  private readonly runner = new FixedStepRunner(STEP);
  private phase: Phase = 'playing';
  private backdrop!: Phaser.GameObjects.Graphics;
  private basket!: Phaser.GameObjects.Image;
  private readonly sprites = new Map<number, Phaser.GameObjects.Image>();
  private readonly pool: Phaser.GameObjects.Image[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];
  private timeBar!: Phaser.GameObjects.Graphics;
  private hint: Phaser.GameObjects.Text | null = null;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private offer: Phaser.GameObjects.Container | null = null;
  private keys: Record<'left' | 'right' | 'a' | 'd', Phaser.Input.Keyboard.Key> | null = null;
  private streak = 0;
  /**
   * The play field is a column at most 1.1× as wide as it is tall, centred: the game plays the
   * same in landscape and portrait (wide screens get side margins, not an easier game).
   */
  private fieldLeft = 0;
  private fieldWidth = 1;
  private fieldSides!: Phaser.GameObjects.Graphics;

  constructor() {
    super(SceneKey.Play);
  }

  create(): void {
    const { platform, audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    const vp = getEngineContext(this).scaler.viewport;
    this.sim = new CatchSim(session.data.upgrades.basket, randomSeed());
    this.runner.reset();
    this.phase = 'playing';
    this.sprites.clear();
    this.pool.length = 0;
    this.streak = 0;
    this.offer = null;

    this.backdrop = this.add.graphics();
    this.fieldSides = this.add.graphics().setDepth(1);
    this.basket = this.add.image(0, 0, TextureKey.basket).setDepth(5);
    this.sparks = this.add
      .particles(0, 0, TextureKey.spark, {
        speed: { min: 80, max: 260 },
        lifespan: 450,
        scale: { start: 0.5, end: 0 },
        gravityY: 500,
        emitting: false,
      })
      .setDepth(6);
    this.scoreText = addText(this, 0, 0, '0', { size: 48, strokeThickness: 8 }, vp)
      .setOrigin(0.5, 0)
      .setDepth(10);
    this.hearts = Array.from({ length: BALANCE.run.lives }, () =>
      this.add.image(0, 0, TextureKey.heart).setDisplaySize(40, 40).setDepth(10),
    );
    this.timeBar = this.add.graphics().setDepth(10);
    const demo = import.meta.env.DEV && DEV_DEMO;
    if (session.data.runs === 0 && !demo) {
      // Wordless tutorial on the very first run: it disappears once the player steers.
      this.hint = addText(this, 0, 0, STRINGS.hintKeys, { size: 72, strokeThickness: 10 }, vp)
        .setOrigin(0.5)
        .setDepth(10)
        .setColor(UI_COLORS.accent);
      this.tweens.add({ targets: this.hint, x: '+=40', duration: 500, yoyo: true, repeat: -1 });
    }

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      this.steerTo(p);
    });
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.steerTo(p);
    });
    const keyboard = this.input.keyboard;
    if (keyboard) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      this.keys = {
        left: keyboard.addKey(K.LEFT),
        right: keyboard.addKey(K.RIGHT),
        a: keyboard.addKey(K.A),
        d: keyboard.addKey(K.D),
      };
    }

    ads.startRun();
    platform.gameplayStart();
    audio.play('start');
    audio.setMusicIntensity(0.45);
    this.enableResponsiveLayout();
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      markOnce(PerfMark.firstPlay);
    });
  }

  protected layout(vp: Viewport): void {
    drawBackdrop(this.backdrop, vp.width, vp.height);
    this.fieldWidth = Math.min(vp.width, vp.height * 1.1);
    this.fieldLeft = (vp.width - this.fieldWidth) / 2;
    this.fieldSides.clear().fillStyle(0x000000, 0.28);
    this.fieldSides.fillRect(0, 0, this.fieldLeft, vp.height);
    this.fieldSides.fillRect(this.fieldLeft + this.fieldWidth, 0, this.fieldLeft + 1, vp.height);
    const basketW = this.sim.basketWidth * this.fieldWidth;
    this.basket.setDisplaySize(basketW, basketW * 0.375);
    this.scoreText.setPosition(vp.width / 2, 14);
    this.hearts.forEach((heart, i) => heart.setPosition(34 + i * 46, 40));
    this.hint?.setPosition(vp.width / 2, vp.height * 0.55);
    this.offer?.setPosition(vp.width / 2, vp.height / 2);
    this.draw(1);
  }

  override update(_time: number, deltaMs: number): void {
    if (this.phase !== 'playing') return;
    this.readKeys();
    if (import.meta.env.DEV && DEV_DEMO) this.sim.targetX = autopilotTarget(this.sim);
    const alpha = this.runner.advance((deltaMs / 1000) * DEV_TIME_SCALE, (dt) => {
      if (this.phase !== 'playing') return;
      for (const event of this.sim.step(dt)) this.onEvent(event);
    });
    this.draw(alpha);
  }

  private steerTo(pointer: Phaser.Input.Pointer): void {
    if (this.phase !== 'playing') return;
    this.sim.targetX = (pointer.worldX - this.fieldLeft) / this.fieldWidth;
    this.hideHint();
  }

  private readKeys(): void {
    const k = this.keys;
    if (!k) return;
    const left = k.left.isDown || k.a.isDown;
    const right = k.right.isDown || k.d.isDown;
    this.sim.moveDir = left === right ? 0 : left ? -1 : 1;
    if (this.sim.moveDir !== 0) {
      this.sim.targetX = null;
      this.hideHint();
    }
  }

  private hideHint(): void {
    const hint = this.hint;
    if (!hint) return;
    this.hint = null;
    this.tweens.killTweensOf(hint);
    this.tweens.add({
      targets: hint,
      alpha: 0,
      duration: 250,
      onComplete: () => {
        hint.destroy();
      },
    });
  }

  /** Positions everything for the current state; `alpha` interpolates between sim steps. */
  private draw(alpha: number): void {
    const vp = this.viewport;
    const W = vp.width;
    const H = vp.height;
    const sim = this.sim;
    const bx = Phaser.Math.Linear(sim.prevBasketX, sim.basketX, alpha);
    const fx = (x: number) => this.fieldLeft + x * this.fieldWidth;
    this.basket.setPosition(fx(bx), sim.basketY * H + this.basket.displayHeight * 0.25);
    const size = sim.radius * 2 * this.fieldWidth;
    const seen = new Set<number>();
    for (const item of sim.items) {
      seen.add(item.id);
      const sprite = this.spriteFor(item, size);
      sprite.setPosition(fx(item.x), Phaser.Math.Linear(item.prevY, item.y, alpha) * H);
    }
    for (const [id, sprite] of this.sprites) {
      if (seen.has(id)) continue;
      this.sprites.delete(id);
      this.release(sprite);
    }
    this.scoreText.setText(STRINGS.score(sim.score));
    this.hearts.forEach((heart, i) => heart.setAlpha(i < sim.lives ? 1 : 0.2));
    const barW = Math.min(W * 0.5, 420);
    const left = sim.secondsLeft / BALANCE.run.seconds;
    this.timeBar.clear();
    this.timeBar.fillStyle(UI_FILLS.panel, 0.7).fillRoundedRect(W / 2 - barW / 2, 74, barW, 14, 7);
    this.timeBar
      .fillStyle(left > 0.25 ? UI_FILLS.affordable : 0xff6b5b, 1)
      .fillRoundedRect(W / 2 - barW / 2, 74, Math.max(14, barW * left), 14, 7);
  }

  /** Sprites are pooled: a run spawns hundreds of items, but only a few exist at once. */
  private spriteFor(item: FallingItem, size: number): Phaser.GameObjects.Image {
    let sprite = this.sprites.get(item.id);
    if (!sprite) {
      sprite = this.pool.pop() ?? this.add.image(0, 0, TextureKey.coin);
      sprite.setTexture(item.kind).setVisible(true).setActive(true).setAngle(0);
      if (item.kind === 'hazard') sprite.setAngle(Phaser.Math.Between(0, 360));
      this.sprites.set(item.id, sprite);
    }
    sprite.setDisplaySize(size, size);
    return sprite;
  }

  private release(sprite: Phaser.GameObjects.Image): void {
    sprite.setVisible(false).setActive(false);
    this.pool.push(sprite);
  }

  private onEvent(event: SimEvent): void {
    const { audio } = getEngineContext(this);
    const vp = this.viewport;
    switch (event.type) {
      case 'caught': {
        this.streak += 1;
        audio.play(
          event.item.kind === 'gem' ? 'reward' : 'coin',
          1 + Math.min(this.streak, 12) * 0.04,
        );
        this.sparks.explode(
          event.item.kind === 'gem' ? 18 : 8,
          this.fieldLeft + event.item.x * this.fieldWidth,
          this.sim.basketY * vp.height,
        );
        // Pop from rest every time: restarting a relative tween mid-way would ratchet the size.
        this.tweens.killTweensOf(this.scoreText);
        this.scoreText.setScale(1);
        this.tweens.add({ targets: this.scoreText, scale: 1.25, duration: 70, yoyo: true });
        return;
      }
      case 'hit':
        this.streak = 0;
        audio.play('hit');
        this.cameras.main.shake(180, 0.012);
        this.cameras.main.flash(120, 255, 60, 60, false);
        return;
      case 'gone':
        if (event.item.kind !== 'hazard') this.streak = 0;
        return;
      case 'over':
        if (event.reason === 'lives' && this.maybeOfferExtraLife()) return;
        this.endRun();
        return;
    }
  }

  /** Rewarded "keep going?" when the last life is lost. True if the offer is shown. */
  private maybeOfferExtraLife(): boolean {
    const { platform } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    if (!ads.canOffer('extraLife', session.data.runs)) return false;
    this.phase = 'offer';
    platform.gameplayStop();
    ads.markOffered('extraLife');
    const vp = this.viewport;
    const panel = this.add.graphics();
    panel.fillStyle(UI_FILLS.panel, 0.94).fillRoundedRect(-230, -150, 460, 300, 24);
    panel.lineStyle(4, UI_FILLS.affordable, 1).strokeRoundedRect(-230, -150, 460, 300, 24);
    const title = addText(
      this,
      0,
      -100,
      STRINGS.keepGoing,
      { size: 40, strokeThickness: 6 },
      vp,
    ).setOrigin(0.5);
    const accept = new Button(
      this,
      0,
      -10,
      { ...OFFER_BUTTON, label: STRINGS.extraLife, icon: IconKey.video },
      vp,
      () => {
        void this.watchForExtraLife();
      },
    );
    const decline = new Button(
      this,
      0,
      90,
      { ...OFFER_BUTTON, label: STRINGS.noThanks },
      vp,
      () => {
        this.closeOffer();
        this.endRun();
      },
    );
    this.offer = this.add
      .container(vp.width / 2, vp.height / 2, [panel, title, accept, decline])
      .setDepth(20);
    return true;
  }

  private async watchForExtraLife(): Promise<void> {
    const { platform } = getEngineContext(this);
    const { ads } = getGameContext(this);
    if (ads.busy) return;
    const rewarded = await ads.showRewarded();
    if (!this.scene.isActive()) return;
    this.closeOffer();
    if (!rewarded) {
      this.endRun();
      return;
    }
    this.sim.revive();
    this.runner.reset();
    this.phase = 'playing';
    getEngineContext(this).audio.play('reward');
    platform.gameplayStart();
  }

  private closeOffer(): void {
    this.offer?.destroy();
    this.offer = null;
  }

  private endRun(): void {
    if (this.phase === 'ending') return;
    const wasPlaying = this.phase === 'playing';
    this.phase = 'ending';
    const { platform, audio } = getEngineContext(this);
    const { session, ads } = getGameContext(this);
    if (wasPlaying) platform.gameplayStop();
    audio.play('end');
    const report = session.finishRun(this.sim.score);
    // The natural break: a midgame ad may play here (Full Launch build only).
    this.time.delayedCall(500, () => {
      void ads.midgameBreak(session.data.runs).then(() => {
        this.scene.start(SceneKey.Results, { report });
      });
    });
  }
}
