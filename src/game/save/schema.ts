import { asRecord, readBoolean, readNumber } from '../../core/save/migrations';
import { BALANCE } from '../data/balance';

/**
 * The placeholder game's save format. Bump SAVE_VERSION and add a migration in
 * `migrations.ts` whenever this shape changes after release.
 */
export const SAVE_VERSION = 2;

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  coins: number;
  bestScore: number;
  runs: number;
  upgrades: { basket: number };
  settings: { music: boolean; sound: boolean };
  readonly createdAt: number;
  lastSeenAt: number;
}

export function createNewSave(now: number): SaveData {
  return {
    version: SAVE_VERSION,
    coins: 0,
    bestScore: 0,
    runs: 0,
    upgrades: { basket: 0 },
    settings: { music: true, sound: true },
    createdAt: now,
    lastSeenAt: now,
  };
}

/**
 * Builds a valid current-version save from migrated but untrusted data: every field is
 * checked and clamped, and anything missing falls back to the new-save default.
 */
export function sanitizeSave(raw: Readonly<Record<string, unknown>>, now: number): SaveData {
  const fresh = createNewSave(now);
  const upgrades = asRecord(raw.upgrades);
  const settings = asRecord(raw.settings);
  const createdAt = readNumber(raw.createdAt, now, 0, now);
  return {
    version: SAVE_VERSION,
    coins: Math.floor(readNumber(raw.coins, fresh.coins)),
    bestScore: Math.floor(readNumber(raw.bestScore, fresh.bestScore)),
    runs: Math.floor(readNumber(raw.runs, fresh.runs)),
    upgrades: {
      basket: Math.floor(readNumber(upgrades.basket, 0, 0, BALANCE.basket.maxLevel)),
    },
    settings: {
      music: readBoolean(settings.music, true),
      sound: readBoolean(settings.sound, true),
    },
    createdAt,
    lastSeenAt: readNumber(raw.lastSeenAt, now, createdAt),
  };
}
