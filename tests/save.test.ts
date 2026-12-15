import { describe, expect, it } from 'vitest';
import { runMigrations, SaveFormatError } from '../src/core/save/migrations';
import { KeyValueSaveService, MemoryStore, saveKeys } from '../src/core/save/SaveService';
import { MIGRATIONS, parseSave, SAVE_CODEC } from '../src/game/save/migrations';
import { createNewSave, SAVE_VERSION } from '../src/game/save/schema';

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
  it('loads a current-version save', () => {
    const data = parseSave({ version: 1, runs: 4, createdAt: NOW - 1000 }, NOW);
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.runs).toBe(4);
    expect(data.settings).toEqual({ music: true, sound: true });
  });

  it('has a migration for every older version', () => {
    for (let v = 1; v < SAVE_VERSION; v++) {
      expect(MIGRATIONS[v], `v${String(v)}`).toBeTypeOf('function');
    }
  });

  it('runs migrations in order (the pattern to follow when the save shape changes)', () => {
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
    const data = parseSave({ version: 1, runs: -5, settings: { music: 0 }, createdAt: 'x' }, NOW);
    expect(data.runs).toBe(0);
    expect(data.settings.music).toBe(true);
    expect(data.createdAt).toBe(NOW);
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
