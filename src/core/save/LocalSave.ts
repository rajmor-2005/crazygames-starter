import { MemoryStore, type KeyValueStore } from './SaveService';

/**
 * Returns `window.localStorage` if it is usable. Storage can be blocked in sandboxed iframes,
 * in private modes, or when the quota is full; in that case this returns null.
 */
export function browserLocalStorage(): KeyValueStore | null {
  try {
    const storage = window.localStorage;
    const probe = '__storage_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/** localStorage, or an in-memory store (with a warning) when the browser blocks storage. */
export function localStoreOrMemory(): KeyValueStore {
  const storage = browserLocalStorage();
  if (storage) return storage;
  console.warn('[save] localStorage unavailable: progress will not persist this session');
  return new MemoryStore();
}
