import { runMigrations, type Migration } from '../../core/save/migrations';
import type { SaveCodec } from '../../core/save/SaveService';
import { createNewSave, sanitizeSave, SAVE_VERSION, type SaveData } from './schema';

/**
 * v1 → v2, an example of a real migration: version 1 had only coins, best score and runs;
 * version 2 added the basket upgrade and the audio settings. Players who already played get
 * one free basket level as a thank-you (a migration can do more than fill in defaults).
 */
function v1ToV2(raw: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const runs = typeof raw.runs === 'number' ? raw.runs : 0;
  return {
    ...raw,
    upgrades: { basket: runs > 0 ? 1 : 0 },
    settings: { music: true, sound: true },
  };
}

/**
 * `MIGRATIONS[n]` turns a version-n save into a version-(n + 1) save. Never edit one after
 * release: players' saves depend on it. Add a new one and bump SAVE_VERSION.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  1: v1ToV2,
};

/** Parses an untrusted, possibly old save into the current {@link SaveData} shape. */
export function parseSave(raw: unknown, now: number): SaveData {
  return sanitizeSave(runMigrations(raw, SAVE_VERSION, MIGRATIONS), now);
}

export const SAVE_CODEC: SaveCodec<SaveData> = { parse: parseSave, create: createNewSave };
