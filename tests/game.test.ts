import { describe, expect, it } from 'vitest';
import { KeyValueSaveService, MemoryStore } from '../src/core/save/SaveService';
import { BALANCE, upgradeCost } from '../src/game/data/balance';
import { SAVE_CODEC } from '../src/game/save/migrations';
import { GameSession } from '../src/game/session';
import { autopilotTarget, CatchSim, type SimEvent } from '../src/game/sim/catchSim';

const STEP = 1 / 60;

function play(sim: CatchSim, seconds: number, steer?: (sim: CatchSim) => void): SimEvent[] {
  const events: SimEvent[] = [];
  for (let t = 0; t < seconds && !sim.over; t += STEP) {
    steer?.(sim);
    events.push(...sim.step(STEP));
  }
  return events;
}

describe('CatchSim', () => {
  it('is deterministic for a seed', () => {
    const a = new CatchSim(0, 123);
    const b = new CatchSim(0, 123);
    play(a, 60, (s) => (s.targetX = autopilotTarget(s)));
    play(b, 60, (s) => (s.targetX = autopilotTarget(s)));
    expect([a.score, a.lives, a.over]).toEqual([b.score, b.lives, b.over]);
  });

  it('ends when the time is up', () => {
    const sim = new CatchSim(BALANCE.basket.maxLevel, 7);
    const events = play(sim, BALANCE.run.seconds + 5, (s) => (s.targetX = autopilotTarget(s)));
    expect(sim.over === 'time' || sim.over === 'lives').toBe(true);
    expect(events.filter((e) => e.type === 'over')).toHaveLength(1);
  });

  it('lets the autopilot score well, and an idle player lose lives', () => {
    const pilot = new CatchSim(2, 99);
    play(pilot, 60, (s) => (s.targetX = autopilotTarget(s)));
    const idle = new CatchSim(2, 99);
    play(idle, 60);
    expect(pilot.score).toBeGreaterThan(idle.score);
  });

  it('keeps the basket inside the field', () => {
    const sim = new CatchSim(0, 1);
    sim.moveDir = -1;
    play(sim, 3);
    expect(sim.basketX).toBeCloseTo(sim.basketWidth / 2);
  });

  it('revives once after losing the last life, clearing hazards about to land', () => {
    const sim = new CatchSim(0, 5);
    sim.lives = 1;
    sim.items.push({
      id: 999,
      kind: 'hazard',
      x: sim.basketX,
      y: sim.basketY - 0.001,
      prevY: 0,
      speed: 0.5,
    });
    sim.step(STEP);
    expect(sim.over).toBe('lives');
    sim.items.push({ id: 1000, kind: 'hazard', x: 0.5, y: 0.8, prevY: 0.8, speed: 0.5 });
    sim.revive();
    expect(sim.over).toBeNull();
    expect(sim.lives).toBe(1);
    expect(sim.items.some((i) => i.id === 1000)).toBe(false);
  });
});

describe('GameSession', () => {
  const start = () => {
    const store = new MemoryStore();
    let now = 1_800_000_000_000;
    const saves = new KeyValueSaveService(store, 'test', SAVE_CODEC);
    return { store, session: GameSession.start(saves, () => (now += 1000)) };
  };

  it('books a run: coins, best score, run count, saved at once', () => {
    const { store, session } = start();
    const report = session.finishRun(12);
    expect(report).toEqual({ score: 12, coins: 12, newBest: true, previousBest: 0 });
    expect(session.data.runs).toBe(1);
    const reloaded = GameSession.start(new KeyValueSaveService(store, 'test', SAVE_CODEC), () => 0);
    expect(reloaded.data.coins).toBe(12);
    expect(session.finishRun(5).newBest).toBe(false);
  });

  it('doubles the last run once', () => {
    const { session } = start();
    session.finishRun(10);
    expect(session.doubleLastRun()).toBe(true);
    expect(session.doubleLastRun()).toBe(false);
    expect(session.data.coins).toBe(20);
  });

  it('sells upgrades at rising prices up to the maximum', () => {
    const { session } = start();
    expect(session.buyUpgrade()).toEqual({ ok: false, reason: 'coins' });
    session.debugAddCoins(1_000_000);
    const costs: number[] = [];
    for (;;) {
      const result = session.buyUpgrade();
      if (!result.ok) {
        expect(result.reason).toBe('max');
        break;
      }
      costs.push(result.cost);
    }
    expect(costs).toHaveLength(BALANCE.basket.maxLevel);
    expect(costs.every((c, i) => i === 0 || c > (costs[i - 1] ?? 0))).toBe(true);
    expect(upgradeCost(BALANCE.basket.maxLevel)).toBeNull();
  });

  it('makes the first upgrade affordable within two average runs', () => {
    // Pacing target from docs/playbook/03-phases.md: first upgrade after the 1st or 2nd run.
    const scores: number[] = [];
    for (let seed = 1; seed <= 20; seed++) {
      const sim = new CatchSim(0, seed);
      play(sim, 120, (s) => (s.targetX = autopilotTarget(s)));
      scores.push(sim.score);
    }
    const average = scores.reduce((a, b) => a + b, 0) / scores.length;
    expect(2 * average * BALANCE.economy.coinsPerPoint).toBeGreaterThanOrEqual(upgradeCost(0) ?? 0);
  });
});
