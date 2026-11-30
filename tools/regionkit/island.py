#!/usr/bin/env python3
# An island cut (the Heartisle, region 11): the map's island in the Hearthsea is 15 km² of open grass, far more than one
# region's triangle budget, so the region is the keep's end of it, made an island of its own. Used by cut.py (method
# "island") and by the far land (farland.sh), so the region and the land past its frame agree.
#
# What it does to the map's heights and kinds (a copy; the map itself is never changed):
#   1. the island round the heart (`at`): land within `reach` metres stays as the map has it; over the last `fall`
#      metres it slopes down into the sea (a new coast, never a cliff), the reach wobbled so the coast is not a circle
#   2. a strait `strait` metres wide all round, where the rest of the island would have run on: open sea (a tidal race)
#   3. past the strait the rest of the island rises again out of the sea (`fall2`), so the far land shows it as a second
#      island across the water
#   4. thin spits (`bar`: within `barReach` of the heart, on its `barSide`) go under the water as a drowned bar, `barDepth`
#      metres down: the map's spit north of the keep becomes the drowned causeway's bed
# The map's own sea level is 0 m.
#
#   python3 tools/regionkit/island.py heartisle --map-out /tmp/heartisle-map.html   (a copy of the map with this cut in it)
import argparse, base64, io, json, os, re
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
DP = 40.0


