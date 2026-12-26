"""Regenerate the inline low-resolution material maps. Needs Pillow only."""
from base64 import b64encode
from io import BytesIO
from json import dumps
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1] / 'public'
sizes = {
    'grass_ground': 128, 'dirt': 128, 'gravel_road': 128,
    'golden_gate_hills': 128, 'belfast_sunset_puresky': 96, 'firs': 96
}
previews = {}
for path in sorted((root / 'materials').glob('*.webp')):
    name = path.stem
    if name.endswith('_n'):
        continue
    with Image.open(path) as im:
        side = sizes.get(name, 48)
        im.thumbnail((side, side), Image.Resampling.LANCZOS)
        rgb = im.convert('RGB').resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
        base = '#%02x%02x%02x' % rgb if 'A' not in im.getbands() else 'transparent'
        # Distant trees are cut out with alphaTest. Avoid a large lossless alpha channel.
        if name == 'firs':
            im.putalpha(im.getchannel('A').point(lambda a: 255 if a >= 86 else 0))
        preview = BytesIO()
        im.save(preview, 'WEBP', quality=76, method=6)
        previews[name] = [base, b64encode(preview.getvalue()).decode('ascii')]

out = root / 'render' / 'previews.json'
out.write_text(dumps(previews, indent=1) + '\n', encoding='utf-8', newline='\n')
print(f'{len(previews)} material previews, {out.stat().st_size} bytes')
