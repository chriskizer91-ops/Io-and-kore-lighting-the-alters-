# The ground photos for the lands8 places (Frostcrown Peaks, the Red Mesas, the Glass Desert), taken from images that
# already exist: the ground textures Coven's map of Aethermoor is painted with (map/aethermoor-map.html, its `layers`
# picture: one 512 px tile per kind of ground, in the order of its LAYER table: sand 5, desert 6, mesa 7, rock 8,
# cliff 9, snow 10, snow-on-rock 11). From the repo's top folder:
#     python3 game/src/kits/tex/make_ground.py
# 1. writes each tile as a photo for the bake (game/src/kits/tex/map_<name>.webp, 512 px), like the edges' photos
# 2. writes game/src/kits/tex/ground.js: for each place, three photos' light and dark (their broad shading taken out,
#    so they tile without showing) packed into the red, green and blue of one small picture, for the ground's shader
import base64, io, json, os, re
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
html = open(os.path.join(ROOT, 'map', 'aethermoor-map.html'), encoding='utf-8').read()
m = re.search(r'\blayers: "data:image/webp;base64,([A-Za-z0-9+/=]+)"', html)
L = Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB')
TILES = {'sand': 5, 'desert': 6, 'mesa': 7, 'rock': 8, 'cliff': 9, 'snow': 10, 'snowrock': 11}
def tile(i): return L.crop(((i % 4) * 512, (i // 4) * 512, (i % 4) * 512 + 512, (i // 4) * 512 + 512))
photos = {}
for name, i in TILES.items():
    im = tile(i); im.save(os.path.join(HERE, f'map_{name}.webp'), 'WEBP', quality=88, method=6); photos[name] = im
    print('photo', name, os.path.getsize(os.path.join(HERE, f'map_{name}.webp')), 'bytes')
# frozen waterfall ice (one of the edges' photos, Chris's texture packs): the glass's streaks
photos['ice'] = Image.open(os.path.join(ROOT, 'game', 'src', 'edges', 'bake', 'tex', 'frozen_waterfall_ice.webp')).convert('RGB').resize((512, 512))
def detail(im, size=256):
    a = np.asarray(im.convert('L'), np.float32); b = a.copy()
    for r in (24, 24, 24):          # wrap-round box blur: the broad shading, taken out
        b = sum(np.roll(b, k, 0) for k in range(-r, r + 1)) / (2 * r + 1); b = sum(np.roll(b, k, 1) for k in range(-r, r + 1)) / (2 * r + 1)
    hp = a - b; hp = hp / (hp.std() * 3.2 + 1e-6)
    out = Image.fromarray(np.clip(128 + 127 * hp, 0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
    return np.asarray(out)
PACK = {'frostcrown': ['snow', 'snowrock', 'cliff'], 'mesas': ['mesa', 'desert', 'cliff'], 'glass': ['sand', 'desert', 'ice']}
out = {}
for place, names in PACK.items():
    rgb = np.dstack([detail(photos[n]) for n in names]); b = io.BytesIO(); Image.fromarray(rgb, 'RGB').save(b, 'WEBP', quality=82, method=6)
    out[place] = {'photos': names, 'url': 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()}
    Image.fromarray(rgb, 'RGB').save(f'/tmp/ground_{place}.png')
with open(os.path.join(HERE, 'ground.js'), 'w') as f:
    f.write('// The ground photos for Frostcrown Peaks, the Red Mesas and the Glass Desert: three photos\' light and dark in the\n')
    f.write('// red, green and blue of one small tiling picture each (from Coven\'s map textures and Chris\'s ice photo).\n')
    f.write('// Written by game/src/kits/tex/make_ground.py; do not edit by hand.\n')
    for place, v in out.items(): f.write(f'export const {place.upper()} = {json.dumps(v)};\n')
print('wrote ground.js', os.path.getsize(os.path.join(HERE, 'ground.js')) // 1024, 'KB')
