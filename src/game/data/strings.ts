import { GAME_TITLE } from '../../config';

/**
 * Every player-facing string, in one place for future translation. Keep text short: icons and
 * numbers read faster than words, and long strings break small phone layouts.
 */
export const STRINGS = {
  title: GAME_TITLE,
  play: 'PLAY',
  playAgain: 'PLAY',
  best: (score: number) => `Best ${String(score)}`,
  coins: (coins: number) => String(coins),
  score: (score: number) => String(score),
  newBest: 'NEW BEST!',
  upgrade: (level: number) => `Wider basket  Lv ${String(level)}`,
  upgradeCost: (cost: number) => `${String(cost)} coins`,
  upgradeMax: 'MAX',
  results: 'Run over',
  coinsEarned: (coins: number) => `+${String(coins)} coins`,
  doubleCoins: '2× coins',
  continue: 'Continue',
  keepGoing: 'Keep going?',
  extraLife: '+1 life',
  noThanks: 'No thanks',
  adBlocked: 'Video unavailable: ad blocker on',
  noVideo: 'No video right now',
  saveRestored: 'Your last save was damaged: restored the previous one.',
  saveReset: 'Your save was damaged and could not be restored.',
  hintKeys: '← →',
} as const;
