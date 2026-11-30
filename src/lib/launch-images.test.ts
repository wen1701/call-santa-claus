import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import images from './launch-images.json';

describe('native launch assets', () => {
  it('ships real PNGs with the dimensions selected by each iOS media query', () => {
    expect(new Set(images.map(image => image.media)).size).toBe(images.length);
    for (const image of images) {
      const bytes = readFileSync(new URL(`../../public${image.href}`, import.meta.url));
      expect(bytes.subarray(1, 4).toString()).toBe('PNG');
      expect(bytes.readUInt32BE(16)).toBe(image.width);
      expect(bytes.readUInt32BE(20)).toBe(image.height);
      const width = Number(image.media.match(/device-width: (\d+)/)![1]);
      const height = Number(image.media.match(/device-height: (\d+)/)![1]);
      const ratio = Number(image.media.match(/pixel-ratio: (\d+)/)![1]);
      expect([image.width, image.height]).toEqual((image.media.includes('orientation: portrait') ? [width, height] : [height, width]).map(size => size * ratio));
    }
  });
});
