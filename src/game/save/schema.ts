import { asRecord, readBoolean, readNumber } from '../../core/save/migrations';

/**
 * The game's save format. Add your game's fields here (with defaults in `createNewSave` and
 * checks in `sanitizeSave`). After the first release, every change of shape needs a new
 * migration in `migrations.ts` and a bumped SAVE_VERSION.
 */
export const SAVE_VERSION = 1;

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  /** Finished runs (rounds of play). */
  runs: number;
  settings: { music: boolean; sound: boolean };
  readonly createdAt: number;
  lastSeenAt: number;
}

export function createNewSave(now: number): SaveData {
  return {
    version: SAVE_VERSION,
    runs: 0,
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
  const settings = asRecord(raw.settings);
  const createdAt = readNumber(raw.createdAt, now, 0, now);
  return {
    version: SAVE_VERSION,
    runs: Math.floor(readNumber(raw.runs, 0)),
    settings: {
      music: readBoolean(settings.music, true),
      sound: readBoolean(settings.sound, true),
    },
    createdAt,
    lastSeenAt: readNumber(raw.lastSeenAt, now, createdAt),
  };
}
