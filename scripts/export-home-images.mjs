// Encode responsive copies from original artwork; never replace the originals.
// Run with the locked sharp version after an intentional artwork update.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const path = name => fileURLToPath(new URL(`../${name}`, import.meta.url));
for (const name of ['santa', 'elsa', 'mrs-claus', 'comet']) {
  for (const width of name === 'santa' ? [192, 384, 768] : [384, 768]) {
    await sharp(path(`public/images/${name}.png`)).resize({ width })
      .avif({ quality: 45, effort: 6 })
      .toFile(path(`public/images/${name}-${width}-v2.avif`));
  }
}
await sharp(path('public/brand/icon-128.png')).webp({ quality: 90, alphaQuality: 100 })
  .toFile(path('public/brand/logo-128-v2.webp'));
