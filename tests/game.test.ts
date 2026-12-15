import { describe, expect, it } from 'vitest';
import { KeyValueSaveService, MemoryStore } from '../src/core/save/SaveService';
import { SAVE_CODEC } from '../src/game/save/migrations';
import { GameSession } from '../src/game/session';

/** Tests for the game's own rules. Add one for every rule your game adds to GameSession. */
describe('GameSession', () => {
  const start = (store = new MemoryStore()) => {
    let now = 1_800_000_000_000;
    const saves = new KeyValueSaveService(store, 'test', SAVE_CODEC);
    return { store, session: GameSession.start(saves, () => (now += 1000)) };
  };

  it('books runs and saves them at once', () => {
    const { store, session } = start();
    expect(session.data.runs).toBe(0);
    expect(session.finishRun()).toBe(1);
    expect(session.finishRun()).toBe(2);
    const reloaded = start(store).session;
    expect(reloaded.data.runs).toBe(2);
    expect(reloaded.loadStatus).toBe('loaded');
  });

  it('saves the audio settings', () => {
    const { store, session } = start();
    session.setMusic(false);
    session.setSound(false);
    expect(start(store).session.data.settings).toEqual({ music: false, sound: false });
  });

  it('notifies listeners after every change, until unsubscribed', () => {
    const { session } = start();
    let calls = 0;
    const unsubscribe = session.subscribe(() => (calls += 1));
    session.finishRun();
    session.setMusic(false);
    unsubscribe();
    session.finishRun();
    expect(calls).toBe(2);
  });

  it('resets all progress (debug only)', () => {
    const { store, session } = start();
    session.finishRun();
    session.debugReset();
    expect(session.data.runs).toBe(0);
    expect(start(store).session.data.runs).toBe(0);
  });
});
