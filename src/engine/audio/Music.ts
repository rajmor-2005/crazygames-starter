import { noise, note, tone, type Voice } from './synth';

/**
 * Procedural ambient music: an 8-bar loop (i–VI–III–VII in A minor) whose layers fade in
 * with "intensity" (0–1: raise it as play gets more intense, e.g. by level or speed):
 * pad → bass → arpeggio → drums → bell lead. Notes are scheduled slightly ahead on the audio
 * clock (the standard look-ahead scheduler), so timing stays tight even if frames stutter.
 */
const BPM = 84;
const STEP = 60 / BPM / 2; // eighth notes
const STEPS_PER_CHORD = 16; // two bars of 4/4

/** Chord tones as semitones from A4: Am, F, C, G. */
const CHORDS: readonly (readonly number[])[] = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5],
];
const ARP_PATTERN = [0, 1, 2, 1, 0, 2, 1, 2] as const;

type LayerName = 'pad' | 'bass' | 'arp' | 'drums' | 'lead';

function smoothstep(x: number, lo: number, hi: number): number {
  const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
}

function levelFor(layer: LayerName, intensity: number): number {
  switch (layer) {
    case 'pad':
      return 0.6 + 0.4 * intensity;
    case 'bass':
      return smoothstep(intensity, 0.12, 0.3);
    case 'arp':
      return smoothstep(intensity, 0.3, 0.5);
    case 'drums':
      return smoothstep(intensity, 0.5, 0.7);
    case 'lead':
      return smoothstep(intensity, 0.8, 0.95);
  }
}

export class Music {
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private intensity = 0.1;
  private readonly layers: Record<LayerName, { gain: GainNode; voice: Voice }>;

  constructor(
    private readonly ctx: AudioContext,
    out: AudioNode,
    noiseBuffer: AudioBuffer,
  ) {
    const make = (name: LayerName) => {
      const gain = ctx.createGain();
      gain.gain.value = levelFor(name, this.intensity);
      gain.connect(out);
      return { gain, voice: { ctx, out: gain, noise: noiseBuffer } };
    };
    this.layers = {
      pad: make('pad'),
      bass: make('bass'),
      arp: make('arp'),
      drums: make('drums'),
      lead: make('lead'),
    };
  }

  get playing(): boolean {
    return this.timer !== null;
  }

  start(): void {
    if (this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => {
      this.schedule();
    }, 25);
  }

  stop(): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  /** Fades the layers towards a new intensity over a couple of seconds. */
  setIntensity(intensity: number): void {
    this.intensity = Math.min(1, Math.max(0, intensity));
    const now = this.ctx.currentTime;
    for (const [name, layer] of Object.entries(this.layers) as [
      LayerName,
      (typeof this.layers)[LayerName],
    ][]) {
      layer.gain.gain.setTargetAtTime(levelFor(name, this.intensity), now, 0.8);
    }
  }

  private audible(layer: LayerName): boolean {
    return levelFor(layer, this.intensity) > 0.01;
  }

  private schedule(): void {
    // If the tab was suspended for a while, skip ahead instead of playing a burst of notes.
    if (this.nextTime < this.ctx.currentTime - 0.5) this.nextTime = this.ctx.currentTime + 0.05;
    while (this.nextTime < this.ctx.currentTime + 0.15) {
      this.playStep(this.step, this.nextTime - this.ctx.currentTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % (STEPS_PER_CHORD * CHORDS.length);
    }
  }

  private playStep(step: number, delay: number): void {
    const chord = CHORDS[Math.floor(step / STEPS_PER_CHORD)] ?? CHORDS[0] ?? [0, 3, 7];
    const inChord = step % STEPS_PER_CHORD;
    const { pad, bass, arp, drums, lead } = this.layers;

    if (inChord === 0) {
      for (const s of chord) {
        for (const detune of [-6, 6]) {
          tone(pad.voice, {
            freq: note(s - 12),
            duration: STEP * STEPS_PER_CHORD,
            type: 'triangle',
            volume: 0.035,
            attack: 0.9,
            delay,
            detune,
          });
        }
      }
    }
    const root = chord[0] ?? 0;
    if (this.audible('bass') && inChord % 4 === 0) {
      tone(bass.voice, {
        freq: note(root - 24),
        duration: STEP * 3,
        type: 'sine',
        volume: 0.16,
        attack: 0.02,
        delay,
      });
    }
    if (this.audible('arp')) {
      const idx = ARP_PATTERN[step % ARP_PATTERN.length] ?? 0;
      tone(arp.voice, {
        freq: note((chord[idx] ?? root) + 12),
        duration: STEP * 0.9,
        type: 'triangle',
        volume: 0.05,
        delay,
      });
    }
    if (this.audible('drums')) {
      if (step % 2 === 1)
        noise(drums.voice, { duration: 0.05, filter: 'highpass', freq: 7000, volume: 0.05, delay });
      if (step % 4 === 0)
        tone(drums.voice, { freq: 120, to: 45, duration: 0.2, volume: 0.22, delay });
      if (step % 4 === 2)
        noise(drums.voice, { duration: 0.12, filter: 'bandpass', freq: 1800, volume: 0.08, delay });
    }
    if (this.audible('lead') && inChord % 8 === 0) {
      const pick = chord[(step / 8) % chord.length] ?? root;
      tone(lead.voice, {
        freq: note(pick + 24),
        duration: STEP * 6,
        type: 'sine',
        volume: 0.05,
        attack: 0.01,
        delay,
      });
    }
  }
}
