/**
 * Save-format migrations, engine- and game-independent. A game keeps its own list of
 * migrations (see src/game/save/migrations.ts) and runs it through {@link runMigrations}.
 */

/** Upgrades a raw save of version N to version N + 1. */
export type Migration = (raw: Readonly<Record<string, unknown>>) => Record<string, unknown>;

export class SaveFormatError extends Error {
  override readonly name = 'SaveFormatError';
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** `value` if it is a plain object, otherwise an empty one (for reading untrusted saves). */
export function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

/**
 * Applies migrations in order until `targetVersion`. `migrations[n]` turns a version-n save
 * into a version-(n + 1) save. Saves from a *newer* build are returned unchanged: keep what
 * you understand instead of throwing the player's progress away.
 *
 * Never edit a migration after release (players' saves depend on it): add a new one and bump
 * the save version.
 */
export function runMigrations(
  raw: unknown,
  targetVersion: number,
  migrations: Readonly<Record<number, Migration>>,
): Record<string, unknown> {
  if (!isRecord(raw)) throw new SaveFormatError('Save is not an object');
  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new SaveFormatError(`Invalid save version: ${String(version)}`);
  }
  let data: Record<string, unknown> = raw;
  for (let v = version; v < targetVersion; v++) {
    const migrate = migrations[v];
    if (!migrate) throw new SaveFormatError(`No migration from version ${String(v)}`);
    data = { ...migrate(data), version: v + 1 };
  }
  return data;
}

/** A finite number clamped to [min, max], or `fallback` (for sanitising untrusted saves). */
export function readNumber(value: unknown, fallback: number, min = 0, max = Infinity): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

export function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}
