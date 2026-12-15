import { GAME_TITLE } from '../../config';

/**
 * Every player-facing string, in one place for future translation. Keep text short: icons and
 * numbers read faster than words, and long strings break small phone layouts.
 */
export const STRINGS = {
  title: GAME_TITLE,
  play: 'PLAY',
  finish: 'Finish',
  yourGameHere: 'Your game goes here',
  results: 'Run over',
  continue: 'Continue',
  runs: (runs: number) => `Runs played: ${String(runs)}`,
  saveRestored: 'Your last save was damaged: restored the previous one.',
  saveReset: 'Your save was damaged and could not be restored.',
} as const;
