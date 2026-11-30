import { describe, expect, it, vi } from 'vitest';
import { LocalCamera } from './local-camera';
const source = () => { const stop = vi.fn(); return { stop, stream: { getTracks: () => [{ stop }] } as unknown as MediaStream }; };
describe('local camera ownership', () => {
  it('stops every owned track on close and tolerates repeat cleanup', async () => {
    const c = new LocalCamera(), s = source(); await c.start(async () => s.stream); c.stop(); c.stop(); expect(s.stop).toHaveBeenCalledTimes(1);
  });
  it('closes a stream granted after hangup instead of activating it', async () => {
    const c = new LocalCamera(), s = source(); let grant!: (s: MediaStream) => void;
    const pending = c.start(() => new Promise(resolve => { grant = resolve; }));
    c.stop(); grant(s.stream); expect(await pending).toBeNull(); expect(s.stop).toHaveBeenCalledOnce();
  });
  it('recovers from permission denial without retaining a stream', async () => {
    const c = new LocalCamera(), s = source(); await expect(c.start(async () => { throw new Error('denied'); })).rejects.toThrow('denied');
    expect(await c.start(async () => s.stream)).toBe(s.stream); c.stop(); expect(s.stop).toHaveBeenCalledOnce();
  });
});
