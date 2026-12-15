import type { LoadStatus, SaveService } from '../core/save/SaveService';
import { BALANCE, upgradeCost } from './data/balance';
import type { SaveData } from './save/schema';

/** The outcome of one run, as the results screen shows it. */
export interface RunReport {
  readonly score: number;
  readonly coins: number;
  readonly newBest: boolean;
  /** The best score before this run. */
  readonly previousBest: number;
}

export type BuyResult =
  | { readonly ok: true; readonly cost: number }
  | { readonly ok: false; readonly reason: 'max' | 'coins' };

/**
 * The player's progress and every rule that changes it. Engine-free: scenes call these
 * methods and redraw; tests drive it directly. Every change is saved at once — losing
 * progress is the one bug players never forgive.
 */
export class GameSession {
  private readonly listeners = new Set<() => void>();
  private lastReport: RunReport | null = null;
  private lastReportDoubled = false;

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

  /** Coins for the next basket level, or null at the maximum. */
  get nextUpgradeCost(): number | null {
    return upgradeCost(this.state.upgrades.basket);
  }

  get canAffordUpgrade(): boolean {
    const cost = this.nextUpgradeCost;
    return cost !== null && this.state.coins >= cost;
  }

  /** Books a finished run: coins, best score and the run count. */
  finishRun(score: number): RunReport {
    const points = Math.max(0, Math.floor(score));
    const coins = points * BALANCE.economy.coinsPerPoint;
    const previousBest = this.state.bestScore;
    const newBest = points > previousBest;
    this.state.coins += coins;
    this.state.runs += 1;
    if (newBest) this.state.bestScore = points;
    this.lastReport = { score: points, coins, newBest, previousBest };
    this.lastReportDoubled = false;
    this.changed();
    return this.lastReport;
  }

  /** Rewarded ad watched: the last run's coins are paid once more. Only once per run. */
  doubleLastRun(): boolean {
    if (!this.lastReport || this.lastReportDoubled || this.lastReport.coins <= 0) return false;
    this.lastReportDoubled = true;
    this.state.coins += this.lastReport.coins;
    this.changed();
    return true;
  }

  buyUpgrade(): BuyResult {
    const cost = this.nextUpgradeCost;
    if (cost === null) return { ok: false, reason: 'max' };
    if (this.state.coins < cost) return { ok: false, reason: 'coins' };
    this.state.coins -= cost;
    this.state.upgrades.basket += 1;
    this.changed();
    return { ok: true, cost };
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

  /** Development only (debug menu). */
  debugAddCoins(amount: number): void {
    this.state.coins += Math.max(0, Math.floor(amount));
    this.changed();
  }

  /** Development only: deletes all progress. */
  debugReset(): void {
    this.saves.clear();
    this.state = this.saves.load(this.now()).data;
    this.lastReport = null;
    this.changed();
  }

  private changed(): void {
    this.persist();
    for (const listener of this.listeners) listener();
  }
}
