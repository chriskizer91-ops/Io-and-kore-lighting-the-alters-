# Bakes a region-kit piece (game/src/kits/bake/pieces/<name>.mjs) and packs it for the game, exactly as the edges'
# bake kit does (game/src/edges/bake/bake.py, its README). From game/:
#     python3 src/kits/bake/bake.py reedbed
# (the edges' original notes follow)
# Bakes a wall-kit piece and packs it for the game. From game/:
#     python3 src/edges/bake/bake.py rockface            (about two minutes; --quick for a rough try in a few seconds)
# 1. decodes the photos the piece uses (src/edges/bake/tex/*.webp) for the painter
# 2. runs bake.mjs (source model -> near and far models + maps, into .cache/<piece>/)
# 3. packs: maps as WebP (normal map as two grey planes, x and y, so WebP's colour squeeze cannot spoil them),
#    meshes quantised, all into src/edges/bake/<piece>.baked.js; pictures of the maps into .cache/<piece>/
# To take a new photo from Chris's texture packs (read only, never written):
#     python3 src/edges/bake/bake.py --photo /home/claude/coven shared_rock_cliff
import sys, os, json, base64, io, subprocess
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
# the region kits (game/src/kits/): the same bake as the edges' wall kit, its photos (Chris's texture packs) shared
TEX = os.path.join(HERE, '..', '..', 'edges', 'bake', 'tex'); CACHE = os.path.join(HERE, '.cache')
TEX2 = os.path.join(HERE, '..', 'tex')

def photo(repo, name, size=512):
    raw = subprocess.run(['git', '-C', repo, 'show', f'HEAD:game/texture-packs/made-web/{name}.webp'], check=True, capture_output=True).stdout
    im = Image.open(io.BytesIO(raw)).convert('RGB').resize((size, size), Image.LANCZOS)
    os.makedirs(TEX, exist_ok=True); im.save(os.path.join(TEX, name + '.webp'), 'WEBP', quality=88, method=6)
    print('photo', name, os.path.getsize(os.path.join(TEX, name + '.webp')), 'bytes')

def dilate(a, cov, n=12, fill=127.5):
    a = a.astype(np.float32); m = cov
    if a.ndim == 2: a = a[..., None]
    for _ in range(n):
        acc = np.zeros_like(a); cnt = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            sm = np.roll(m, (dy, dx), (0, 1)); acc += np.roll(a, (dy, dx), (0, 1)) * sm[..., None]; cnt += sm
        f = (~m) & (cnt > 0); a[f] = acc[f] / cnt[f][:, None]; m = m | f
    a[~m] = fill
    return np.clip(a + 0.5, 0, 255).astype(np.uint8).squeeze()

