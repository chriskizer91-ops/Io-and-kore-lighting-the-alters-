# Put the Eleven Altars valley into the south-west island of the Aethermoor 3D map, at true scale.
# Reads the map page, rewrites its height and ground-kind pictures, writes a new page.
import re, base64, io, json, sys
import numpy as np
from PIL import Image
SRC, OUT, VAL = sys.argv[1], sys.argv[2], sys.argv[3]
html = open(SRC, encoding='utf-8').read()
def grab(key):
    m = re.search(key + r': "data:image/png;base64,([A-Za-z0-9+/=]+)"', html); return m
mh, mk = grab('height'), grab('kinds')
hp = np.array(Image.open(io.BytesIO(base64.b64decode(mh.group(1)))).convert('RGB')).astype(np.int32)
kp = np.array(Image.open(io.BytesIO(base64.b64decode(mk.group(1)))).convert('RGB')).astype(np.int32)
H = (hp[:, :, 0] * 256 + hp[:, :, 1]) / 10 - 100            # atlas height units (10 m)
K = kp[:, :, 0].copy()
v = np.array(json.load(open(VAL))); G = int(round(len(v) ** 0.5)); v = v.reshape(G, G)   # valley heights in metres, row j: z=-HALF+5j
HALF = (G - 1) * 5 // 2                                        # 1000 m: the valley is a ten-sided bowl 2 km across
APO = 970
def edgeD(x, z):                                               # same as the game's: 1 at the rim's crest
    s_ = 0.0
    for k in range(10):
        d_ = x * np.cos(k * np.pi / 5) + z * np.sin(k * np.pi / 5)
        if d_ > 0: s_ += (d_ / APO) ** 24
    return s_ ** (1 / 24)
KIND = dict(sea=0, river=1, lake=2, pine=3, leafy=4, grass=5, rock=11)
CX, CY = 105, 683          # data pixel of the valley's centre (atlas 420, 2732): the island's middle
N = 2 * HALF // 40          # 2 km / 40 m per data pixel
r0, c0 = CY - N // 2, CX - N // 2
def vblock(r, c):          # the valley's mean height over one 40 m data pixel (north is up: row 0 = z +800)
    z1 = HALF - r * 40; x0 = -HALF + c * 40
    j0 = int((z1 - 40 + HALF) / 5); i0 = int((x0 + HALF) / 5)
    b = v[j0:j0 + 9, i0:i0 + 9]; return b.mean(), b.min(), b.max()
ED = np.zeros((N, N)); VH = np.zeros((N, N)); VMIN = np.zeros((N, N)); VMAX = np.zeros((N, N))
for r in range(N):
    for c in range(N): VH[r, c], VMIN[r, c], VMAX[r, c] = vblock(r, c)
before = H.copy()
from scipy import ndimage as _nd
_r = np.random.default_rng(3).random((N, N)); FOREST = _nd.gaussian_filter(_r, 2.0); FOREST = (FOREST - FOREST.min()) / (FOREST.max() - FOREST.min())
# inside: the valley itself (metres -> atlas units); its water sits just above the sea
for r in range(N):
    for c in range(N):
        h = VH[r, c]; y, x = r0 + r, c0 + c
        wx, wz = -HALF + (c + 0.5) * 40, HALF - (r + 0.5) * 40
        ED[r, c] = edgeD(wx, wz)
        if ED[r, c] > 1.0: continue                              # beyond the crest: left to the skirt below
        H[y, x] = max(h, 2.0) / 10
        slope = VMAX[r, c] - VMIN[r, c]
        if VMIN[r, c] < 3 and h < 4: K[y, x] = KIND['lake']
        elif h > 110 or slope > 45: K[y, x] = KIND['rock']
        elif h > 35: K[y, x] = KIND['pine']
        elif FOREST[r, c] > 0.55: K[y, x] = KIND['leafy']
        else: K[y, x] = KIND['grass']
