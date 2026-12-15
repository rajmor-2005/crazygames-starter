/**
 * Synchronous string key-value storage. Both `window.localStorage` and the CrazyGames SDK
 * Data module implement this shape, so persistence logic is written once.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * How one game turns stored JSON into its save type. `parse` gets untrusted data (old
 * versions, hand-edited, half-written) and must either return a valid save or throw.
 */
export interface SaveCodec<T> {
  /** Migrates and sanitises a parsed save; throws if it cannot be understood. */
  parse(raw: unknown, now: number): T;
  /** A brand-new save for a first-time player. */
  create(now: number): T;
}

export type LoadStatus =
  /** No save existed: a fresh game. */
  | 'new'
  | 'loaded'
  /** The main save was unreadable; the previous good save was restored. */
  | 'restoredFromBackup'
  /** Nothing readable: a fresh game was started. The broken data is kept under a separate key. */
  | 'resetAfterCorruption';

export interface LoadResult<T> {
  readonly data: T;
  readonly status: LoadStatus;
}

export interface SaveService<T> {
  load(now: number): LoadResult<T>;
  /** Returns false if the data could not be written (quota, disabled storage…). */
  save(data: T): boolean;
  clear(): void;
}

/** Storage keys of one save: the main slot, the last good copy, and unreadable data. */
export function saveKeys(prefix: string): {
  readonly main: string;
  readonly backup: string;
  readonly corrupt: string;
} {
  return {
    main: `${prefix}:save`,
    backup: `${prefix}:save:backup`,
    corrupt: `${prefix}:save:corrupt`,
  };
}

/**
 * Versioned save on top of any {@link KeyValueStore}. Every write first moves the last good
 * save into a backup slot, so a corrupted main save can be recovered. Losing progress is the
 * worst bug a progression game can have: this class never throws and never discards data.
 */
export class KeyValueSaveService<T> implements SaveService<T> {
  private readonly key: string;
  private readonly backupKey: string;
  private readonly corruptKey: string;
  /** Serialized form of the last save known to be valid (loaded or written). */
  private lastGood: string | null = null;

  constructor(
    private readonly store: KeyValueStore,
    prefix: string,
    private readonly codec: SaveCodec<T>,
  ) {
    const keys = saveKeys(prefix);
    this.key = keys.main;
    this.backupKey = keys.backup;
    this.corruptKey = keys.corrupt;
  }

  load(now: number): LoadResult<T> {
    const main = this.read(this.key);
    const parsedMain = this.parse(main, now);
    if (main !== null && parsedMain !== null) {
      this.lastGood = main;
      return { data: parsedMain, status: 'loaded' };
    }
    if (main !== null) this.write(this.corruptKey, main);

    const backup = this.read(this.backupKey);
    const parsedBackup = this.parse(backup, now);
    if (backup !== null && parsedBackup !== null) {
      this.lastGood = backup;
      return { data: parsedBackup, status: 'restoredFromBackup' };
    }
    return {
      data: this.codec.create(now),
      status: main === null && backup === null ? 'new' : 'resetAfterCorruption',
    };
  }

  save(data: T): boolean {
    const serialized = JSON.stringify(data);
    try {
      if (this.lastGood !== null && this.lastGood !== serialized) {
        this.store.setItem(this.backupKey, this.lastGood);
      }
      this.store.setItem(this.key, serialized);
      this.lastGood = serialized;
      return true;
    } catch (error) {
      console.warn('[save] write failed', error);
      return false;
    }
  }

  clear(): void {
    for (const key of [this.key, this.backupKey, this.corruptKey]) {
      try {
        this.store.removeItem(key);
      } catch {
        // Ignore: nothing useful to do if storage refuses.
      }
    }
    this.lastGood = null;
  }

  private parse(raw: string | null, now: number): T | null {
    if (raw === null) return null;
    try {
      return this.codec.parse(JSON.parse(raw) as unknown, now);
    } catch {
      return null;
    }
  }

  private read(key: string): string | null {
    try {
      return this.store.getItem(key);
    } catch {
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      this.store.setItem(key, value);
    } catch {
      // Best effort only.
    }
  }
}

/** Non-persistent store: tests, and the fallback when browser storage is blocked. */
export class MemoryStore implements KeyValueStore {
  private readonly items = new Map<string, string>();

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }
}
