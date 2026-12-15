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
    const data = { ...createNewSave(NOW), coins: 123, bestScore: 40 };
    expect(saves.save(data)).toBe(true);
    const again = new KeyValueSaveService(store, 'test', SAVE_CODEC).load(NOW);
    expect(again.status).toBe('loaded');
    expect(again.data.coins).toBe(123);
  });

  it('keeps the previous good save as a backup and restores it after corruption', () => {
    const { store, saves } = service();
    saves.save({ ...createNewSave(NOW), coins: 10 });
    saves.save({ ...createNewSave(NOW), coins: 20 });
    store.setItem(KEYS.main, '{"version": 2, "coins": ');
    const result = new KeyValueSaveService(store, 'test', SAVE_CODEC).load(NOW);
    expect(result.status).toBe('restoredFromBackup');
    expect(result.data.coins).toBe(10);
    expect(store.getItem(KEYS.corrupt)).toBe('{"version": 2, "coins": ');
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
    saves.save({ ...createNewSave(NOW), coins: 1 });
    saves.clear();
    expect([KEYS.main, KEYS.backup, KEYS.corrupt].map((k) => store.getItem(k))).toEqual([
      null,
      null,
      null,
    ]);
  });
});

describe('save migrations', () => {
  const v1 = { version: 1, coins: 50, bestScore: 12, runs: 4, createdAt: NOW - 1000 };

  it('upgrades a version-1 save to the current version', () => {
    const data = parseSave(v1, NOW);
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.coins).toBe(50);
    expect(data.upgrades.basket).toBe(1); // the thank-you level for existing players
    expect(data.settings).toEqual({ music: true, sound: true });
  });

  it('has a migration for every older version', () => {
    for (let v = 1; v < SAVE_VERSION; v++)
      expect(MIGRATIONS[v], `v${String(v)}`).toBeTypeOf('function');
  });

  it('sanitises hostile or broken values', () => {
    const data = parseSave(
      { version: 2, coins: -5, bestScore: 'x', upgrades: { basket: 999 }, settings: { music: 0 } },
      NOW,
    );
    expect(data.coins).toBe(0);
    expect(data.bestScore).toBe(0);
    expect(data.upgrades.basket).toBe(10);
    expect(data.settings.music).toBe(true);
  });

  it('rejects data that is not a save', () => {
    expect(() => parseSave(null, NOW)).toThrow(SaveFormatError);
    expect(() => parseSave({ version: 0 }, NOW)).toThrow(SaveFormatError);
    expect(() => runMigrations({ version: 1 }, 3, {})).toThrow(/No migration from version 1/);
  });

  it('keeps a save from a newer build instead of discarding it', () => {
    const future = { ...createNewSave(NOW), version: 99, coins: 7 };
    expect(runMigrations(future, SAVE_VERSION, MIGRATIONS)).toEqual(future);
  });
});
