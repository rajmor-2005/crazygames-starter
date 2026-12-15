import { describe, expect, it } from 'vitest';
import { runMigrations, SaveFormatError } from '../src/core/save/migrations';
import { KeyValueSaveService, MemoryStore, saveKeys } from '../src/core/save/SaveService';
import { asRecord, readBoolean, readNumber, type Migration } from '../src/core/save/migrations';
import type { SaveCodec } from '../src/core/save/SaveService';

/** A small save format for these tests, built the way a game builds its own. */
const SAVE_VERSION = 2;
interface TestSave {
  version: number;
  runs: number;
  settings: { music: boolean };
}
const createNewSave = (_now: number): TestSave => ({
  version: SAVE_VERSION,
  runs: 0,
  settings: { music: true },
});
/** v1 had no settings. */
const MIGRATIONS: Readonly<Record<number, Migration>> = {
  1: (raw) => ({ ...raw, settings: { music: true } }),
};
function parseSave(raw: unknown, _now: number): TestSave {
  const data = runMigrations(raw, SAVE_VERSION, MIGRATIONS);
  return {
    version: SAVE_VERSION,
    runs: Math.floor(readNumber(data.runs, 0)),
    settings: { music: readBoolean(asRecord(data.settings).music, true) },
  };
}
const SAVE_CODEC: SaveCodec<TestSave> = { parse: parseSave, create: createNewSave };

const NOW = 1_800_000_000_000;
const KEYS = saveKeys('test');

function service(store = new MemoryStore()) {
  return { store, saves: new KeyValueSaveService(store, 'test', SAVE_CODEC) };
}

describe('KeyValueSaveService', () => {
  it('starts a new game when nothing is stored', () => {
    const { saves } = service();
    const result = saves.load(NOW);
    expect(result.status).toBe('new');
    expect(result.data).toEqual(createNewSave(NOW));
  });

  it('round-trips a save', () => {
    const { store, saves } = service();
    const data = { ...createNewSave(NOW), runs: 123 };
    expect(saves.save(data)).toBe(true);
    const again = new KeyValueSaveService(store, 'test', SAVE_CODEC).load(NOW);
    expect(again.status).toBe('loaded');
    expect(again.data.runs).toBe(123);
  });

  it('keeps the previous good save as a backup and restores it after corruption', () => {
    const { store, saves } = service();
    saves.save({ ...createNewSave(NOW), runs: 10 });
    saves.save({ ...createNewSave(NOW), runs: 20 });
    store.setItem(KEYS.main, '{"version": 1, "runs": ');
    const result = new KeyValueSaveService(store, 'test', SAVE_CODEC).load(NOW);
    expect(result.status).toBe('restoredFromBackup');
    expect(result.data.runs).toBe(10);
    expect(store.getItem(KEYS.corrupt)).toBe('{"version": 1, "runs": ');
  });

  it('starts over (keeping the broken data aside) when nothing is readable', () => {
    const store = new MemoryStore();
    store.setItem(KEYS.main, 'not json');
    const result = service(store).saves.load(NOW);
    expect(result.status).toBe('resetAfterCorruption');
    expect(store.getItem(KEYS.corrupt)).toBe('not json');
  });

  it('reports a failed write instead of throwing', () => {
    const store = new MemoryStore();
    store.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(service(store).saves.save(createNewSave(NOW))).toBe(false);
  });

  it('clears every slot', () => {
    const { store, saves } = service();
    saves.save(createNewSave(NOW));
    saves.save({ ...createNewSave(NOW), runs: 1 });
    saves.clear();
    expect([KEYS.main, KEYS.backup, KEYS.corrupt].map((k) => store.getItem(k))).toEqual([
      null,
      null,
      null,
    ]);
  });
});

describe('save migrations', () => {
  it('upgrades an old save to the current version', () => {
    const data = parseSave({ version: 1, runs: 4 }, NOW);
    expect(data).toEqual({ version: 2, runs: 4, settings: { music: true } });
  });

  it('runs migrations in order', () => {
    const migrations = {
      1: (raw: Readonly<Record<string, unknown>>) => ({ ...raw, coins: 0 }),
      2: (raw: Readonly<Record<string, unknown>>) => ({ ...raw, coins: Number(raw.coins) + 5 }),
    };
    expect(runMigrations({ version: 1, runs: 3 }, 3, migrations)).toEqual({
      version: 3,
      runs: 3,
      coins: 5,
    });
  });

  it('sanitises hostile or broken values', () => {
    const data = parseSave({ version: 2, runs: -5, settings: { music: 0 } }, NOW);
    expect(data.runs).toBe(0);
    expect(data.settings.music).toBe(true);
  });

  it('rejects data that is not a save', () => {
    expect(() => parseSave(null, NOW)).toThrow(SaveFormatError);
    expect(() => parseSave({ version: 0 }, NOW)).toThrow(SaveFormatError);
    expect(() => runMigrations({ version: 1 }, 3, {})).toThrow(/No migration from version 1/);
  });

  it('keeps a save from a newer build instead of discarding it', () => {
    const future = { ...createNewSave(NOW), version: 99, runs: 7 };
    expect(runMigrations(future, SAVE_VERSION, MIGRATIONS)).toEqual(future);
  });
});
