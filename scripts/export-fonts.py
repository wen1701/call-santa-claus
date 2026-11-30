# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools==4.61.1", "brotli==1.2.0"]
# ///
"""Export compact English UI fonts, preserving original fonts and OFL licenses."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

root = Path(__file__).resolve().parents[1] / 'public' / 'fonts'
for name in ('fraunces-normal', 'fraunces-italic', 'nunito-sans'):
    font = TTFont(root / f'{name}-latin.woff2')
    # Display text uses one weight; body text retains the actual UI weight range.
    options = subset.Options()
    options.flavor = 'woff2'
    options.name_IDs = ['*']  # Keep attribution / license metadata.
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=list(range(0x20, 0x100)) + list(range(0x2000, 0x2070)) + [0x20ac, 0x2122])
    sub.subset(font)
    font = instantiateVariableFont(font, {'wght': (400, 800) if name == 'nunito-sans' else 600}, inplace=True)
    target = root / f'{name}-en-v1.woff2'
    font.save(target)
    print(target.name, target.stat().st_size)
