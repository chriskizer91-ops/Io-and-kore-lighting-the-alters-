#!/usr/bin/env python3
# The region cutter: finds a region's natural border on the Aethermoor map and cuts out the map's heights and ground
# kinds inside it (plus a margin), for the game's region module (game/src/regions/region.js) to make detailed.
#
#   python3 tools/regionkit/cut.py mirrormere            (writes game/src/regions/mirrormere.js and tools/regionkit/out/)
#   python3 tools/regionkit/cut.py mirrormere --reach 700 (try another size; the budget lever)
#
# The map (map/aethermoor-map.html) carries two small pictures: the height of each spot and its kind of ground.
# One data pixel = 4 atlas pixels = 40 m. Height = (R*256+G)/10 - 100 in atlas units of 10 m. Ground kind = R.
# Local game coordinates: metres from the middle of the cut, +x east, +z north (as in the home valley).
import argparse, base64, io, json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from skimage import measure

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MAP = os.path.join(ROOT, 'map', 'aethermoor-map.html')
KIND = dict(sea=0, river=1, lake=2, pine=3, leafy=4, grass=5, farm=6, fen=7, sand=8, desert=9, mesa=10, rock=11, snow=12)
DP = 40.0          # metres per data pixel
WL = 3.0           # the game's water level (game/src/world.js): a region's main water is lifted or lowered to sit here
PAD = 3            # extra data pixels round the frame, for the smooth (bicubic) upscale
N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def load_map(path=MAP):
    html = open(path, encoding='utf-8').read()
    def pic(key):
        m = re.search(key + r': "data:image/png;base64,([A-Za-z0-9+/=]+)"', html)
        return np.array(Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGB')).astype(np.int32)
    hp, kp = pic('height'), pic('kinds')
    H = ((hp[:, :, 0] * 256 + hp[:, :, 1]) / 10.0 - 100.0) * 10.0   # metres
    return H, kp[:, :, 0].copy()


def catchment(h, target):
    """Every cell whose steepest way downhill ends in `target`: the land that drains into it, bounded by ridge lines."""
    n0, n1 = h.shape
    rec = -np.ones(h.size, np.int64)
    for y in range(1, n0 - 1):
        for x in range(1, n1 - 1):
            best, bi = 0.0, -1
            for dy, dx in N8:
                s = (h[y, x] - h[y + dy, x + dx]) / (1.4142 if dy and dx else 1.0)
                if s > best: best, bi = s, (y + dy) * n1 + x + dx
            rec[y * n1 + x] = bi
    state = np.zeros(h.size, np.int8); state[target.ravel()] = 1
    for i in range(h.size):
        path, j = [], i
        while state[j] == 0 and rec[j] >= 0: path.append(j); j = rec[j]
        v = state[j] if state[j] else 2
        for p in path: state[p] = v
    return (state == 1).reshape(h.shape)


def smooth_mask(m, sigma=1.3, close_px=3):
    # close narrow notches (a stream's gully cutting into the rim) so the wall reads as one ridge, then round it off
    disk = np.hypot(*np.mgrid[-close_px:close_px + 1, -close_px:close_px + 1]) <= close_px
    m = ndimage.binary_closing(np.pad(m, close_px + 1), structure=disk)[close_px + 1:-close_px - 1, close_px + 1:-close_px - 1]
    f = ndimage.gaussian_filter(m.astype(float), sigma) > 0.5
    lab, n = ndimage.label(f)
    if n > 1: f = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
    return ndimage.binary_fill_holes(f)


def find_region(spec, H, K):
    """Returns the window (r0, c0), its heights and kinds, the region mask, the heart (lake) mask, and notes."""
    ax, ay = spec['at']; cy, cx = int(ay // 4), int(ax // 4)
    W = 90                                                    # a 7.2 km window round the spot
    r0, c0 = cy - W, cx - W
    # (a window running off the map's edge, as Harvest Downs' does at the north coast, is filled with deep sea)
    Hp = np.pad(H, W, constant_values=-200.0); Kp = np.pad(K, W, constant_values=KIND['sea'])
    h = Hp[r0 + W:cy + 2 * W + 1, c0 + W:cx + 2 * W + 1].copy(); k = Kp[r0 + W:cy + 2 * W + 1, c0 + W:cx + 2 * W + 1].copy()
    method, reach = spec['method'], float(spec.get('reach', 1000))
    notes = {}
    if method == 'crater-lake':
        # the lake nearest the spot, and the land that drains into it: its crater, rimmed by ridge crests
        lab, n = ndimage.label(k == KIND['lake'])
        d = ndimage.distance_transform_edt(lab == 0, return_indices=True)[1]
        heart = lab == lab[d[0][W, W], d[1][W, W]]
        basin = catchment(h, heart)
        dshore = ndimage.distance_transform_edt(~heart) * DP
        region = (basin & (dshore <= reach)) | heart
        # where the crest stands right on the water, carry the region over it so the wall is never the shore itself
        region |= (dshore <= float(spec.get('minWall', 120))) & (k != KIND['sea'])
        notes['basin_km2'] = round(basin.sum() * DP * DP / 1e6, 3)
    elif method == 'lake-basins':
        # several small lakes (each at its own level) and all the land that drains into any of them: a basin of basins,
        # bounded by the ridge lines round the group. Lakes count if their middle is within `lakeReach` of the spot.
        lab, n = ndimage.label(k == KIND['lake'])
        heart = np.zeros_like(k, bool); keep = []
        for i in range(1, n + 1):
            m = lab == i; r, c = np.argwhere(m).mean(0)
            if np.hypot(r - W, c - W) * DP <= float(spec.get('lakeReach', 1200)) and m.sum() >= int(spec.get('minLake', 20)): heart |= m; keep.append(i)
        basin = catchment(h, heart)
        dshore = ndimage.distance_transform_edt(~heart) * DP
        region = (basin & (dshore <= reach)) | heart
        region |= (dshore <= float(spec.get('minWall', 120))) & (k != KIND['sea'])
        notes['basin_km2'] = round(basin.sum() * DP * DP / 1e6, 3); notes['lakes'] = len(keep)
    elif method == 'kind-patch':
        # a stretch of one kind of ground (a fen, a forest, a desert), as far as it runs or `reach` allows
        kinds = [KIND[s] for s in spec['kinds']]
        dist = np.hypot(*np.mgrid[-W:W + 1, -W:W + 1]) * DP
        ok = np.isin(k, kinds)
        if 'rise' in spec:
            # flat ground only (a fen): no higher than `rise` metres over the patch's own low ground near the spot
            low = float(np.percentile(h[ok & (dist <= reach)], 10))
            ok &= h <= low + float(spec['rise']); notes['low_m'] = round(low, 1)
        lab, n = ndimage.label(ok)
        heart = lab == lab[W, W]
        region = heart & (dist <= reach)
    elif method == 'ridge-walk':
        # a forest with no water to bound it (Northwood): as far as you could walk from the spot before the ridges, the
        # walk costing more the higher the ground climbs above the forest floor and the steeper it is, so the border pulls
        # in to the ridge flanks and runs out along the low ground between them
        from skimage.graph import MCP_Geometric
        dist = np.hypot(*np.mgrid[-W:W + 1, -W:W + 1]) * DP
        low = float(np.percentile(h[dist <= reach], float(spec.get('floor', 50)))); notes['low_m'] = round(low, 1)
        gy, gx = np.gradient(h, DP); slope = np.hypot(gy, gx)
        cost = 1.0 + np.maximum(0.0, h - low) / float(spec.get('climb', 60)) + slope * float(spec.get('steep', 4))
        cost[k == KIND['sea']] = 1e3
        cum, _ = MCP_Geometric(cost).find_costs([(W, W)])
        region = (cum * DP <= reach) & np.isin(k, [KIND[s_] for s_ in spec.get('kinds', ['pine', 'leafy', 'grass'])])
        lab, n = ndimage.label(region); region = lab == lab[W, W]
        heart = np.zeros_like(region)
    elif method == 'coast-band':
        region, heart = coast_band(spec, h, k, W, reach, notes)
    elif method == 'island':
        # an island (island.py): the keep's end of the map's island, cut off by a strait, and the sea round it out to
        # `island.sea` metres; its water is that sea (at the map's sea level, 0 m)
        import island
        L = spec['_isl']; nwin = 2 * W + 1
        region = island.region_mask(spec, L['land'], L['bar'], r0, c0, nwin)
        notes.update(L['info'])
    else:
        sys.exit('unknown method ' + method)
    region = smooth_mask(region)
    if method == 'island':
        return r0, c0, h, k, region, (k == KIND['sea']) & region, notes
    # the region's main water: the crater's lake, or else the biggest lake inside the region (if it has one); on a
    # coast, the sea inside the border
    if method == 'crater-lake': water = heart
    elif method == 'coast-band': water = heart & region
    else:
        lab, n = ndimage.label((k == KIND['lake']) & region)
        water = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1) if n else np.zeros_like(region)
    return r0, c0, h, k, region, water, notes


def coast_band(spec, h, k, W, reach, notes):
    """A slim band of land along a coast (the Stormwall): the mainland within `inland` metres of the sea, `reach` metres
    either way along the coast from the spot, and the sea within `offshore` metres of that shore (so the beach and the
    shallows are inside and the border on that side runs out on the water). The land side's border falls across the
    headlands and the coves alike; the wall there is the edges' cliff (land side only, `side` in the place file)."""
    sea = k == KIND['sea']
    lab, n = ndimage.label(sea); edge_l = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    ocean = np.isin(lab, list(edge_l))                                   # the open sea (not a pond inland)
    land = ~ocean; lab2, n2 = ndimage.label(land)
    main = lab2 == (np.argmax(np.bincount(lab2.ravel())[1:]) + 1)        # the mainland (offshore islands left out)
    dsea = ndimage.distance_transform_edt(~ocean) * DP                   # metres to the sea, on land
    dland = ndimage.distance_transform_edt(~main) * DP                   # metres from the mainland, at sea
    # along the coast: the coast's own direction near the spot (its shore points, their main axis), so a coast that
    # runs a little off north-south is followed
    shore = main & ndimage.binary_dilation(ocean)
    pts = np.argwhere(shore).astype(float); near = pts[np.hypot(pts[:, 0] - W, pts[:, 1] - W) * DP <= reach * 1.2]
    c = near - near.mean(0); ev = np.linalg.eigh(c.T @ c)[1][:, -1]          # (row, col) unit vector along the coast
    rr, cc = np.mgrid[0:k.shape[0], 0:k.shape[1]]
    along = np.abs((rr - W) * ev[0] + (cc - W) * ev[1]) * DP
    inl = float(spec.get('inland', 900)); off = float(spec.get('offshore', 220))
    band = main & (dsea <= inl) & (along <= reach)
    water = ocean & (dland <= off) & (along <= reach)
    region = band | water
    lab3, n3 = ndimage.label(region); region = lab3 == np.argmax(np.bincount(lab3.ravel())[1:]) + 1
    notes['coast_km'] = round(2 * reach / 1000, 2); notes['inland_m'] = inl; notes['offshore_m'] = off
    notes['coast_axis_deg'] = round(float(np.degrees(np.arctan2(ev[1], -ev[0]))), 1)   # 0 = north-south
    return region, ocean


def border_points(region, tol_px=0.35):
    """The region's outline as points (row, col in window data pixels, pixel centres), simplified to about 14 m."""
    f = ndimage.gaussian_filter(region.astype(float), 0.8)
    cs = measure.find_contours(np.pad(f, 1), 0.5)
    c = max(cs, key=len) - 1.0
    c = measure.approximate_polygon(c, tolerance=tol_px)
    if np.allclose(c[0], c[-1]): c = c[:-1]
    # anticlockwise seen from above with +z north (so the inside is on the left walking along it)
    x, z = c[:, 1], -c[:, 0]
    if 0.5 * np.sum(x * np.roll(z, -1) - np.roll(x, -1) * z) < 0: c = c[::-1]
    return c


def bilin(a, r, c):
    r0 = np.clip(np.floor(r).astype(int), 0, a.shape[0] - 2); c0 = np.clip(np.floor(c).astype(int), 0, a.shape[1] - 2)
    fr, fc = r - r0, c - c0
    return a[r0, c0] * (1 - fr) * (1 - fc) + a[r0, c0 + 1] * (1 - fr) * fc + a[r0 + 1, c0] * fr * (1 - fc) + a[r0 + 1, c0 + 1] * fr * fc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('region'); ap.add_argument('--reach', type=float); ap.add_argument('--map', default=MAP)
    a = ap.parse_args()
    specs = json.load(open(os.path.join(HERE, 'regions.json')))
    spec = dict(specs[a.region]); spec['id'] = a.region
    if a.reach: spec['reach'] = a.reach
    H, K = load_map(a.map)
    if spec.get('island'):
        # the island cut changes the map's heights and kinds round the region first (a copy; island.py)
        import island
        H, K, spec['_isl'] = island.reshape(spec, H, K)
    r0, c0, h, k, region, heart, notes = find_region(spec, H, K)
    poly = border_points(region)                               # window data px (row, col)

    # the main water's level on the map; the cut is lifted so it sits at the game's water level (with no water, the
    # lowest ground inside sits just above it)
    wl_map = float(np.median(h[heart])) if heart.any() else float(np.percentile(h[region], 3)) - 1.0
    if spec['method'] == 'coast-band': wl_map = 0.0                      # a coast's main water is the sea, at the map's sea level
    # (lands8) a dry place (`"dry": true`: no still water at all) is lifted so that all its ground, and the margin's,
    # stands well above the game's water level (8 m and more): the witches never swim in thin air
    if spec.get('dry'):
        near = ndimage.binary_dilation(region, iterations=int(float(spec.get('margin', 200)) / DP) + PAD + 2)
        wl_map = float(h[near].min()) - 8.0
    if spec.get('island'): wl_map = 0.0                       # an island's water is the sea, at the map's sea level
    # still water at more than one level (`levels`: small lakes, each at its own height; a fen's channels and pools,
    # whose surface follows the flat land gently downstream): a level field, the level of the nearest water body
    lev = None
    if spec.get('levels') or spec.get('fen'):
        wet = (k == KIND['lake']) | ((k == KIND['river']) if spec.get('fen') else False)
        lev = np.zeros_like(h)
        if spec.get('fen'):
            # the fen's water surface: the land under the water, smoothed broadly, so it slopes only gently
            hw = np.where(wet, h, 0.0); ww = wet.astype(float)
            sm_ = ndimage.gaussian_filter(hw, 6) / np.maximum(ndimage.gaussian_filter(ww, 6), 1e-6)
            lev[wet] = sm_[wet]
        else:
            lab, n = ndimage.label(wet)
            for i in range(1, n + 1):
                m = lab == i; lev[m] = float(np.median(h[m]))
        idx = ndimage.distance_transform_edt(~wet, return_indices=True)[1]
        lev = lev[idx[0], idx[1]]                               # every cell: the level of the nearest water
        inside_wet = wet & region
        if inside_wet.any(): wl_map = float(np.percentile(lev[inside_wet], 2 if spec.get('fen') else 50)) if spec.get('fen') else wl_map
        notes['levels_m'] = sorted({round(float(v), 1) for v in np.unique(np.round(lev[inside_wet]))})[:12] if inside_wet.any() else []
    if spec.get('ring'):
        # a river round the vale (Harvest Downs): its water follows the land just inside the border (the band's lowest
        # ground near each spot, smoothed, so it runs gently downhill round the ring); deeper inside, the level sits far
        # under the ground, so the vale itself stays dry
        band = float(spec['ring']); s_ = max(3, int(round(200 / DP))) | 1
        dw = ndimage.distance_transform_edt(region) * DP
        ring = region & (dw <= band)
        lo_ = ndimage.minimum_filter(np.where(ring, h, 1e4), size=s_)
        idx = ndimage.distance_transform_edt(~ring, return_indices=True)[1]
        rl = ndimage.gaussian_filter(lo_[idx[0], idx[1]], 2.0) - 1.5
        lev = np.where(dw > band + 80, h - 80.0, np.where(dw > band, rl + (h - 80.0 - rl) * (dw - band) / 80.0, rl))
        notes['ring_m'] = band; notes['ring_levels_m'] = [round(float(np.percentile(rl[ring], q)), 1) for q in (5, 50, 95)]
    yoff = WL - wl_map

    # the frame: the border's box plus the margin, made square (the game's ground pictures are square)
    margin = float(spec.get('margin', 200)) / DP
    rmin, rmax = poly[:, 0].min() - margin, poly[:, 0].max() + margin
    cmin, cmax = poly[:, 1].min() - margin, poly[:, 1].max() + margin
    side = int(np.ceil(max(rmax - rmin, cmax - cmin))) + 1
    if side % 2: side += 1
    fr0 = int(round((rmin + rmax) / 2 - side / 2)); fc0 = int(round((cmin + cmax) / 2 - side / 2))
    # frame centre (atlas pixels) = the local origin
    axC = (c0 + fc0) * 4 + side * 2.0; ayC = (r0 + fr0) * 4 + side * 2.0
    SIZE = side * DP
    # coarse grid: the data pixels covering the frame, plus PAD on every side
    gr0, gc0, gn = r0 + fr0 - PAD, c0 + fc0 - PAD, side + 2 * PAD
    Hc = H[gr0:gr0 + gn, gc0:gc0 + gn] + yoff
    Kc = K[gr0:gr0 + gn, gc0:gc0 + gn]
    if spec.get('remap'):
        # the map's ground kinds read as this place's own (the Stormwall: the map paints its coast range as mesa and
        # desert; here it is granite and sea heath). `sea` -> `lake` makes the sea the region's still water: the region
        # builder then gives it a shore, beaches and a bed deepening from the shore (its floor is lifted to within a metre
        # of the water so it stays one level of water).
        Kc = Kc.copy(); Hc = Hc.copy()
        for a, b in spec['remap'].items():
            m = Kc == KIND[a]; Kc[m] = KIND[b]
            if a == 'sea' and b == 'lake': Hc[m] = np.maximum(Hc[m], WL - 1.0)
    Lc = None
    if lev is not None:
        # the level field over the coarse grid (the window holds it; outside the window, the nearest edge value)
        rr = np.clip(np.arange(gr0, gr0 + gn) - r0, 0, lev.shape[0] - 1); cc = np.clip(np.arange(gc0, gc0 + gn) - c0, 0, lev.shape[1] - 1)
        Lc = lev[np.ix_(rr, cc)] + yoff
    x0 = ((gc0) * 4 + 2 - axC) * 10.0                         # local x of coarse column 0
    z0 = -((gr0) * 4 + 2 - ayC) * 10.0                        # local z of coarse row 0 (the north-most)

    def to_local(rc):                                         # window data px (row, col) -> local metres
        ax_ = (c0 + rc[:, 1]) * 4 + 2; ay_ = (r0 + rc[:, 0]) * 4 + 2
        return np.stack([(ax_ - axC) * 10.0, -(ay_ - ayC) * 10.0], 1), np.stack([ax_, ay_], 1)
    loc, atl = to_local(poly)

    # numbers that let the cut be checked against the map
    inside = region
    lake_px = int((heart & inside).sum())
    # the ridge: the map's heights along the border (sampled every ~10 m)
    seg = np.concatenate([poly, poly[:1]])
    samp = np.concatenate([np.linspace(seg[i], seg[i + 1], max(2, int(np.hypot(*(seg[i + 1] - seg[i])) * 4)), endpoint=False) for i in range(len(poly))])
    ridge = bilin(h, samp[:, 0], samp[:, 1]) - wl_map
    stats = dict(
        area_km2=round(inside.sum() * DP * DP / 1e6, 3), lake_km2_map=round(lake_px * DP * DP / 1e6, 3),
        ridge_above_lake_m=dict(median=round(float(np.median(ridge)), 1), highest=round(float(ridge.max()), 1), lowest=round(float(ridge.min()), 1)),
        lake_level_map_m=round(wl_map, 1), border_points=len(loc), frame_m=SIZE, **notes,
        land_mix={n: round(float(((k == v) & inside).sum()) / inside.sum(), 3) for n, v in KIND.items() if ((k == v) & inside).any()},
    )

    # where to start: a gentle spot on the shore, the far ridge across the water
    spawn = None
    if heart.any() and spec.get('spawn') == 'shore':
        land = inside & ~heart & (k != KIND['river'])
        near = ndimage.binary_dilation(heart, iterations=1) & land
        gy, gx = np.gradient(h, DP); slope = np.hypot(gy, gx)
        cr, cc = np.argwhere(heart).mean(0)
        best = None
        for (r, c) in np.argwhere(near):
            # gentle, and on the south shore if it can be (the high north ridge across the lake)
            score = slope[r, c] * 3 + (0 if r > cr else 1.5) + abs(c - cc) / 30
            if best is None or score < best[0]: best = (score, r, c)
        _, r, c = best
        p, _ = to_local(np.array([[r, c]], float)); q, _ = to_local(np.array([[cr, cc]], float))
        spawn = dict(x=round(float(p[0, 0]), 1), z=round(float(p[0, 1]), 1), lookX=round(float(q[0, 0]), 1), lookZ=round(float(q[0, 1]), 1))

    # (lands8) a start spot given on the map (`spawnAt`, atlas pixels; `lookAt` optional): for places with no water
    # to start beside (the snowfield, the mesas, the desert); the place file picks the flattest ground near it
    if spawn is None and spec.get('spawnAt'):
        sa, la = spec['spawnAt'], spec.get('lookAt')
        sx, sz = (sa[0] - axC) * 10.0, -(sa[1] - ayC) * 10.0
        lx, lz = ((la[0] - axC) * 10.0, -(la[1] - ayC) * 10.0) if la else (0.0, 0.0)
        spawn = dict(x=round(sx, 1), z=round(sz, 1), lookX=round(lx, 1), lookZ=round(lz, 1))
    if isinstance(spec.get('spawn'), dict):
        # a spot given by hand (atlas pixels): where the witches start, and what they look at
        S_ = spec['spawn']; p, _ = to_local(np.array([[S_['at'][1] / 4 - r0 - 0.5, S_['at'][0] / 4 - c0 - 0.5]]))
        q, _ = to_local(np.array([[S_['look'][1] / 4 - r0 - 0.5, S_['look'][0] / 4 - c0 - 0.5]]))
        spawn = dict(x=round(float(p[0, 0]), 1), z=round(float(p[0, 1]), 1), lookX=round(float(q[0, 0]), 1), lookZ=round(float(q[0, 1]), 1))

    data = dict(
        id=spec['id'], n=spec['n'], name=spec['name'], wall=spec['wall'], method=spec['method'], reach=spec.get('reach'),
        atlas=dict(centre=[round(axC, 1), round(ayC, 1)], metresPerPixel=10),
        size=SIZE, waterLevelMap=round(wl_map, 2), yOffset=round(yoff, 2),
        coarse=dict(n=int(gn), step=DP, x0=x0, z0=z0,
                    h=[int(round(v * 10)) for v in Hc.ravel()],        # decimetres, already lifted to the game's level
                    k=''.join('0123456789abc'[int(v)] if 0 <= v <= 12 else '0' for v in Kc.ravel()),
                    **({'w': [int(round(v * 10)) for v in Lc.ravel()]} if Lc is not None else {})),   # water level per cell (dm)
        fen=bool(spec.get('fen')), edge=spec.get('edge'), island=bool(spec.get('island')),
        border=[[round(float(x), 1), round(float(z), 1)] for x, z in loc],
        borderAtlas=[[round(float(x), 1), round(float(y), 1)] for x, y in atl],
        spawn=spawn, map=stats,
        # places kept for later (ruins, the great altar): levelled and cleared by the region module
        sites=[dict(name=t.get('name', ''), r=float(t.get('r', 30)), x=round((t['at'][0] - axC) * 10.0, 1), z=round(-(t['at'][1] - ayC) * 10.0, 1)) for t in spec.get('sites', [])],
    )
    out_js = os.path.join(ROOT, 'game', 'src', 'regions', spec['id'] + '.js')
    os.makedirs(os.path.dirname(out_js), exist_ok=True)
    with open(out_js, 'w') as f:
        f.write('// ' + spec['name'] + ': cut from map/aethermoor-map.html by tools/regionkit/cut.py. Do not edit by hand; cut again.\n')
        f.write('// coarse.h: heights in decimetres on a 40 m grid (row 0 is the north edge), lifted so the main water sits at\n')
        f.write('// the game\'s water level; coarse.k: the map\'s ground kind per cell (0 sea 1 river 2 lake 3 pine 4 leafy 5 grass\n')
        f.write('// 6 farm 7 fen 8 sand 9 desert a mesa b rock c snow); border: the wall, in local metres (+x east, +z north).\n')
        f.write('export default ' + json.dumps(data, separators=(',', ':')) + ';\n')
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
    json.dump(dict(id=spec['id'], n=spec['n'], name=spec['name'], at=spec['at'], borderAtlas=data['borderAtlas'], map=stats),
              open(os.path.join(HERE, 'out', spec['id'] + '.border.json'), 'w'), indent=1)
    preview(h, k, region, heart, poly, os.path.join(HERE, 'out', spec['id'] + '-cut.png'), (fr0, fc0, side))
    print(json.dumps(stats, indent=1))
    print('wrote', out_js, os.path.getsize(out_js) // 1024, 'KB')


def preview(h, k, region, heart, poly, path, frame):
    COL = {0: (20, 40, 90), 1: (40, 100, 160), 2: (30, 80, 150), 3: (25, 70, 45), 4: (50, 110, 40), 5: (100, 140, 60), 6: (170, 150, 60),
           7: (70, 90, 50), 8: (210, 200, 150), 9: (200, 160, 100), 10: (170, 90, 55), 11: (120, 120, 128), 12: (235, 240, 255)}
    img = np.zeros(h.shape + (3,))
    for kk, c in COL.items(): img[k == kk] = c
    gy, gx = np.gradient(h, DP)
    img *= np.clip(0.75 + (-gx + gy) * 0.9, 0.35, 1.4)[..., None]
    img[~region] *= 0.55
    S = 6
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).resize((h.shape[1] * S, h.shape[0] * S), Image.NEAREST)
    from PIL import ImageDraw
    d = ImageDraw.Draw(im)
    pts = [((c + 0.5) * S, (r + 0.5) * S) for r, c in poly]
    d.line(pts + pts[:1], fill=(255, 217, 138), width=3)
    fr0, fc0, side = frame
    d.rectangle([fc0 * S, fr0 * S, (fc0 + side) * S, (fr0 + side) * S], outline=(200, 180, 255), width=2)
    im.save(path)


if __name__ == '__main__':
    main()
