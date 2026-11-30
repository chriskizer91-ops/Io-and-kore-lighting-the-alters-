# More brush-detail swatches for the creatures of Frostcrown, the Red Mesas and the Glass Desert (slip creatures8),
# cut from images that already exist: Chris's Hoarmantle and Forge-Spark (Aethermoor M7, in Coven) and Coven's own
# texture packs. Coven is only read. Adds grey .raw swatches to the folder tools/swatches.py writes, and merges its
# index.json, so tools/bake.mjs can read them with sw(name, s, t).
#   python3 ../tools/swatches.py && python3 swatches8.py [coven checkout] [out]
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
COVEN = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/chriskizer91-ops/coven-of-the-moon-faire'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/c2/swatch'
M7 = os.path.join(COVEN, 'game', 'battle', 'models', 'm7'); TP = os.path.join(COVEN, 'game', 'texture-packs', 'made-web')
os.makedirs(OUT, exist_ok=True)
# name: (image, box x0, y0, x1, y1 or None for the whole image, target size), what it is
CUTS = {
  'hair':   (os.path.join(M7, 'hoarmantle', 'color-1024.webp'), (30, 740, 180, 1000), None),  # the Hoarmantle's long hanging hair
  'horn':   (os.path.join(M7, 'hoarmantle', 'color-1024.webp'), (338, 455, 452, 560), None),  # its ridged horn
  'ember':  (os.path.join(M7, 'forge-spark', 'color-512.webp'), (20, 20, 250, 250), None),    # the Forge-Spark's cracked ember skin
  'ice':    (os.path.join(TP, 'shared_ice.webp'), None, (256, 256)),                           # Coven's ice
  'icefall':(os.path.join(TP, 'frozen_waterfall_ice.webp'), None, (256, 256)),                 # Coven's frozen waterfall
  'rock':   (os.path.join(TP, 'shared_rock_cliff.webp'), None, (256, 256)),                    # Coven's cliff rock
  'snow':   (os.path.join(TP, 'shared_snow.webp'), None, (256, 256)),                          # Coven's snow
  'stone':  (os.path.join(TP, 'eldergrove_ruin_stone.webp'), None, (256, 256)),                # Coven's ruin stone
}
idx_path = os.path.join(OUT, 'index.json')
index = json.load(open(idx_path)) if os.path.exists(idx_path) else {}
for name, (path, box, size) in CUTS.items():
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(box)
    if size: im = im.resize(size, Image.LANCZOS)
    L = np.asarray(im.convert('L'), np.float32)
    blur = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=max(4, min(L.shape) // 8))), np.float32)
    d = L - blur; d = d / (np.std(d) + 1e-3)
    out = np.clip(158 + d * 38, 0, 255).astype(np.uint8)
    out.tofile(os.path.join(OUT, name + '.raw'))
    index[name] = {'w': out.shape[1], 'h': out.shape[0], 'from': f'{os.path.relpath(path, COVEN)} {box}'}
    Image.fromarray(out).save(os.path.join(OUT, name + '.png'))
json.dump(index, open(idx_path, 'w'), indent=1)
print('swatches8', {k: (index[k]['w'], index[k]['h']) for k in CUTS})
