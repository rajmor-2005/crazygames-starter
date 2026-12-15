/**
 * Every gameplay and economy number of the placeholder game, in one place. Scenes and rules
 * read these; nothing is hard-coded in a scene. Replace this file with your own game's numbers
 * (and tune them with a simulator, see docs/playbook/03-phases.md, Phase 3).
 */
export const BALANCE = {
  run: {
    /** A run lasts at most this long… */
    seconds: 40,
    /** …or until the lives are gone. */
    lives: 3,
  },
  basket: {
    /** Basket width as a share of the play field, at upgrade level 0. */
    baseWidth: 0.16,
    /** Extra width per "Wider basket" level. */
    widthPerLevel: 0.02,
    maxLevel: 10,
    /** Share of the field width the basket moves per second at full speed (keys). */
    speed: 1.6,
    /** Height of the basket's catch line from the bottom of the field (share of its height). */
    y: 0.9,
  },
  items: {
    /** Seconds between spawns at the start and at the end of a run. */
    spawnEveryStart: 0.75,
    spawnEveryEnd: 0.4,
    /** Fall speed in field heights per second, at the start and at the end of a run. */
    fallSpeedStart: 0.32,
    fallSpeedEnd: 0.6,
    /** Chance that a spawn is a hazard instead of a coin, at the start and at the end. */
    hazardChanceStart: 0.12,
    hazardChanceEnd: 0.3,
    /** Chance that a coin is a gem (worth `gemValue`). */
    gemChance: 0.08,
    coinValue: 1,
    gemValue: 5,
    /** Item radius as a share of the field width. */
    radius: 0.035,
  },
  economy: {
    /** Coins per point scored. */
    coinsPerPoint: 1,
    /** Cost of the first "Wider basket" level; each level costs `costGrowth` times more. */
    upgradeBaseCost: 15,
    upgradeCostGrowth: 1.6,
  },
} as const;

/** Linear blend from `start` to `end` over a run (`t` is 0 at the start and 1 at the end). */
export function overRun(start: number, end: number, t: number): number {
  return start + (end - start) * Math.min(1, Math.max(0, t));
}

/** Coins needed for the next "Wider basket" level, or null at the maximum. */
export function upgradeCost(level: number): number | null {
  if (level >= BALANCE.basket.maxLevel) return null;
  const { upgradeBaseCost, upgradeCostGrowth } = BALANCE.economy;
  return Math.round(upgradeBaseCost * upgradeCostGrowth ** level);
}

export function basketWidth(level: number): number {
  return BALANCE.basket.baseWidth + BALANCE.basket.widthPerLevel * level;
}
