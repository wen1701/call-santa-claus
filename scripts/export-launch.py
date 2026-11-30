# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow==12.0.0", "fonttools[woff]==4.60.1"]
# ///
"""Export native iOS launch layouts from the existing brand assets and English copy.
Run: uv run scripts/export-launch.py. No AI image generation or provider calls.
"""
from pathlib import Path
from io import BytesIO
import json
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
root = Path(__file__).resolve().parents[1]
brand = root / 'public/brand'
out = brand / 'launch'
out.mkdir(exist_ok=True)
copy = json.loads((root / 'src/locales/en.json').read_text())
def font(name, size):
    source = TTFont(root / f'public/fonts/{name}.woff2')
    source.flavor = None
    data = BytesIO(); source.save(data); data.seek(0)
    return ImageFont.truetype(data, size)
# CSS screen sizes and device-pixel ratios, with both orientations.
screens = [(320,568,2),(375,667,2),(414,736,3),(375,812,3),(390,844,3),
           (393,852,3),(402,874,3),(414,896,2),(414,896,3),(428,926,3),
           (430,932,3),(440,956,3),(768,1024,2),(810,1080,2),(820,1180,2),
           (834,1194,2),(1024,1366,2)]
links=[]
for sw,sh,dpr in screens:
    for orientation in ['portrait','landscape']:
        cw,ch = (sw,sh) if orientation == 'portrait' else (sh,sw)
        w,h=cw*dpr,ch*dpr
        image=Image.new('RGB',(w,h),'#123d2f'); draw=ImageDraw.Draw(image)
        center=round(h*.44); icon_size=112*dpr
        icon=Image.open(brand/'icon-512.png').convert('RGBA').resize((icon_size,icon_size),Image.Resampling.LANCZOS)
        mask=Image.new('L',icon.size); ImageDraw.Draw(mask).rounded_rectangle((0,0,icon_size,icon_size),radius=28*dpr,fill=255)
        image.paste(icon,((w-icon_size)//2,center-86*dpr),mask)
        title=font('fraunces-normal-en-v1',(28 if cw<375 else 32)*dpr)
        draw.text((w/2,center+54*dpr),copy['common']['callSantaClaus'],font=title,fill='#fff3dc',anchor='mm')
        label_font=font('nunito-sans-en-v1',14*dpr)
        label=copy['launch']['poweredBy']; label_width=draw.textlength(label,font=label_font)
        agora_width=84*dpr
        agora=Image.open(brand/'agora-logo.png').convert('RGBA')
        agora=agora.resize((agora_width,round(agora.height*agora_width/agora.width)),Image.Resampling.LANCZOS)
        total=label_width+10*dpr+agora_width
        baseline=h-(40 if ch<500 else 64)*dpr
        draw.text(((w-total)/2,baseline),label,font=label_font,fill='#d3dfd5',anchor='lm')
        # Optical offset accounts for the wordmark's descender.
        image.paste(agora,(round((w-total)/2+label_width+10*dpr),round(baseline-agora.height/2+3*dpr)),agora)
        filename=f'launch-{w}x{h}-v1.png'; image.save(out/filename,optimize=True)
        links.append({'href':f'/brand/launch/{filename}','width':w,'height':h,
                      'media':f'(device-width: {sw}px) and (device-height: {sh}px) and (-webkit-device-pixel-ratio: {dpr}) and (orientation: {orientation})'})
(root/'src/lib/launch-images.json').write_text(json.dumps(links,indent=2)+'\n')
print(f'Exported {len(links)} startup images; {sum(p.stat().st_size for p in out.glob("*.png"))//1024} KiB total')
