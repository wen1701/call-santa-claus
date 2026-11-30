import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { stat } from 'node:fs/promises';
const input = fileURLToPath(new URL('../public/brand/og-image.jpg', import.meta.url));
const output = fileURLToPath(new URL('../public/brand/recipe-cover.webp', import.meta.url));
await sharp(input).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toFile(output);
const bytes = (await stat(output)).size;
if (bytes >= 150000) throw new Error(`Recipe cover exceeds 150 KB: ${bytes}`);
console.log(`Recipe cover: ${bytes} bytes`);
