import { describe, expect, it } from 'vitest';
import { resolveCallMode } from './call-mode';
describe('video-first Santa preparation', () => {
  it('defaults to video when availability arrives asynchronously', () => {
    expect(resolveCallMode('santa', false, null)).toBe('voice');
    expect(resolveCallMode('santa', true, null)).toBe('video');
  });
  it('preserves an explicit voice choice or recovery through account refreshes', () => {
    expect(resolveCallMode('santa', true, 'voice')).toBe('voice');
    expect(resolveCallMode('santa', false, 'voice')).toBe('voice');
    expect(resolveCallMode('santa', true, 'voice')).toBe('voice');
  });
  it('does not offer video for unsupported characters or unavailable service', () => {
    expect(resolveCallMode('santa', false, 'video')).toBe('voice');
    expect(resolveCallMode('elsa', true, 'video')).toBe('voice');
    expect(resolveCallMode('mrs-claus', true, 'video')).toBe('voice');
    expect(resolveCallMode('comet', true, null)).toBe('voice');
  });
});
