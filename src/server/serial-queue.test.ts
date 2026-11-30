import { describe, expect, it } from 'vitest';
import { SerialQueue } from './serial-queue';
describe('family mutation queue', () => {
  it('does not interleave a second reservation or alarm during provider setup', async () => {
    const queue = new SerialQueue(), seen: string[] = [];
    let release!: () => void;
    const wait = new Promise<void>(resolve => { release = resolve; });
    const first = queue.run(async () => { seen.push('reserve'); await wait; seen.push('session'); });
    const second = queue.run(async () => { seen.push('stop'); });
    await Promise.resolve();
    expect(seen).toEqual(['reserve']); release();
    await Promise.all([first, second]);
    expect(seen).toEqual(['reserve', 'session', 'stop']);
  });
  it('allows cleanup after a rejected provider operation', async () => {
    const queue = new SerialQueue();
    await expect(queue.run(async () => { throw new Error('provider unavailable'); })).rejects.toThrow();
    await expect(queue.run(async () => 'cleaned')).resolves.toBe('cleaned');
  });
});
