# Cut the far land out of the Aethermoor map, around a region's place on it, for game/src/edges/farland.js.
# Reads the map's height and ground-kind pictures (the same way tools/mapedit/patch_island.py does) and writes
# farland_data.js: two small pictures (PNG, as data URLs) of height (red*256+green, atlas units*10+1000) and kind (blue).
#   near: 300 x 300 data pixels (40 m each, 12 km) round the region's middle
#   far:  the whole map at a quarter (160 m each)
# Run:  python3 game/src/edges/make_farland.py map/aethermoor-map.html 420 2732 home game/src/edges/farland_data.js
import re, base64, io, sys, json
import numpy as np
from PIL import Image
SRC, AX, AY, NAME, OUT = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
html = open(SRC, encoding='utf-8').read()
def grab(key): return re.search(key + r': "data:image/png;base64,([A-Za-z0-9+/=]+)"', html)
hp = np.array(Image.open(io.BytesIO(base64.b64decode(grab('height').group(1)))).convert('RGB')).astype(np.int32)
kp = np.array(Image.open(io.BytesIO(base64.b64decode(grab('kinds').group(1)))).convert('RGB')).astype(np.int32)
H = (hp[:, :, 0] * 256 + hp[:, :, 1]) / 10 - 100           # atlas height units (10 m); below 0 is under the sea
K = kp[:, :, 0]
DH, DW = H.shape
cx, cy = AX / 4, AY / 4                                     # the region's middle in data pixels (continuous)
def pack(h, k):
    v = np.clip(np.round((h + 100) * 10), 0, 65535).astype(np.int32)
    a = np.zeros(h.shape + (3,), np.uint8); a[:, :, 0] = v >> 8; a[:, :, 1] = v & 255; a[:, :, 2] = k
    b = io.BytesIO(); Image.fromarray(a, 'RGB').save(b, 'PNG', optimize=True); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
# near: 300 x 300 data pixels; outside the map it is open sea
NN = 300; c0, r0 = int(round(cx - NN / 2)), int(round(cy - NN / 2))
nh = np.full((NN, NN), -15.0); nk = np.zeros((NN, NN), np.int32)
ys, xs = slice(max(0, r0), min(DH, r0 + NN)), slice(max(0, c0), min(DW, c0 + NN))
nh[ys.start - r0:ys.stop - r0, xs.start - c0:xs.stop - c0] = H[ys, xs]
nk[ys.start - r0:ys.stop - r0, xs.start - c0:xs.stop - c0] = K[ys, xs]
# far: the whole map, 4 x 4 data pixels to one (mean height, most common kind)
fh = H.reshape(DH // 4, 4, DW // 4, 4).mean(axis=(1, 3))
kk = K.reshape(DH // 4, 4, DW // 4, 4).transpose(0, 2, 1, 3).reshape(DH // 4, DW // 4, 16)
fk = np.apply_along_axis(lambda a: np.bincount(a, minlength=13).argmax(), 2, kk)
out = {
  'name': NAME, 'atlas': [AX, AY],
  'near': {'png': pack(nh, nk), 'w': NN, 'h': NN, 'x0': c0, 'y0': r0, 'px': 40},     # data pixel (x0, y0) is the picture's top left
  'far': {'png': pack(fh, fk), 'w': DW // 4, 'h': DH // 4, 'x0': 0, 'y0': 0, 'px': 160},
  'mapData': [DW, DH, 40],
}
js = ('// Made by make_farland.py from map/aethermoor-map.html: the far land round ' + NAME + ' (atlas ' + f'{AX:g}, {AY:g}' + ').\n'
      '// Heights: (red*256 + green)/10 - 100 atlas units (x10 for metres); blue: the map\'s kind of ground.\n'
      'export const FARLAND = ' + json.dumps(out) + ';\n')
open(OUT, 'w').write(js)
print('near', NN, 'px at 40 m, top-left data px', c0, r0, '| far', DW // 4, 'x', DH // 4, 'at 160 m | file', round(len(js) / 1024), 'KB')