def webp(a, q, size):
    im = Image.fromarray(a, 'L' if a.ndim == 2 else 'RGB')
    if im.size[0] != size: im = im.resize((size, size), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()

def bake(name, extra):
    piece_src = open(os.path.join(HERE, 'pieces', name + '.mjs')).read()
    # 1. photos -> raw linear-ready bytes for the painter
    os.makedirs(os.path.join(CACHE, 'tex'), exist_ok=True)
    # (lands8) the kits' own photos too (game/src/kits/tex/: Coven's map textures of sand, desert, mesa, snow, rock)
    for d, f in sorted([(TEX, f) for f in os.listdir(TEX)] + [(TEX2, f) for f in os.listdir(TEX2)]):
        if not f.endswith('.webp') or f[:-5] not in piece_src: continue
        im = Image.open(os.path.join(d, f)).convert('RGB'); a = np.asarray(im)
        a.tofile(os.path.join(CACHE, 'tex', f[:-5] + '.rgb')); json.dump({'w': im.size[0], 'h': im.size[1]}, open(os.path.join(CACHE, 'tex', f[:-5] + '.json'), 'w'))
    # 2. the bake
    subprocess.run(['node', os.path.join(HERE, 'bake.mjs'), name] + extra, check=True)
    D = os.path.join(CACHE, name); meta = json.load(open(os.path.join(D, 'meta.json'))); W, H = meta['atlas']; sizes = meta['maps']
    pl = lambda n, c=1: np.fromfile(os.path.join(D, n + '.raw'), np.uint8).reshape((H, W, c) if c > 1 else (H, W))
    cov = pl('cov') > 127; chart = pl('chart') > 0
    nx = dilate(pl('nx'), cov); ny = dilate(pl('ny'), cov)
    col = dilate(pl('col', 3), chart, 24, 60); ao = dilate(pl('ao'), chart, 24, 255); moss = dilate(pl('moss'), chart, 24, 0)
    out, by = {}, {}
    for k, a, q in (('col', col, 78), ('nx', nx, 76), ('ny', ny, 76), ('ao', ao, 76), ('moss', moss, 66)):
        b = webp(a, q, sizes[k]); by[k] = len(b); out[k] = 'data:image/webp;base64,' + base64.b64encode(b).decode()
    # the close-up grain: a photo's fine light and dark only (its broad shading taken out), tiling, small
    if meta.get('detail'):
        dt = meta['detail']; a = np.asarray(Image.open(os.path.join(TEX if os.path.exists(os.path.join(TEX, dt['photo'] + '.webp')) else TEX2, dt['photo'] + '.webp')).convert('L'), np.float32)
        b = a.copy()
        for r in (12, 12, 12):  # wrap-round box blur, three times
            b = sum(np.roll(b, k, 0) for k in range(-r, r + 1)) / (2 * r + 1); b = sum(np.roll(b, k, 1) for k in range(-r, r + 1)) / (2 * r + 1)
        hp = a - b; hp = hp / (hp.std() * 4 + 1e-6)
        n = a.shape[0] // dt['size']; hp = hp.reshape(dt['size'], n, dt['size'], n).mean((1, 3))
        det = np.clip(128 + 127 * hp, 0, 255).astype(np.uint8)
        b2 = webp(det, 80, dt['size']); by['det'] = len(b2); out['det'] = 'data:image/webp;base64,' + base64.b64encode(b2).decode()
        Image.fromarray(det).save(os.path.join(D, 'map_detail.png'))
    # 3. meshes: one box for both so near and far line up exactly
    rd = lambda n, t: np.fromfile(os.path.join(D, n), t)
    P = {k: rd(k + '_pos.f32', np.float32).reshape(-1, 3) for k in ('near', 'far')}
    lo = np.minimum(P['near'].min(0), P['far'].min(0)); hi = np.maximum(P['near'].max(0), P['far'].max(0)); bbox = [float(x) for x in lo] + [float(x) for x in hi]
    for k in ('near', 'far'):
        p = np.round((P[k] - lo) / (hi - lo) * 65535).astype(np.uint16); uv = np.round(np.clip(rd(k + '_uv.f32', np.float32), 0, 1) * 65535).astype(np.uint16)
        nr = np.round(np.clip(rd(k + '_nrm.f32', np.float32), -1, 1) * 127).astype(np.int8); ix = rd(k + '_idx.u32', np.uint32)
        ix = ix.astype(np.uint16) if p.shape[0] < 65536 else ix
        m = {'verts': int(p.shape[0]), 'tris': int(ix.size // 3), 'index': 16 if ix.dtype == np.uint16 else 32}
        for f, a in (('pos', p), ('uv', uv), ('nrm', nr), ('idx', ix)):
            b = a.tobytes(); by[k + '.' + f] = len(b); m[f] = base64.b64encode(b).decode()
        out[k] = m
    out['meta'] = {'name': name, 'atlas': [W, H], 'maps': sizes, 'detail': meta.get('detail'), 'bbox': bbox, 'hiTris': meta['hiTris'], 'near': meta['near']['tris'], 'far': meta['far']['tris'],
                   'texelsPerMetre': round(meta['texelsPerMetre'], 1), 'bytes': by}
    js = (f"// Generated by `python3 src/kits/bake/bake.py {name}` from pieces/{name}.mjs. Do not edit by hand.\n"
          f"// Baked from a {meta['hiTris']:,}-triangle source model: near {meta['near']['tris']:,} and far {meta['far']['tris']:,} triangles sharing one\n"
          f"// texture layout; maps: col (colour), nx + ny (tangent-space normal map), ao (ambient occlusion), moss.\n"
          f"export default {json.dumps(out)};\n")
    dst = os.path.join(HERE, name + '.baked.js'); open(dst, 'w').write(js)
    # pictures of the maps, for checking
    z = (127.5 + 127.5 * np.sqrt(np.clip(1 - (nx / 127.5 - 1) ** 2 - (ny / 127.5 - 1) ** 2, 0, 1))).astype(np.uint8)
    Image.fromarray(np.dstack([nx, ny, z])).save(os.path.join(D, 'map_normal.png')); Image.fromarray(col).save(os.path.join(D, 'map_colour.png'))
    Image.fromarray(ao).save(os.path.join(D, 'map_ao.png')); Image.fromarray(moss).save(os.path.join(D, 'map_moss.png'))
    rep = {'bytes': by, 'jsBytes': len(js), 'hiTris': meta['hiTris'], 'near': meta['near'], 'far': meta['far'], 'timing': meta['timing'], 'texelsPerMetre': meta['texelsPerMetre']}
    json.dump(rep, open(os.path.join(D, 'report.json'), 'w'), indent=1)
    print('packed', dst, f'{len(js) / 1024:.0f} KB:', {k: round(v / 1024, 1) for k, v in by.items()})

if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--photo':
        for n in a[2:]: photo(a[1], n)
    elif a: bake(a[0], a[1:])
    else: print(__doc__ or open(__file__).read().split('\nimport')[0])