# a skirt 10 data pixels (400 m) wide: the rim's outer slope comes down onto the island like a mountain massif,
# with rounded corners and a ragged foot, so the valley sits inside the island instead of standing on it like a box
S = 10
rng = np.random.default_rng(7)
noise = rng.random((N + 2 * S + 8, N + 2 * S + 8))
from scipy import ndimage
noise = ndimage.gaussian_filter(noise, 2.2); noise = (noise - noise.mean()) / noise.std()
CREST = np.median([VH[r, c] for r in range(N) for c in range(N) if 0.97 < ED[r, c] <= 1.0]) / 10   # the rim's crest height
for y in range(r0 - S, r0 + N + S):
    for x in range(c0 - S, c0 + N + S):
        wx, wz = -HALF + (x - c0 + 0.5) * 40, HALF - (y - r0 + 0.5) * 40
        ed = edgeD(wx, wz)
        if ed <= 1.0: continue
        nz = noise[y - r0 + S + 4, x - c0 + S + 4]
        d = (ed - 1.0) * APO / 40 * (1 + 0.18 * nz)              # data pixels out from the crest, ragged
        if d >= S: continue
        t = d / S
        hill = CREST * (1 - t) ** 1.6 + 0.8 * nz * (1 - t)       # the massif's outer slope
        b0 = before[y, x]
        H[y, x] = max(b0, hill) if hill > 0.3 else b0
        if H[y, x] > b0 + 0.3:
            K[y, x] = KIND['rock'] if H[y, x] > 11 else (KIND['pine'] if H[y, x] > 3 else KIND['leafy'])
def enc(Hn, base):
    out = base.copy(); val = np.clip(np.round((Hn + 100) * 10), 0, 65535).astype(np.int32)
    out[:, :, 0] = val >> 8; out[:, :, 1] = val & 255; return out
def png(a):
    b = io.BytesIO(); Image.fromarray(a.astype(np.uint8), 'RGB').save(b, 'PNG', optimize=True); return base64.b64encode(b.getvalue()).decode()
newh = enc(H, hp); newk = kp.copy(); newk[:, :, 0] = K
html = html[:mh.start(1)] + png(newh) + html[mh.end(1):]
mk = grab('kinds'); html = html[:mk.start(1)] + png(newk) + html[mk.end(1):]
html = html.replace('<title>Envoi: the map of Aethermoor (where Io is)</title>', '<title>Aethermoor, with Io and Kore\'s valley</title>')
# this game's own page: its title, its controls and its look (map_ui.js and map_ui.css, next to this script)
import os
HERE = os.path.dirname(os.path.abspath(__file__))
def swap(old, new):
    global html
    assert html.count(old) == 1, 'not found once in this copy of the map: ' + old[:60]
    html = html.replace(old, new)
swap("<title>Aethermoor, with Io and Kore's valley</title>", '<title>Io and Kore: the map of Aethermoor</title>')
swap('<button id="move" class="pill" type="button" hidden>Move Io</button>', '<button id="move" class="pill" type="button" hidden>Regions</button>')
swap('<button id="find" class="round" type="button" aria-label="Find Io" hidden>', '<button id="find" class="round" type="button" aria-label="Find Io and Kore" hidden>')
swap('<b>Put Io in…</b>', '<b>The eleven places</b>')
swap('</style>\n</head>', open(os.path.join(HERE, 'map_ui.css')).read() + '</style>\n</head>')
swap('      if (lines > 0.5) {', '      if (lines > 0.5 && false) {') # Coven's zone lines are not drawn here
i = html.index("<script>\n(function () {\n  'use strict';\n  const $ = (id) => document.getElementById(id), P = window.MapPlaces;")
j = html.index('</script>', i) + len('</script>')
html = html[:i] + '<script>\n' + open(os.path.join(HERE, 'map_ui.js')).read() + '</script>' + html[j:]
# this game's map shows the whole of Aethermoor: no mist over zones Coven keeps closed
MIST = 'uMistAmt: { value: 1 }'
assert html.count(MIST) == 1, 'the mist setting moved in this copy of the map'
html = html.replace(MIST, 'uMistAmt: { value: 0 }')
open(OUT, 'w', encoding='utf-8').write(html)
print('valley data px rows', r0, r0 + N - 1, 'cols', c0, c0 + N - 1, '| atlas centre', CX * 4, CY * 4)
print('valley heights on map (atlas units): floor median', np.median(H[r0+8:r0+32, c0+8:c0+32]).round(2), 'rim max', H[r0:r0+N, c0:c0+N].max().round(1))
print('changed pixels', int((np.abs(H - before) > 0.05).sum()))
