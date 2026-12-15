import { createRng, type Rng } from '../../core/random';
import { BALANCE, basketWidth, overRun } from '../data/balance';

/**
 * The placeholder game's rules: items fall, the basket catches coins and must dodge hazards.
 * Engine-free and deterministic (seeded RNG, fixed steps), so it is unit-tested and the same
 * seed always plays the same run. Coordinates are shares of the play field: x and y in 0–1,
 * y pointing down. The scene maps them to the screen at any size.
 */
export type ItemKind = 'coin' | 'gem' | 'hazard';

export interface FallingItem {
  readonly id: number;
  readonly kind: ItemKind;
  readonly x: number;
  y: number;
  /** y at the previous step, for interpolated drawing and crossing tests. */
  prevY: number;
  readonly speed: number;
}

export type SimEvent =
  | { readonly type: 'caught'; readonly item: FallingItem; readonly value: number }
  | { readonly type: 'hit'; readonly item: FallingItem }
  | { readonly type: 'gone'; readonly item: FallingItem }
  | { readonly type: 'over'; readonly reason: 'time' | 'lives' };

export class CatchSim {
  readonly basketWidth: number;
  readonly basketY = BALANCE.basket.y;
  readonly radius = BALANCE.items.radius;
  basketX = 0.5;
  prevBasketX = 0.5;
  /** Pointer steering: the x the basket glides to (null = none). */
  targetX: number | null = null;
  /** Keyboard steering: -1 left, 0 none, 1 right. Takes priority over the pointer. */
  moveDir: -1 | 0 | 1 = 0;
  readonly items: FallingItem[] = [];
  score = 0;
  lives: number = BALANCE.run.lives;
  time = 0;
  /** Why the run stopped, or null while it is running. */
  over: 'time' | 'lives' | null = null;
  private spawnTimer = 0.4;
  private nextId = 1;
  private readonly rng: Rng;

  constructor(basketLevel: number, seed: number) {
    this.basketWidth = basketWidth(basketLevel);
    this.rng = createRng(seed);
  }

  /** 0 at the start of the run, 1 at the end. */
  get progress(): number {
    return Math.min(1, this.time / BALANCE.run.seconds);
  }

  get secondsLeft(): number {
    return Math.max(0, BALANCE.run.seconds - this.time);
  }

  /** Advances the run by `dt` seconds and reports what happened. */
  step(dt: number): SimEvent[] {
    const events: SimEvent[] = [];
    if (this.over) return events;
    this.time += dt;
    this.moveBasket(dt);
    this.spawn(dt);

    const half = this.basketWidth / 2 + this.radius;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (!item) continue;
      item.prevY = item.y;
      item.y += item.speed * dt;
      const crossed = item.prevY < this.basketY && item.y >= this.basketY;
      if (crossed && Math.abs(item.x - this.basketX) <= half) {
        this.items.splice(i, 1);
        if (item.kind === 'hazard') {
          this.lives -= 1;
          events.push({ type: 'hit', item });
        } else {
          const value = item.kind === 'gem' ? BALANCE.items.gemValue : BALANCE.items.coinValue;
          this.score += value;
          events.push({ type: 'caught', item, value });
        }
      } else if (item.y > 1 + this.radius) {
        this.items.splice(i, 1);
        events.push({ type: 'gone', item });
      }
    }

    if (this.lives <= 0) this.over = 'lives';
    else if (this.time >= BALANCE.run.seconds) this.over = 'time';
    if (this.over) events.push({ type: 'over', reason: this.over });
    return events;
  }

  /**
   * A second chance (the rewarded "extra life"): one life back, and the hazards that are
   * about to land are cleared so the player is not hit again at once.
   */
  revive(): void {
    if (this.over !== 'lives') return;
    this.lives = 1;
    this.over = null;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      if (item?.kind === 'hazard' && item.y > 0.4) this.items.splice(i, 1);
    }
  }

  private moveBasket(dt: number): void {
    this.prevBasketX = this.basketX;
    const speed = BALANCE.basket.speed;
    if (this.moveDir !== 0) {
      this.basketX += this.moveDir * speed * dt;
    } else if (this.targetX !== null) {
      // Pointer: glide quickly towards the finger or mouse, without teleporting.
      const max = speed * 2.5 * dt;
      const delta = this.targetX - this.basketX;
      this.basketX += Math.max(-max, Math.min(max, delta));
    }
    const half = this.basketWidth / 2;
    this.basketX = Math.min(1 - half, Math.max(half, this.basketX));
  }

  private spawn(dt: number): void {
    this.spawnTimer -= dt;
    while (this.spawnTimer <= 0) {
      const t = this.progress;
      const { items } = BALANCE;
      this.spawnTimer += overRun(items.spawnEveryStart, items.spawnEveryEnd, t);
      const hazard = this.rng.next() < overRun(items.hazardChanceStart, items.hazardChanceEnd, t);
      const kind: ItemKind = hazard ? 'hazard' : this.rng.next() < items.gemChance ? 'gem' : 'coin';
      const speed =
        overRun(items.fallSpeedStart, items.fallSpeedEnd, t) * this.rng.range(0.85, 1.2);
      const y = -this.radius;
      this.items.push({
        id: this.nextId++,
        kind,
        x: this.rng.range(this.radius, 1 - this.radius),
        y,
        prevY: y,
        speed,
      });
    }
  }
}

/**
 * Attract-mode pilot (`?demo=1`, used to record the preview videos): steers towards the next
 * coin that can still be reached and away from hazards about to land.
 */
export function autopilotTarget(sim: CatchSim): number {
  let best: FallingItem | null = null;
  for (const item of sim.items) {
    if (item.kind === 'hazard' || item.y > sim.basketY) continue;
    const timeToLand = (sim.basketY - item.y) / item.speed;
    const reachable = Math.abs(item.x - sim.basketX) <= 1.6 * 2.5 * timeToLand + sim.basketWidth;
    if (reachable && (!best || item.y > best.y)) best = item;
  }
  let target = best ? best.x : 0.5;
  for (const item of sim.items) {
    if (item.kind !== 'hazard' || item.y > sim.basketY || item.y < sim.basketY - 0.25) continue;
    if (Math.abs(item.x - target) < sim.basketWidth / 2 + sim.radius * 1.5) {
      target = item.x < 0.5 ? item.x + sim.basketWidth : item.x - sim.basketWidth;
    }
  }
  return target;
}
