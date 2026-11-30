# Bakes one of Mirrormere's places and packs it for the game (a copy of the props session's bake, src/props/bake/).
# From game/:
#     python3 src/chapter/mirrormere/places/bake/bake.py <piece> [--quick] [--nohi]     (a minute or two)
# 1. decodes the photos the piece uses (Chris's texture packs, as copied into src/edges/bake/tex/ by the edges
#    session; read only) for the painter
# 2. runs bake.mjs (source model -> near and far models for every moving group + maps, into src/chapter/mirrormere/places/.cache/<piece>/)
# 3. packs: maps as WebP (the normal map as two grey planes, x and y; occlusion, metal and glow as grey planes),
#    meshes quantised to 16 bits, all into src/chapter/mirrormere/places/baked/<piece>.baked.js; pictures of the maps into .cache/<piece>/
import sys, os, json, base64, io, subprocess
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PHOTOS = [os.path.join(ROOT, '..', '..', '..', 'edges', 'bake', 'tex'), os.path.join(ROOT, '..', 'bake', 'tex')]
CACHE = os.path.join(ROOT, '.cache'); BAKED = os.path.join(ROOT, 'baked')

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
    src = open(os.path.join(ROOT, 'pieces', name + '.mjs')).read()
    import re
    for imp in re.findall(r"from '\./([\w-]+\.mjs)'", src): src += open(os.path.join(ROOT, 'pieces', imp)).read() # (photos named in a shared file)
    os.makedirs(os.path.join(CACHE, 'tex'), exist_ok=True)
    for d in PHOTOS:
        if not os.path.isdir(d): continue
        for f in sorted(os.listdir(d)):
            if not f.endswith('.webp') or f"'{f[:-5]}'" not in src: continue
            im = Image.open(os.path.join(d, f)).convert('RGB'); a = np.asarray(im)
            a.tofile(os.path.join(CACHE, 'tex', f[:-5] + '.rgb')); json.dump({'w': im.size[0], 'h': im.size[1]}, open(os.path.join(CACHE, 'tex', f[:-5] + '.json'), 'w'))
    subprocess.run(['node', os.path.join(HERE, 'bake.mjs'), name] + extra, check=True)
    D = os.path.join(CACHE, name); meta = json.load(open(os.path.join(D, 'meta.json'))); W, H = meta['atlas']; sizes = meta['maps']
    pl = lambda n, c=1: np.fromfile(os.path.join(D, n + '.raw'), np.uint8).reshape((H, W, c) if c > 1 else (H, W))
    cov = pl('cov') > 127; chart = pl('chart') > 0
    nx = dilate(pl('nx'), cov); ny = dilate(pl('ny'), cov)
    col = dilate(pl('col', 3), chart, 24, 40); ao = dilate(pl('ao'), chart, 24, 255); metal = dilate(pl('metal'), chart, 24, 0); glow = dilate(pl('glow'), chart, 24, 0)
    out, by = {}, {}
    for k, a, q in (('col', col, 82), ('nx', nx, 80), ('ny', ny, 80), ('ao', ao, 76), ('metal', metal, 70), ('glow', glow, 70)):
        b = webp(a, q, sizes[k]); by[k] = len(b); out[k] = 'data:image/webp;base64,' + base64.b64encode(b).decode()
    # the close-up grain: a photo's fine light and dark only (its broad shading taken out), tiling, small
    if meta.get('detail'):
        dt = meta['detail']; src_d = [os.path.join(d, dt['photo'] + '.webp') for d in PHOTOS if os.path.exists(os.path.join(d, dt['photo'] + '.webp'))][0]
        a = np.asarray(Image.open(src_d).convert('L'), np.float32); b = a.copy()
        for r in (12, 12, 12):
            b = sum(np.roll(b, k, 0) for k in range(-r, r + 1)) / (2 * r + 1); b = sum(np.roll(b, k, 1) for k in range(-r, r + 1)) / (2 * r + 1)
        hp = a - b; hp = hp / (hp.std() * 4 + 1e-6)
        n = a.shape[0] // dt['size']; hp = hp.reshape(dt['size'], n, dt['size'], n).mean((1, 3))
        det = np.clip(128 + 127 * hp, 0, 255).astype(np.uint8)
        b2 = webp(det, 80, dt['size']); by['det'] = len(b2); out['det'] = 'data:image/webp;base64,' + base64.b64encode(b2).decode()
    rd = lambda n, t: np.fromfile(os.path.join(D, n), t)
    groups = {}
    for g in meta['order']:
        G = meta['groups'][g]; P = {k: rd(f'{g}.{k}_pos.f32', np.float32).reshape(-1, 3) for k in ('near', 'far')}
        allp = np.concatenate([p for p in P.values() if len(p)]) if any(len(p) for p in P.values()) else np.zeros((1, 3), np.float32)
        lo = allp.min(0); hi = allp.max(0); hi = np.maximum(hi, lo + 1e-5); bbox = [float(x) for x in lo] + [float(x) for x in hi]
        gg = {'pivot': G['pivot'], 'bbox': bbox, 'parts': G['parts']}
        for k2, v in G.items():
            if k2 not in ('pivot', 'parts', 'near', 'far'): gg[k2] = v
        for k in ('near', 'far'):
            if not len(P[k]): gg[k] = None; continue
            p = np.round((P[k] - lo) / (hi - lo) * 65535).astype(np.uint16); uv = np.round(np.clip(rd(f'{g}.{k}_uv.f32', np.float32), 0, 1) * 65535).astype(np.uint16)
            nr = np.round(np.clip(rd(f'{g}.{k}_nrm.f32', np.float32), -1, 1) * 127).astype(np.int8); ix = rd(f'{g}.{k}_idx.u32', np.uint32)
            ix = ix.astype(np.uint16) if p.shape[0] < 65536 else ix
            m = {'verts': int(p.shape[0]), 'tris': int(ix.size // 3), 'index': 16 if ix.dtype == np.uint16 else 32}
            for f, a in (('pos', p), ('uv', uv), ('nrm', nr), ('idx', ix)):
                b = a.tobytes(); by[f'{g}.{k}.{f}'] = len(b); m[f] = base64.b64encode(b).decode()
            gg[k] = m
        groups[g] = gg
    out['groups'] = groups
    out['meta'] = {'name': name, 'title': meta['title'], 'atlas': [W, H], 'maps': sizes, 'detail': meta.get('detail'), 'order': meta['order'], 'hiTris': meta['hiTris'], 'near': meta['near']['tris'], 'far': meta['far']['tris'],
                   'texelsPerMetre': round(meta['texelsPerMetre'], 1), 'spacingMM': round(meta['spacing'] * 1000, 2), 'bytes': sum(by.values())}
    js = (f"// Generated by `python3 src/chapter/mirrormere/places/bake/bake.py {name}` from pieces/{name}.mjs. Do not edit by hand.\n"
          f"// Baked from a {meta['hiTris']:,}-triangle source model: near {meta['near']['tris']:,} and far {meta['far']['tris']:,} triangles\n"
          f"// in {len(groups)} moving group(s), sharing one texture layout; maps: col, nx + ny (normal map), ao, metal, glow.\n"
          f"export default {json.dumps(out)};\n")
    os.makedirs(BAKED, exist_ok=True); dst = os.path.join(BAKED, name + '.baked.js'); open(dst, 'w').write(js)
    z = (127.5 + 127.5 * np.sqrt(np.clip(1 - (nx / 127.5 - 1) ** 2 - (ny / 127.5 - 1) ** 2, 0, 1))).astype(np.uint8)
    Image.fromarray(np.dstack([nx, ny, z])).save(os.path.join(D, 'map_normal.png')); Image.fromarray(col).save(os.path.join(D, 'map_colour.png'))
    Image.fromarray(np.dstack([ao, metal, glow])).save(os.path.join(D, 'map_mask.png'))
    rep = {'bytes': by, 'jsBytes': len(js), 'hiTris': meta['hiTris'], 'near': meta['near'], 'far': meta['far'], 'groups': {g: {k: meta['groups'][g][k] for k in ('near', 'far')} for g in meta['order']}, 'timing': meta['timing'], 'texelsPerMetre': meta['texelsPerMetre']}
    json.dump(rep, open(os.path.join(D, 'report.json'), 'w'), indent=1)
    print('packed', os.path.relpath(dst), f'{len(js) / 1024:.0f} KB')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a: bake(a[0], a[1:])
    else: print(open(__file__).read().split('\nimport')[0])
