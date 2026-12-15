import { runMigrations, type Migration } from '../../core/save/migrations';
import type { SaveCodec } from '../../core/save/SaveService';
import { createNewSave, sanitizeSave, SAVE_VERSION, type SaveData } from './schema';

/**
 * `MIGRATIONS[n]` turns a version-n save into a version-(n + 1) save. None yet: the first
 * release is version 1. When you change the save shape after a release:
 *
 *   1. bump SAVE_VERSION in schema.ts (say to 2);
 *   2. add `1: (raw) => ({ ...raw, newField: defaultValue })` here;
 *   3. add a test that a version-1 save loads with the new field.
 *
 * Never edit a migration after release: players' saves depend on it.
 */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

/** Parses an untrusted, possibly old save into the current {@link SaveData} shape. */
export function parseSave(raw: unknown, now: number): SaveData {
  return sanitizeSave(runMigrations(raw, SAVE_VERSION, MIGRATIONS), now);
}

export const SAVE_CODEC: SaveCodec<SaveData> = { parse: parseSave, create: createNewSave };
