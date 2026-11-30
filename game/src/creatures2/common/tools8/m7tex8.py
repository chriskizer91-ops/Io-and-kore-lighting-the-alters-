# Step 1 of bringing Chris's Aethermoor M7 creatures into this game's baked format (slip creatures8), unchanged:
# reads their pictures (Coven's files for the Hoarmantle and the Forge-Spark, this game's game/src/m7data.js for the
# Wickstoat) and writes them as raw planes for m7conv8.mjs, with a strip under the atlas for the few small pieces Coven
# adds in code (the Wickstoat's ice spines and their sparks; the Hoarmantle's eyes; its face pictures from Chris's sheet).
# Coven is only read.     python3 m7tex8.py snowstoat hoarmantle forgespark
import sys, os, io, json, base64
import numpy as np
from PIL import Image
COVEN = '/home/claude/chriskizer91-ops/coven-of-the-moon-faire'
M7 = os.path.join(COVEN, 'game', 'battle', 'models', 'm7')
ROOT = os.path.dirname(os.path.abspath(__file__)); GAME_M7 = os.path.join(ROOT, '..', '..', '..', 'm7data.js')
OUT = '/tmp/c8/m7'
KEYS = {
  'snowstoat': {'from': 'game', 'm7': 'wickstoat', 'A': 1024, 'strip': 64},
  'hoarmantle': {'from': 'coven', 'dir': 'hoarmantle', 'A': 1024, 'strip': 64},
  'forgespark': {'from': 'coven', 'dir': 'forge-spark', 'A': 512, 'strip': 0},
}
def load(src, size, mode='RGB'):
    im = Image.open(io.BytesIO(base64.b64decode(src.split(',', 1)[1]))) if isinstance(src, str) and src.startswith('data:') else Image.open(src)
    return np.asarray(im.convert(mode).resize((size, size), Image.LANCZOS))
for key in [a for a in sys.argv[1:]] or list(KEYS):
    k = KEYS[key]; A = k['A']; H = A + k['strip']; d = os.path.join(OUT, key); os.makedirs(d, exist_ok=True)
    if k['from'] == 'game':
        s = open(GAME_M7).read(); D = json.loads(s[s.index('{'):].rstrip().rstrip(';'))[k['m7']]; T = D['tex']
        tex = {'color': T['color'], 'normal': T['normal'], 'ao': T.get('ao') or T.get('orm'), 'emit': T.get('emit')}
    else:
        folder = os.path.join(M7, k['dir']); files = {f.split('-')[0]: os.path.join(folder, f) for f in os.listdir(folder) if f.endswith('.webp') and '-' in f and f.split('-')[0] in ('color', 'normal', 'ao', 'orm', 'emit')}
        tex = {'color': files['color'], 'normal': files['normal'], 'ao': files.get('ao') or files.get('orm'), 'emit': files.get('emit')}
    col = np.zeros((H, A, 3), np.uint8); nrm = np.zeros((H, A, 3), np.uint8); nrm[...] = (128, 128, 255); ao = np.full((H, A), 255, np.uint8); emit = np.zeros((H, A), np.uint8)
    col[:A] = load(tex['color'], A); nrm[:A] = load(tex['normal'], A)
    if tex['ao']: ao[:A] = load(tex['ao'], A)[..., 0]
    if tex['emit']: e = load(tex['emit'], A).astype(np.float32); emit[:A] = np.clip(e.max(axis=2), 0, 255).astype(np.uint8)
    # the strip: flat patches of colour for the pieces made in code (x, y, w, h in atlas pixels)
    patches = {}
    if k['strip']:
        S = k['strip']; y0 = A + 4; w = S - 8
        for i, (name, rgb, glow) in enumerate([('ice', (0x9c, 0xd4, 0xee), 0), ('spark', (0xff, 0xc8, 0x6a), 255), ('eye', (0x7f, 0xa8, 0xc0), 0), ('lid', (0x2c, 0x2f, 0x36), 0), ('pupil', (0x0a, 0x0c, 0x10), 0)]):
            x0 = 4 + i * (w + 8); col[y0:y0 + w, x0:x0 + w] = rgb; emit[y0:y0 + w, x0:x0 + w] = glow; patches[name] = [x0, y0, w, w]
    col.tofile(os.path.join(d, 'color.raw')); nrm.tofile(os.path.join(d, 'normal.raw')); ao.tofile(os.path.join(d, 'ao.raw')); emit.tofile(os.path.join(d, 'emit.raw'))
    layout = {'AW': A, 'AH': H, 'patches': patches, 'from': {n: (v if isinstance(v, str) and not v.startswith('data:') else 'game/src/m7data.js') for n, v in tex.items() if v}}
    if key == 'hoarmantle': # Chris's sheet, as Coven cut it for the face: kept whole (RGBA), projected onto the model's own face by m7conv8.mjs
        for side in ('front', 'side'):
            im = Image.open(os.path.join(M7, 'hoarmantle', f'face-{side}.webp')).convert('RGBA'); a = np.asarray(im); a.tofile(os.path.join(d, f'face-{side}.raw')); layout[f'face-{side}'] = [im.size[0], im.size[1]]
    json.dump(layout, open(os.path.join(d, 'layout.json'), 'w'), indent=1)
    print(key, A, H, sorted(patches), {n: os.path.basename(str(v)) for n, v in layout['from'].items()})
