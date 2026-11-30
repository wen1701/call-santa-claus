import { describe, expect, it, vi } from 'vitest';
import { liveAvatarReadiness } from './avatar-readiness';
const response = (value: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(value), { status })) as unknown as typeof fetch;
describe('video budget preflight', () => {
  it.each(['0.0', '.9', -1])('rejects insufficient credits %s before session creation', async credits => {
    expect(await liveAvatarReadiness('test-key', response({ data: { credits_left: credits } }))).toBe('credits');
  });
  it.each(['1.0', 9.5])('accepts the minimum LITE budget %s', async credits => {
    expect(await liveAvatarReadiness('test-key', response({ data: { credits_left: credits } }))).toBe('ready');
  });
  it.each([null, '', 'unknown', undefined])('does not invent a budget from malformed data %s', async credits => {
    expect(await liveAvatarReadiness('test-key', response({ data: { credits_left: credits } }))).toBe('unavailable');
  });
  it('keeps authentication and network failures distinct from exhausted credits', async () => {
    expect(await liveAvatarReadiness('test-key', response({}, 401))).toBe('unavailable');
    expect(await liveAvatarReadiness('test-key', vi.fn(async () => { throw new Error('timeout'); }) as typeof fetch)).toBe('unavailable');
  });
});
