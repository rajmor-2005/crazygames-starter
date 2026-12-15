import { Music } from './Music';
import { playSfx, type SfxName } from './sfx';
import { createNoiseBuffer, type Voice } from './synth';

type AudioContextCtor = new () => AudioContext;

function findAudioContext(): AudioContextCtor | null {
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/**
 * All game audio, built on the Web Audio API with no audio files.
 * - The context is created ahead of time in idle time (creating one can cost ~200 ms) and is
 *   resumed only inside user gestures (browser autoplay rules, and the iOS "interrupted" state).
 * - Music and sound effects have their own buses and toggles. A platform mute (CrazyGames
 *   `muteAudio`, or an ad playing) silences both and cannot be overridden by in-game toggles.
 * - The context is suspended while the tab is hidden.
 */
export class AudioService {
  private ctx: AudioContext | null = null;
  private voice: Voice | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private music: Music | null = null;

  private musicOn = true;
  private soundOn = true;
  private muteByPlatform = false;
  private hidden = false;
  /** A user gesture has allowed audio to start. */
  private unlocked = false;
  private musicWanted = false;
  private intensity = 0.1;
  private readonly lastPlayed = new Map<SfxName, number>();

  /**
   * Creates the audio context ahead of time, suspended until the first gesture. Creating one
   * can take ~200 ms on some systems; done in idle time after the first frame, the player's
   * first tap (usually PLAY) does not pay for it.
   */
  prepare(): void {
    this.ensureContext();
  }

  /** Call from every user gesture: starts (or resumes) audio, creating the context if needed. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (ctx.state !== 'running' && !this.hidden) void ctx.resume();
    if (this.musicWanted) this.music?.start();
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = findAudioContext();
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
    } catch {
      return null;
    }
    this.buildGraph(this.ctx);
    return this.ctx;
  }

  private buildGraph(ctx: AudioContext): void {
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.connect(master);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(master);
    const noiseBuffer = createNoiseBuffer(ctx);
    this.voice = { ctx, out: this.sfxBus, noise: noiseBuffer };
    this.music = new Music(ctx, this.musicBus, noiseBuffer);
    this.music.setIntensity(this.intensity);
    this.applyGains();
  }

  /** True while a platform mute (setting or ad) silences everything. */
  get platformMuted(): boolean {
    return this.muteByPlatform;
  }

  get isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  get musicEnabled(): boolean {
    return this.musicOn;
  }

  get soundEnabled(): boolean {
    return this.soundOn;
  }

  setMusicEnabled(on: boolean): void {
    this.musicOn = on;
    this.applyGains();
  }

  setSoundEnabled(on: boolean): void {
    this.soundOn = on;
    this.applyGains();
  }

  /** Platform-level mute (e.g. the CrazyGames `muteAudio` setting or an ad playing). */
  setPlatformMuted(muted: boolean): void {
    this.muteByPlatform = muted;
    this.applyGains();
  }

  setHidden(hidden: boolean): void {
    this.hidden = hidden;
    // Before the first gesture there is nothing to resume (and browsers would refuse).
    if (!this.ctx || !this.unlocked) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  /** Plays a sound effect. Identical sounds within 25 ms are merged to avoid clipping. */
  play(name: SfxName, pitch = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.voice || ctx.state !== 'running' || !this.soundOn || this.muteByPlatform)
      return;
    const now = ctx.currentTime;
    if (now - (this.lastPlayed.get(name) ?? -1) < 0.025) return;
    this.lastPlayed.set(name, now);
    playSfx(this.voice, name, pitch);
  }

  startMusic(): void {
    this.musicWanted = true;
    if (this.isRunning) this.music?.start();
  }

  setMusicIntensity(intensity: number): void {
    this.intensity = intensity;
    this.music?.setIntensity(intensity);
  }

  private applyGains(): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfxBus || !this.musicBus) return;
    const t = ctx.currentTime;
    const sfx = this.soundOn && !this.muteByPlatform ? 1 : 0;
    const music = this.musicOn && !this.muteByPlatform ? 0.55 : 0;
    this.sfxBus.gain.setTargetAtTime(sfx, t, 0.05);
    this.musicBus.gain.setTargetAtTime(music, t, 0.15);
  }
}
