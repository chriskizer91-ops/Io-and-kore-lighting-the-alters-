# Cuts brush-detail swatches out of Chris's Aethermoor M7 creature textures (already in game/src/m7data.js),
# so the new creatures are painted with the same strokes. Writes grey .raw swatches + index.json to the folder given
# (default /tmp/c2/swatch).   python3 swatches.py [out]
import sys, os, io, json, base64
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/c2/swatch'
os.makedirs(OUT, exist_ok=True)
s = open(os.path.join(ROOT, '..', '..', 'm7data.js')).read()
D = json.loads(s[s.index('{'):].rstrip().rstrip(';'))
def tex(k, t): return Image.open(io.BytesIO(base64.b64decode(D[k]['tex'][t].split(',', 1)[1]))).convert('RGB')
# name: (creature, map, box x0, y0, x1, y1), what it is
CUTS = {
  'fur':   ('wickstoat', 'color', (342, 420, 408, 880)),   # the Wickstoat's back: long painted strokes
  'fur2':  ('wickstoat', 'color', (188, 455, 268, 600)),   # its flank: softer, curling strokes
  'fur3':  ('rotstag', 'color', (244, 528, 316, 648)),     # the Rot-Stag's coat: short stiff strokes
  'fur4':  ('rotstag', 'color', (338, 545, 388, 690)),     # the Rot-Stag's long hanging strokes (the deer's manes)
  'bark':  ('thornhound', 'color', (128, 300, 176, 420)),  # the Thornhound's bark-like coat
  'cap':   ('glowcap', 'color', (1160//3, 0, 512, 60)),         # the Glowcap's cap top: soft blots
  'skin':  ('glowcap', 'color', (40, 425, 96, 485)),      # the Glowcap's cap skin: smooth mottling
}
index = {}
for name, (k, t, box) in CUTS.items():
    im = tex(k, t).crop(box)
    L = np.asarray(im.convert('L'), np.float32)
    blur = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=max(4, min(L.shape) // 8))), np.float32)
    d = L - blur; d = d / (np.std(d) + 1e-3)
    out = np.clip(158 + d * 38, 0, 255).astype(np.uint8)
    out.tofile(os.path.join(OUT, name + '.raw'))
    index[name] = {'w': out.shape[1], 'h': out.shape[0], 'from': f'{k} {t} {box}'}
    Image.fromarray(out).save(os.path.join(OUT, name + '.png'))
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
print('swatches', {k: (v['w'], v['h']) for k, v in index.items()})