def sst(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def wobble(theta, seed, k):
    # a smooth wobble round the circle: a few slow waves with fixed phases, about +-k
    rs = np.random.RandomState(seed); w = np.zeros_like(theta)
    for f, a in ((2, 0.45), (3, 0.35), (5, 0.2), (7, 0.12)):
        w += a * np.sin(f * theta + rs.uniform(0, 6.283))
    return 1 + k * w / 1.1


def reshape(spec, H, K):
    """Returns (H, K, info): copies of the map's heights (metres) and kinds with the island cut made."""
    I = spec['island']; H = H.copy(); K = K.copy()
    ax, ay = spec['at']; cy, cx = ay / 4.0, ax / 4.0
    reach, fall, strait, fall2 = float(spec.get('reach', 1100)), float(I.get('fall', 420)), float(I.get('strait', 700)), float(I.get('fall2', 380))
    W = int((reach + strait + fall2) / DP) + 8
    r0, c0 = int(cy) - W, int(cx) - W
    win = (slice(max(0, r0), r0 + 2 * W + 1), slice(max(0, c0), c0 + 2 * W + 1))
    h, k = H[win], K[win]
    rr, cc = np.mgrid[win[0].start:win[0].stop, win[1].start:win[1].stop]
    dy, dx = (rr + 0.5 - cy) * DP, (cc + 0.5 - cx) * DP
    d, th = np.hypot(dx, dy), np.arctan2(dx, -dy)             # metres from the heart; bearing (0 north, clockwise)
    lab, n = ndimage.label(k != 0)
    isl = lab == lab[int(cy) - win[0].start, int(cx) - win[1].start]
    R = reach * wobble(th, int(I.get('seed', 11)), float(I.get('wobble', 0.1)))
    floor = -float(I.get('floor', 12))
    # 1 and 3: the new coast and the far island's rise; 2: the strait between
    keep = sst(R, R - fall, d)                                   # 1 inside, 0 at the new coast
    rise = sst(R + strait, R + strait + fall2, d)                # 0 in the strait, 1 on the far island
    s = np.maximum(keep, rise)
    hn = np.where(isl, floor + (h - floor) * s, h)
    hn = np.where(isl & (d > R) & (d < R + strait), np.minimum(hn, floor - 6 * sst(R, R + strait * 0.5, d) * sst(R + strait, R + strait * 0.5, d)), hn)
    # 4: thin spits go under (opening the island by two cells leaves only its thin parts)
    bar = np.zeros_like(isl)
    if I.get('bar'):
        B = I['bar']; op = ndimage.binary_opening(isl, structure=np.ones((3, 3)), iterations=2)
        thin = isl & ~op & (d < float(B.get('reach', 1600)))
        side = {'n': -dy, 's': dy, 'e': dx, 'w': -dx}[B.get('side', 'n')]
        thin &= side > float(B.get('from', 600))
        lab2, n2 = ndimage.label(thin)
        for i in range(1, n2 + 1):
            m = lab2 == i
            if m.sum() < int(B.get('min', 8)): continue
            # only the spit that runs out along `bearing` (degrees, 0 north, clockwise), within `spread`
            if 'bearing' in B:
                b = np.degrees(np.arctan2(dx[m].mean(), -dy[m].mean())); off = (b - float(B['bearing']) + 180) % 360 - 180
                if abs(off) > float(B.get('spread', 15)): continue
            bar |= m
        hn = np.where(bar, -float(B.get('depth', 2.5)), hn)
    sea = isl & (hn < 0.0)
    kn = np.where(sea, 0, k)
    # the far island keeps its own kinds where it stands above the water again
    H[win] = hn; K[win] = kn
    # the cut island (land within reach) and the bar, for the region's border
    gl = (kn != 0) & isl & (d < R + 1)
    lab3, n3 = ndimage.label(gl)
    gl = lab3 == lab3[int(cy) - win[0].start, int(cx) - win[1].start]
    mask = np.zeros(H.shape, bool); mask[win] = gl
    barm = np.zeros(H.shape, bool); barm[win] = bar
    info = dict(island_km2_map=round(float(isl.sum()) * DP * DP / 1e6, 2), kept_km2=round(float(gl.sum()) * DP * DP / 1e6, 2),
                bar_cells=int(bar.sum()), reach=reach, strait=strait)
    return H, K, dict(land=mask, bar=barm, info=info)


def region_mask(spec, land, bar, r0, c0, n):
    """The region in a window: the cut island and its drowned bar, and the sea out to `sea` metres from them."""
    I = spec['island']; sea_m = float(I.get('sea', 260))
    L = land[r0:r0 + n, c0:c0 + n] | bar[r0:r0 + n, c0:c0 + n]
    dist = ndimage.distance_transform_edt(~L) * DP
    # round the bar's far end off less than its sides: the border follows it out with a narrower sea margin
    Bw = bar[r0:r0 + n, c0:c0 + n]
    db = ndimage.distance_transform_edt(~Bw) * DP if Bw.any() else np.full(L.shape, 1e9)
    return (dist <= sea_m) | (db <= float(I.get('barSea', sea_m * 0.7)))


def write_map(src, dst, H, K):
    """A copy of map/aethermoor-map.html with its height and kinds pictures replaced (for the far land)."""
    html = open(src, encoding='utf-8').read()
    def grab(key):
        m = re.search(key + r': "data:image/png;base64,([A-Za-z0-9+/=]+)"', html)
        return m, np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB'))
    mh, hp = grab('height'); mk, kp = grab('kinds')
    v = np.clip(np.round((H / 10.0 + 100.0) * 10.0), 0, 65535).astype(np.int32)
    hp = hp.copy(); hp[:, :, 0] = v >> 8; hp[:, :, 1] = v & 255
    kp = kp.copy(); kp[:, :, 0] = K
    def png(a):
        b = io.BytesIO(); Image.fromarray(a.astype(np.uint8), 'RGB').save(b, 'PNG'); return base64.b64encode(b.getvalue()).decode()
    # replace from the back so the first match's offsets stay right
    for m, a in sorted([(mh, hp), (mk, kp)], key=lambda t: -t[0].start(1)):
        html = html[:m.start(1)] + png(a) + html[m.end(1):]
    open(dst, 'w', encoding='utf-8').write(html)


if __name__ == '__main__':
    import cut
    ap = argparse.ArgumentParser(); ap.add_argument('region'); ap.add_argument('--map-out', required=True)
    a = ap.parse_args()
    spec = dict(json.load(open(os.path.join(HERE, 'regions.json')))[a.region])
    H, K = cut.load_map()
    H2, K2, extra = reshape(spec, H, K)
    write_map(cut.MAP, a.map_out, H2, K2)
    print('wrote', a.map_out, json.dumps(extra['info']))
