/**
 * Tiny procedural synthesiser on the Web Audio API: enveloped tones and filtered noise. Every
 * sound in the game is built from these two primitives, so there are no audio files to load.
 */
export interface Voice {
  readonly ctx: AudioContext;
  readonly out: AudioNode;
  readonly noise: AudioBuffer;
}

export interface ToneOptions {
  readonly freq: number;
  /** Glide to this frequency over the duration. */
  readonly to?: number;
  readonly duration: number;
  readonly type?: OscillatorType;
  readonly volume?: number;
  readonly attack?: number;
  /** Seconds from now. */
  readonly delay?: number;
  readonly detune?: number;
}

export interface NoiseOptions {
  readonly duration: number;
  readonly volume?: number;
  readonly filter?: BiquadFilterType;
  readonly freq?: number;
  /** Sweep the filter frequency to this value over the duration. */
  readonly to?: number;
  readonly q?: number;
  readonly attack?: number;
  readonly delay?: number;
}

const SILENT = 0.0001;

/** Exponential attack/decay envelope on a fresh gain node. */
function envelope(
  ctx: AudioContext,
  t0: number,
  volume: number,
  attack: number,
  duration: number,
): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENT, t0);
  gain.gain.exponentialRampToValueAtTime(Math.max(SILENT, volume), t0 + Math.max(0.001, attack));
  gain.gain.exponentialRampToValueAtTime(SILENT, t0 + Math.max(attack + 0.01, duration));
  return gain;
}

export function tone(v: Voice, o: ToneOptions): void {
  const t0 = v.ctx.currentTime + (o.delay ?? 0);
  const osc = v.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to !== undefined)
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t0 + o.duration);
  if (o.detune !== undefined) osc.detune.setValueAtTime(o.detune, t0);
  const gain = envelope(v.ctx, t0, o.volume ?? 0.2, o.attack ?? 0.004, o.duration);
  osc.connect(gain).connect(v.out);
  osc.start(t0);
  osc.stop(t0 + o.duration + 0.05);
}

export function noise(v: Voice, o: NoiseOptions): void {
  const t0 = v.ctx.currentTime + (o.delay ?? 0);
  const source = v.ctx.createBufferSource();
  source.buffer = v.noise;
  source.loop = true;
  const filter = v.ctx.createBiquadFilter();
  filter.type = o.filter ?? 'lowpass';
  filter.frequency.setValueAtTime(o.freq ?? 1000, t0);
  if (o.to !== undefined)
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + o.duration);
  filter.Q.value = o.q ?? 0.8;
  const gain = envelope(v.ctx, t0, o.volume ?? 0.2, o.attack ?? 0.004, o.duration);
  source.connect(filter).connect(gain).connect(v.out);
  // Random offset so repeated noise bursts never sound identical.
  source.start(t0, Math.random() * 0.8);
  source.stop(t0 + o.duration + 0.05);
}

/** One second of white noise, shared by every noise voice. */
export function createNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Frequency of the note `semitones` away from A4 (440 Hz). */
export function note(semitones: number): number {
  return 440 * 2 ** (semitones / 12);
}
