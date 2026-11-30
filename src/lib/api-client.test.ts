import { afterEach, describe, expect, it, vi } from 'vitest';
import { request } from './api-client';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('recoverable API requests', () => {
  it('keeps a translated server quota reason instead of a generic call error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ errorKey: 'errors.youNeedMoreCallMinutes' }, { status: 402 })));
    await expect(request('/call/start', {})).rejects.toMatchObject({ errorKey: 'errors.youNeedMoreCallMinutes' });
  });
  it('does not expose an HTML proxy failure or internal response detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<h1>internal failure</h1>', { status: 502 })));
    await expect(request('/account')).rejects.toMatchObject({ errorKey: 'common.somethingWentWrongPleaseTryAgain' });
  });
  it('provides a network recovery message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(request('/account')).rejects.toMatchObject({ errorKey: 'common.networkUnavailable' });
  });
  it('aborts a stalled account request so a retry becomes possible', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    })));
    const assertion = expect(request('/account')).rejects.toMatchObject({ errorKey: 'common.requestTimedOut' });
    await vi.advanceTimersByTimeAsync(15000);
    await assertion;
  });
});

it('preserves the daily limit reset time and status for actionable recovery', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ errorKey: 'errors.networkCallLimit', retryAt: '2026-11-25T00:00:00.000Z', limitKind: 'network' }, { status: 429 })));
  await expect(request('/call/start', {})).rejects.toMatchObject({ status: 429, retryAt: '2026-11-25T00:00:00.000Z', limitKind: 'network' });
});

it('bounds heartbeat requests at four seconds so retries fit inside the server lease', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  })));
  const assertion = expect(request('/call/heartbeat', { id: 'test' })).rejects.toMatchObject({ errorKey: 'common.requestTimedOut' });
  await vi.advanceTimersByTimeAsync(4000); await assertion;
});

it('keeps the small stop request alive during page navigation', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ history: [] })); vi.stubGlobal('fetch', fetcher);
  await request('/call/stop', { id: 'test' });
  expect(fetcher).toHaveBeenCalledWith('/api/call/stop', expect.objectContaining({ keepalive: true, method: 'POST' }));
});
