import { noise, note, tone, type Voice } from './synth';

/**
 * Generic sound effects. Each is a short recipe of tones and noise; `pitch` scales every
 * frequency (use it for rising pitches when the player chains pickups). Add your game's own
 * sounds here: there are no audio files to load or license.
 */
export const SFX_NAMES = [
  'click',
  'coin',
  'pop',
  'hit',
  'success',
  'fail',
  'start',
  'end',
  'reward',
  'denied',
] as const;
export type SfxName = (typeof SFX_NAMES)[number];

function arpeggio(
  v: Voice,
  root: number,
  steps: readonly number[],
  gap: number,
  opts: { type?: OscillatorType; volume?: number; duration?: number; pitch: number },
): void {
  steps.forEach((s, i) => {
    tone(v, {
      freq: note(root + s) * opts.pitch,
      duration: opts.duration ?? 0.18,
      type: opts.type ?? 'triangle',
      volume: opts.volume ?? 0.16,
      delay: i * gap,
    });
  });
}

export function playSfx(v: Voice, name: SfxName, pitch = 1): void {
  switch (name) {
    case 'click':
      tone(v, {
        freq: 1300 * pitch,
        to: 900 * pitch,
        duration: 0.05,
        type: 'square',
        volume: 0.05,
      });
      return;
    case 'coin':
      tone(v, { freq: note(19) * pitch, duration: 0.08, type: 'square', volume: 0.06 });
      tone(v, {
        freq: note(24) * pitch,
        duration: 0.16,
        type: 'square',
        volume: 0.06,
        delay: 0.06,
      });
      return;
    case 'pop':
      tone(v, { freq: 380 * pitch, to: 900 * pitch, duration: 0.09, type: 'sine', volume: 0.18 });
      return;
    case 'hit':
      tone(v, { freq: 160 * pitch, to: 60, duration: 0.18, type: 'sine', volume: 0.3 });
      noise(v, { duration: 0.12, filter: 'lowpass', freq: 900, volume: 0.25 });
      return;
    case 'success':
      arpeggio(v, 3, [0, 4, 7, 12], 0.07, { pitch, volume: 0.14 });
      return;
    case 'fail':
      arpeggio(v, -2, [0, -3, -7], 0.11, { pitch, type: 'sawtooth', volume: 0.07, duration: 0.2 });
      return;
    case 'start':
      tone(v, {
        freq: 220 * pitch,
        to: 660 * pitch,
        duration: 0.25,
        type: 'triangle',
        volume: 0.16,
      });
      noise(v, { duration: 0.25, filter: 'bandpass', freq: 600, to: 2400, volume: 0.06 });
      return;
    case 'end':
      tone(v, {
        freq: 660 * pitch,
        to: 220 * pitch,
        duration: 0.35,
        type: 'triangle',
        volume: 0.14,
      });
      return;
    case 'reward':
      arpeggio(v, 7, [0, 4, 7, 12, 16, 19], 0.06, { pitch, type: 'square', volume: 0.06 });
      return;
    case 'denied':
      tone(v, { freq: 180 * pitch, duration: 0.12, type: 'square', volume: 0.06 });
      tone(v, { freq: 140 * pitch, duration: 0.16, type: 'square', volume: 0.06, delay: 0.1 });
      return;
  }
}
