import { describe, expect, it } from 'vitest';
import { CallFarewell } from './call-farewell';
const state = { now: 10000, remaining: 25, duration: 300, phase: 'listening', turn: 3, final: true, heardGreeting: true, blocked: false, awaitingReply: false };
describe('time-limit farewell', () => {
  it('waits through child pauses, thinking and speech, and requests only once', () => {
    const f = new CallFarewell();
    f.sample(9500, false, true, 3);
    expect(f.tick(state)).toBeNull();
    expect(f.tick({ ...state, now: 12000, phase: 'thinking' })).toBeNull();
    expect(f.tick({ ...state, now: 12000 })).toBe('say-goodbye');
    expect(f.tick({ ...state, now: 12500 })).toBeNull();
  });
  it('requires a new final turn, actual audio, and quiet playback before ending', () => {
    const f = new CallFarewell(); f.tick(state);
    expect(f.tick({ ...state, turn: 4 })).toBeNull();
    f.sample(11000, true, false, 4);
    expect(f.tick({ ...state, now: 12000, turn: 4 })).toBeNull();
    expect(f.tick({ ...state, now: 13000, turn: 4, final: false })).toBeNull();
    expect(f.tick({ ...state, now: 13000, turn: 4 })).toBe('finish');
  });
  it.each(['voice', 'transcript', 'delivery'] as const)('does not hang up after %s interrupts the farewell', kind => {
    const f = new CallFarewell(); f.userTurn('3:1:hello'); f.tick(state);
    if (kind === 'voice') f.sample(10500, false, true, 4);
    if (kind === 'transcript') f.userTurn('4:1:wait');
    if (kind === 'delivery') f.cancel();
    f.sample(11000, true, false, 4);
    expect(f.tick({ ...state, now: 13000, turn: 4 })).toBeNull();
  });
  it('does not let an earlier interruption cancel a future farewell', () => {
    const f = new CallFarewell(); f.cancel(); f.tick(state); f.sample(11000, true, false, 4);
    expect(f.tick({ ...state, now: 13000, turn: 4 })).toBe('finish');
  });
  it('supports the SDK silent state after a completed spoken turn', () => {
    expect(new CallFarewell().tick({ ...state, phase: 'silent' })).toBe('say-goodbye');
  });
  it('ignores repeated old transcripts but never closes on old audio', () => {
    const f = new CallFarewell(); f.userTurn('3:1:hello'); f.tick(state); f.userTurn('3:1:hello');
    f.sample(11000, true, false, 3);
    expect(f.tick({ ...state, now: 13000, turn: 4 })).toBeNull();
  });
  it('does not rush short calls, talk over blocked audio, or request too late', () => {
    for (const change of [{duration: 15}, {blocked: true}, {remaining: 7}, {heardGreeting: false}, {remaining: 26}, {awaitingReply: true}]) {
      expect(new CallFarewell().tick({ ...state, ...change })).toBeNull();
    }
  });
});
