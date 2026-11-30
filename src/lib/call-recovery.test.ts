import { describe, expect, it } from 'vitest';
import { RequestError } from './api-client';
import { callCanRetry } from './call-recovery';
describe('call recovery actions', () => {
  it('does not invite immediate retry when the daily limit or balance is exhausted', () => {
    expect(callCanRetry(new RequestError('limit', 'Limit', 429))).toBe(false);
    expect(callCanRetry(new RequestError('minutes', 'Minutes', 402))).toBe(false);
  });
  it('allows retry for temporary connection and device failures', () => {
    expect(callCanRetry(new RequestError('network', 'Offline', 0))).toBe(true);
    expect(callCanRetry(new Error('Microphone permission denied'))).toBe(true);
    expect(callCanRetry(new RequestError('service', 'Unavailable', 502))).toBe(true);
  });
});
