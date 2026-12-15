import type { LoadStatus, SaveService } from '../core/save/SaveService';
import type { SaveData } from './save/schema';

/**
 * The player's progress and every rule that changes it. Engine-free: scenes call these
 * methods and redraw; tests drive it directly. Every change is saved at once: losing progress
 * is the one bug players never forgive. Add your game's rules (rewards, unlocks, upgrades) here.
 */
export class GameSession {
  private readonly listeners = new Set<() => void>();

  private constructor(
    private readonly saves: SaveService<SaveData>,
    private readonly now: () => number,
    private state: SaveData,
    /** How the save loaded: scenes show a notice for a restored or reset save. */
    readonly loadStatus: LoadStatus,
  ) {}

  static start(saves: SaveService<SaveData>, now: () => number): GameSession {
    const { data, status } = saves.load(now());
    const session = new GameSession(saves, now, data, status);
    session.persist();
    return session;
  }

  get data(): Readonly<SaveData> {
    return this.state;
  }

  /** Books a finished run and returns the new run count. */
  finishRun(): number {
    this.state.runs += 1;
    this.changed();
    return this.state.runs;
  }

  setMusic(on: boolean): void {
    this.state.settings.music = on;
    this.changed();
  }

  setSound(on: boolean): void {
    this.state.settings.sound = on;
    this.changed();
  }

  /** Saves now (also call it when the page is hidden or closed). */
  persist(): void {
    this.state.lastSeenAt = this.now();
    this.saves.save(this.state);
  }

  /** `listener` runs after every change; returns the unsubscribe function. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Development only: deletes all progress. */
  debugReset(): void {
    this.saves.clear();
    this.state = this.saves.load(this.now()).data;
    this.changed();
  }

  private changed(): void {
    this.persist();
    for (const listener of this.listeners) listener();
  }
}
