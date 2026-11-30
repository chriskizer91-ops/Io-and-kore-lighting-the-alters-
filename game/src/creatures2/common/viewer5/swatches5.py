# More brush-detail swatches for slip creatures5, cut from images already in this repo, added beside tools/swatches.py's
# (same folder, same index.json, same treatment: grey detail around a mean, no colour):
#   horn  - Kore's horn texture (game/tex/kore_horn.jpg): flowing grain for horns and antlers
#   cloth - Kore's cloak texture (game/tex/kore_cloak.jpg): woven folds for the scarecrows' old coats
#   straw - the Glowcap's chevron-patterned cap patches (Chris's M7, game/src/m7data.js): straw, wicker, sheaves
#   stone - the Thornhound's stone plates (Chris's M7): flint, chalk, granite, millstone
#   feath - the Wickstoat's flank strokes, finer (Chris's M7): small feathers
#   python3 swatches5.py [out]   (run tools/swatches.py first)
import sys, os, io, json, base64
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(ROOT, '..', '..', '..', '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/c2/swatch'
s = open(os.path.join(GAME, 'src', 'm7data.js')).read(); D = json.loads(s[s.index('{'):].rstrip().rstrip(';'))
def m7(k): return Image.open(io.BytesIO(base64.b64decode(D[k]['tex']['color'].split(',', 1)[1]))).convert('RGB')
def tex(f): return Image.open(os.path.join(GAME, 'tex', f)).convert('RGB')
CUTS = {
  'horn':  (lambda: tex('kore_horn.jpg'), (0, 0, 128, 128)),
  'cloth': (lambda: tex('kore_cloak.jpg'), (0, 0, 128, 128)),
  'straw': (lambda: m7('glowcap'), (262, 342, 326, 398)),
  'stone': (lambda: m7('thornhound'), (28, 200, 188, 330)),
  'feath': (lambda: m7('wickstoat'), (188, 455, 268, 600)),
}
idx = json.load(open(os.path.join(OUT, 'index.json')))
for name, (src, box) in CUTS.items():
    im = src().crop(box)
    if name == 'feath': im = im.resize((im.width // 2, im.height // 2))
    L = np.asarray(im.convert('L'), np.float32)
    blur = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(radius=max(4, min(L.shape) // 8))), np.float32)
    d = L - blur; d = d / (np.std(d) + 1e-3); out = np.clip(158 + d * 38, 0, 255).astype(np.uint8)
    out.tofile(os.path.join(OUT, name + '.raw')); Image.fromarray(out).save(os.path.join(OUT, name + '.png'))
    idx[name] = {'w': out.shape[1], 'h': out.shape[0], 'from': f'{name} {box} (slip creatures5)'}
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
print('swatches5', {k: (idx[k]['w'], idx[k]['h']) for k in CUTS})
