# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow==12.0.0"]
# ///
"""Export responsive WebP files from the original GPT artwork: uv run scripts/export-images.py."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'public' / 'images'
for name in ('santa', 'elsa', 'mrs-claus', 'comet', 'north-pole'):
    source = root / f'{name}.png'
    with Image.open(source) as original:
        original = original.convert('RGB')
        widths = (960, 1200, 1440, original.width) if name == 'north-pole' else (384, 768)
        for width in widths:
            height = round(original.height * width / original.width)
            suffix = '' if width == widths[-1] else f'-{width}'
            target = root / f'{name}{suffix}.webp'
            resized = original.resize((width, height), Image.Resampling.LANCZOS)
            resized.save(target, 'WEBP', quality=74, method=6)
            with Image.open(target) as exported:
                assert exported.size == (width, height)
            print(f'{target.name}: {width}x{height}, {target.stat().st_size:,} bytes')
# Responsive mobile crop matches the existing CSS object-position (56%).
# Only deterministic crop/resize and format conversion; retain the GPT master.
from PIL import ImageOps
with Image.open(root / 'north-pole.png') as original:
    for width in (480, 768):
        cropped = ImageOps.fit(original.convert('RGB'), (width, round(width * 276 / 360)), Image.Resampling.LANCZOS, centering=(.56, .5))
        cropped.save(root / f'north-pole-mobile-{width}.webp', 'WEBP', quality=76, method=6)
        cropped.save(root / f'north-pole-mobile-{width}.avif', 'AVIF', quality=40)
    for width in (960, 1200, 1440):
        resized = original.convert('RGB').resize((width, round(original.height * width / original.width)), Image.Resampling.LANCZOS)
        resized.save(root / f'north-pole-{width}.avif', 'AVIF', quality=40)

# Keep the complete decorative hero in the first HTML response (via inline CSS).
# These two crops total ~44 KB; never inline character portraits or original PNGs.
critical = root.parents[1] / 'src' / 'assets'
critical.mkdir(exist_ok=True)
with Image.open(root / 'north-pole.png') as source:
    image = source.convert('RGB')
    variants = {
        'hero-mobile': ImageOps.fit(image, (640, 491), Image.Resampling.LANCZOS, centering=(.56, .5)),
        'hero-desktop': image.resize((1200, 400), Image.Resampling.LANCZOS),
    }
    for name, resized in variants.items():
        resized.save(critical / f'{name}.avif', 'AVIF', quality=30)
