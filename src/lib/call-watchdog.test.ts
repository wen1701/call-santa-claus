import { describe, expect, it } from 'vitest';
import { CallWatchdog } from './call-watchdog';
describe('missing voice recovery', () => {
  it('bounds a connected but silent track', () => {
    const w = new CallWatchdog(); w.connected(0);
    expect(w.check(24_999)).toBeNull();
    expect(w.check(25_000)).toBe('first_audio');
  });
  it('never times out a quiet child after the greeting', () => {
    const w = new CallWatchdog(); w.connected(0); w.audio();
    expect(w.check(360_000)).toBeNull();
  });
  it('waits for a final user turn, and repeated history cannot extend the timeout', () => {
    const w = new CallWatchdog(); w.connected(0); w.audio(0);
    w.userTurn(1, 1, false, 1000); expect(w.check(15_999)).toBeNull();
    w.userTurn(1, 1, true, 90_000);
    expect(w.check(105_000)).toBe('slow_reply');
    w.userTurn(1, 1, true, 120_000);
    expect(w.check(135_000)).toBe('reply');
  });
  it('old audio cannot satisfy a new reply; the matching turn can', () => {
    const w = new CallWatchdog(); w.connected(0); w.audio(0);
    w.userTurn(2, 1, true, 1000); w.audio(1);
    expect(w.check(16_000)).toBe('slow_reply');
    w.interrupted(1); expect(w.check(16_000)).toBe('slow_reply');
    w.audio(2); expect(w.check(60_000)).toBeNull();
  });
  it('new speech or an interruption cancels a pending reply', () => {
    const w = new CallWatchdog(); w.connected(0); w.audio(0);
    w.userTurn(1, 1, true, 1000); w.userTurn(2, 1, false, 2000);
    expect(w.check(3000)).toBeNull();
    w.userTurn(2, 1, true, 60_000); w.interrupted(2);
    w.userTurn(2, 1, true, 80_000);
    expect(w.check(120_000)).toBeNull();
  });
  it('distinguishes playback blocking and allows a fresh recovery window', () => {
    const w = new CallWatchdog(); w.connected(0); w.playbackBlocked(1000);
    w.audio(0); expect(w.check(30_000)).toBeNull();
    w.playbackBlocked(50_000); expect(w.check(61_000)).toBe('playback');
    w.playbackResumed(62_000); expect(w.check(86_999)).toBeNull();
    expect(w.check(87_000)).toBe('first_audio');
  });
});

it('detects a stuck partial transcript without timing out ongoing speech', () => {
  const w = new CallWatchdog(); w.connected(0); w.audio(0);
  w.userTurn(1, 1, false, 1000, 'I');
  w.userTurn(1, 1, false, 10000, 'I would like');
  expect(w.check(24999)).toBeNull(); expect(w.check(25000)).toBe('slow_reply');
  w.userTurn(1, 1, false, 30000, 'I would like');
  expect(w.check(55000)).toBe('reply');
});
it('resumes reply timing after transport recovery without forgetting the unanswered turn', () => {
  const w = new CallWatchdog(); w.connected(0); w.audio(0);
  w.userTurn(1, 1, true, 1000); w.pause(5000);
  expect(w.check(20000)).toBeNull(); w.resume(22000);
  expect(w.check(32999)).toBeNull(); expect(w.check(33000)).toBe('slow_reply');
  expect(w.check(63000)).toBe('reply');
});
