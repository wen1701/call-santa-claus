# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow==12.0.0"]
# ///
"""Resize and encode the GPT decoration masters; preserve the artwork and alpha."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
for name, widths in {'pine-garland-v2': (720, 1200), 'winter-village-v2': (800, 1600)}.items():
    with Image.open(root / 'assets' / 'artwork' / f'{name}.png') as master:
        assert master.mode == 'RGBA'
        for width in widths:
            size = (width, round(master.height * width / master.width))
            image = master.resize(size, Image.Resampling.LANCZOS)
            target = root / 'public' / 'decor' / f'{name}-{width}.webp'
            image.save(target, 'WEBP', quality=82, method=6)
            with Image.open(target) as check:
                assert check.size == size and check.mode == 'RGBA'
            print(f'{target.name}: {size}, {target.stat().st_size} bytes')
            avif = target.with_suffix('.avif')
            image.save(avif, 'AVIF', quality=55)
            with Image.open(avif) as check:
                assert check.size == size and check.mode == 'RGBA'
            print(f'{avif.name}: {size}, {avif.stat().st_size} bytes')
