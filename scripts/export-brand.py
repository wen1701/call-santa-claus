# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow==12.0.0"]
# ///
"""Resize the GPT-generated master into the requested icon formats."""
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[1] / 'public'
with Image.open(root / 'brand/logo-source.png') as source:
    source = source.convert('RGB')
    for size in (16, 32, 48, 96, 128, 152, 167, 180, 192, 512):
        icon = source.resize((size, size), Image.Resampling.LANCZOS)
        icon.save(root / f'brand/icon-{size}.png', optimize=True)
    source.resize((512, 512), Image.Resampling.LANCZOS).save(root / 'brand/maskable-512.png', optimize=True)
    source.save(root / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
print('Exported PNG and ICO assets from the generated master.')
from PIL import ImageOps
with Image.open(root / 'brand/logo-source.png') as source:
    source.convert('RGB').resize((192, 192), Image.Resampling.LANCZOS).save(root / 'brand/maskable-192.png', optimize=True)
with Image.open(root / 'brand/share-source.png') as source:
    for name, size in [('og-image', (1200, 630)), ('twitter-image', (1200, 600))]:
        # Fit without cropping the title or logo; extend using the brand background.
        card = Image.new('RGB', size, '#123d2f')
        fitted = ImageOps.contain(source.convert('RGB'), size, Image.Resampling.LANCZOS)
        card.paste(fitted, ((size[0]-fitted.width)//2, (size[1]-fitted.height)//2))
        card.save(root / f'brand/{name}.jpg', quality=88, optimize=True)
