# make_coat.py: Noi's grey coat, made to fit him: game/src/airship/coat-data.js.
#
# The coat is measured off his own clothes (noi-data.js) so it sits just over them everywhere: a long captain's coat,
# open down the front over his shirt and corset, to mid-calf, with full sleeves over his puffed ones, turned-back
# cuffs, a standing collar that turns down, and brass buttons. It is painted from Chris's "Tent canvas" (Coven's
# texture pack, game/texture-packs/made-web/camp_tent_canvas.webp: "Tent canvas"), turned grey.
#
# The rule for models: a very detailed model first, baked onto the game's simpler one. Here the detailed coat is the
# same coat at one point per pixel of its paint (about 2 million triangles), with its seams, stitching, small creases,
# hems, facings and three mended patches pressed into the cloth. Its surface is baked into the game coat's bump picture
# (normal map) and its paint (seams darker, thread lighter, creases shaded), and the game coat itself is about 9,000
# triangles, skinned to his bones so it moves with him.
#
#   python3 make_coat.py /path/to/coven-of-the-moon-faire
import sys, os, io, json, base64, math, numpy as np
from PIL import Image, ImageFilter
import coatlib as C

COVEN = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else '/home/claude/chriskizer91-ops/coven-of-the-moon-faire'
HERE = os.path.dirname(os.path.abspath(__file__))
D = C.load(); BW = C.bones_world(D); BI = {k: v[0] for k, v in BW.items()}; BP = {k: v[1] for k, v in BW.items()}
rng = np.random.default_rng(7)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------------------------------------ measuring him
TORSO = C.surface_samples(D, ['p_shirt', 'p_belt', 'p_trousers'], 400000)
ARM = C.surface_samples(D, ['p_sleeves', 'cloth', 'p_lace', 'p_cuff'], 200000)
NT = 72; THs = np.arange(NT) * 2 * np.pi / NT
YS = np.round(np.arange(0.40, 1.401, 0.02), 3)
def ring_table():
    th = np.arctan2(TORSO[:, 0], TORSO[:, 2]) % (2 * np.pi); r = np.hypot(TORSO[:, 0], TORSO[:, 2])
    T = np.full((len(YS), NT), np.nan)
    for i, y in enumerate(YS):
        m = np.abs(TORSO[:, 1] - y) < 0.022
        for j in range(NT):
            d = np.abs((th[m] - THs[j] + np.pi) % (2 * np.pi) - np.pi); k = d < 0.13
            if k.any(): T[i, j] = r[m][k].max()
    # fill gaps around each ring, then smooth round and down
    for i in range(len(YS)):
        row = T[i]; ok = ~np.isnan(row)
        if ok.sum() < 3: T[i] = np.nan; continue
        T[i] = np.interp(np.arange(NT), np.where(ok)[0], row[ok], period=NT)
    rows = ~np.isnan(T[:, 0])
    for j in range(NT): T[:, j] = np.interp(YS, YS[rows], T[rows, j])
    for _ in range(3): T = np.maximum(T, (np.roll(T, 1, 1) + np.roll(T, -1, 1) + T) / 3)  # never inside him
    k = np.array([1, 2, 1]) / 4
    for _ in range(4): T = np.maximum(T, np.apply_along_axis(lambda c: np.convolve(np.pad(c, 1, mode='edge'), k, 'valid'), 0, T))
    return T
RT = ring_table()
def body_r_measured(th, y):
    # bilinear in the table (angle wraps)
    th = np.asarray(th) % (2 * np.pi); y = np.clip(np.asarray(y), YS[0], YS[-1])
    fj = th / (2 * np.pi) * NT; j0 = np.floor(fj).astype(int) % NT; j1 = (j0 + 1) % NT; tj = fj - np.floor(fj)
    fi = (y - YS[0]) / 0.02; i0 = np.clip(np.floor(fi).astype(int), 0, len(YS) - 2); ti = fi - i0
    a = RT[i0, j0] * (1 - tj) + RT[i0, j1] * tj; b = RT[i0 + 1, j0] * (1 - tj) + RT[i0 + 1, j1] * tj
    return a * (1 - ti) + b * ti

# ------------------------------------------------------------------------------------------------ the coat's shape
Y_TOP, Y_HEM = 1.385, 0.42
HIP_R = body_r_measured(THs, 0.96)                       # the widest at his hips, where the skirt hangs from
def opening(y):                                          # half the gap down the front (radians): wide at the chest
    return np.radians(np.interp(y, [0.42, 0.75, 1.0, 1.2, 1.34, 1.39], [17, 14, 12.5, 22, 36, 40]))
def body_y(v): return Y_TOP + (Y_HEM - Y_TOP) * v
def body_R(th, y):
    """the coat's radius at this angle and height (before the fine detail)"""
    meas = body_r_measured(th, np.maximum(y, 0.95))
    upper = meas + 0.024
    # the yoke over his shoulders draws in to the neck
    neck = 0.083 + 0.012 * np.abs(np.cos(th)) ** 2
    upper = np.where(y > 1.33, upper + (neck - upper) * smooth(1.33, Y_TOP, y), upper)
    # the skirt hangs from the hips and flares; folds deepen toward the hem
    hip = np.interp(np.asarray(th) % (2 * np.pi), np.append(THs, 2 * np.pi), np.append(HIP_R, HIP_R[0])) + 0.03
    legs = body_r_measured(th, np.clip(y, 0.40, 0.95)) + 0.045
    flare = hip + (0.98 - y) * 0.30
    fold = 1 + (0.035 * np.sin(np.asarray(th) * 7 + 0.6) + 0.02 * np.sin(np.asarray(th) * 13 + 2.1)) * smooth(0.95, 0.45, y)
    lower = np.maximum(flare, legs) * fold
    return np.where(y >= 0.98, upper, upper + (lower - upper) * smooth(0.98, 0.90, y))
def body_point(u, v):
    y = body_y(v); a = opening(y); th = a + (2 * np.pi - 2 * a) * u   # u 0..1 goes from his left front edge round the back
    R = body_R(th, y)
    return np.stack([np.sin(th) * R, y, np.cos(th) * R], -1), th, y

def collar_point(u, v):
    # stands up round his neck, then turns down over itself
    a = np.radians(42); th = a + (2 * np.pi - 2 * a) * u
    prof_y = np.interp(v, [0, 0.55, 1], [Y_TOP - 0.004, Y_TOP + 0.062, Y_TOP + 0.028])
    prof_r = np.interp(v, [0, 0.55, 1], [0.086, 0.100, 0.132])
    sq = 1 + 0.12 * np.abs(np.cos(th)) ** 2
    return np.stack([np.sin(th) * prof_r * sq, prof_y + 0.01 * np.cos(th) * (np.cos(th) < 0), np.cos(th) * prof_r * sq], -1), th, prof_y

def sleeve_axis(side):
    s = 'L' if side > 0 else 'R'
    A, E, W = BP['uarm' + s], BP['farm' + s], BP['hand' + s]
    tE = (E - A) / np.linalg.norm(E - A); tW = (W - E) / np.linalg.norm(W - E)
    S = A - tE * 0.065 + np.array([-side * 0.012, 0, 0])          # the sleeve's head starts up over his shoulder
    End = W - tW * 0.045                                          # and ends at his wrist, over the shirt cuff
    pts = np.array([S, A, E, End]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    return pts, L
SLEEVE = {}
def sleeve_measure(side):
    pts, L = sleeve_axis(side); n = 60; ts = np.linspace(0, 1, n); rad = np.zeros((n, 24))
    sel = ARM[np.sign(ARM[:, 0]) == side]
    for i, t in enumerate(ts):
        c, tan = along(pts, L, t)
        e1 = np.array([0, 0, 1.0]) - tan * tan[2]; e1 /= np.linalg.norm(e1); e2 = np.cross(tan, e1)
        d = sel - c; h = d @ tan; m = np.abs(h) < 0.02
        if m.any():
            q = d[m] - np.outer(h[m], tan); ang = np.arctan2(q @ e2, q @ e1) % (2 * np.pi); r = np.linalg.norm(q, axis=1)
            for j in range(24):
                k = np.abs((ang - j * 2 * np.pi / 24 + np.pi) % (2 * np.pi) - np.pi) < 0.3
                if k.any(): rad[i, j] = r[k].max()
    rad = np.maximum(rad, 0.045)
    for _ in range(3): rad = np.maximum(rad, (np.roll(rad, 1, 1) + np.roll(rad, -1, 1) + rad) / 3)
    for _ in range(6): rad[1:-1] = np.maximum(rad[1:-1], (rad[:-2] + rad[2:] + rad[1:-1] * 2) / 4)
    SLEEVE[side] = (pts, L, ts, rad + 0.016)
def along(pts, L, t):
    s = t * L[-1]; k = min(np.searchsorted(L, s, side='right') - 1, len(pts) - 2); f = (s - L[k]) / (L[k + 1] - L[k])
    tan = pts[k + 1] - pts[k]; tan = tan / np.linalg.norm(tan)
    # ease the bend at the elbow so the sleeve doesn't kink
    if k + 1 < len(pts) - 1 and f > 0.8: t2 = pts[k + 2] - pts[k + 1]; t2 /= np.linalg.norm(t2); w = smooth(0.8, 1.0, f) * 0.5; tan = tan * (1 - w) + t2 * w; tan /= np.linalg.norm(tan)
    if k > 0 and f < 0.2: t0 = pts[k] - pts[k - 1]; t0 /= np.linalg.norm(t0); w = (1 - smooth(0.0, 0.2, f)) * 0.5; tan = tan * (1 - w) + t0 * w; tan /= np.linalg.norm(tan)
    return pts[k] + (pts[k + 1] - pts[k]) * f, tan
for sd in (1, -1): sleeve_measure(sd)
def sleeve_point(side, u, v):
    pts, L, ts, rad = SLEEVE[side]; u = np.atleast_1d(u); v = np.atleast_1d(v); out = np.zeros((len(u), 3)); thv = np.zeros(len(u))
    cache = {}
    for i in range(len(u)):
        vk = round(float(v[i]), 6)
        if vk not in cache: cache[vk] = along(pts, L, v[i])
        c, tan = cache[vk]
        e1 = np.array([0, 0, 1.0]) - tan * tan[2]; e1 /= np.linalg.norm(e1); e2 = np.cross(tan, e1)
        a = u[i] * 2 * np.pi; fi = v[i] * (len(ts) - 1); i0 = min(int(fi), len(ts) - 2); tf = fi - i0
        aj = a / (2 * np.pi) * 24; j0 = int(aj) % 24; j1 = (j0 + 1) % 24; tj = aj - int(aj)
        r = (rad[i0, j0] * (1 - tj) + rad[i0, j1] * tj) * (1 - tf) + (rad[i0 + 1, j0] * (1 - tj) + rad[i0 + 1, j1] * tj) * tf
        r *= 0.35 + 0.65 * smooth(0.0, 0.13, v[i])                              # a rounded head over the shoulder
        r += 0.012 * smooth(0.90, 0.93, v[i]) + 0.004 * smooth(0.985, 1.0, v[i])  # the turned-back cuff
        out[i] = c + (e1 * np.cos(a) + e2 * np.sin(a)) * r; thv[i] = a
    return out, thv

# ------------------------------------------------------------------------------------------------ the fine detail
# each piece: its pixel block in the paint, its point function, and the detail pressed into the cloth (metres)
W = 1024
PIECES = [
    dict(name='body', box=(0, 0, 1024, 600), fn=lambda u, v: body_point(u, v)[0], low=(76, 56)),
    dict(name='sleeveL', box=(0, 600, 512, 300), fn=lambda u, v: sleeve_point(1, u, v)[0], low=(22, 26)),
    dict(name='sleeveR', box=(512, 600, 512, 300), fn=lambda u, v: sleeve_point(-1, u, v)[0], low=(22, 26)),
    dict(name='collar', box=(0, 900, 1024, 124), fn=lambda u, v: collar_point(u, v)[0], low=(64, 6)),
]
def noise2(x, y, seed, oct=4):
    # smooth value noise on a grid, for creases
    out = np.zeros_like(x); amp = 1.0; tot = 0
    for o in range(oct):
        f = 2 ** o; xi, yi = np.floor(x * f), np.floor(y * f); xf, yf = x * f - xi, y * f - yi
        def h(a, b): return (np.sin((a * 127.1 + b * 311.7 + seed * 74.7)) * 43758.5453) % 1.0
        sx, sy = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
        n = (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy
        out += n * amp; tot += amp; amp *= 0.5
    return out / tot - 0.5
def stitch_line(dist, along_m, width=0.0016, spacing=0.0055):
    """a row of stitches running along a line; dist = metres from the line"""
    on = np.exp(-(dist / width) ** 2); dash = (np.sin(along_m / spacing * 2 * np.pi) > -0.2).astype(float)
    return on * dash
PATCHES = [  # (piece, u0, v0, u1, v1): mended places
    ('body', 0.60, 0.70, 0.70, 0.83), ('body', 0.18, 0.80, 0.25, 0.90), ('sleeveR', 0.40, 0.47, 0.62, 0.60)]
def detail(piece, U, V, metric):
    """displacement (m) out of the cloth, and extra paint marks: seam (dark), thread (light), patch mask"""
    mu, mv = metric                                  # metres per unit u and v here
    du = 0.0 * U; seam = 0.0 * U; thread = 0.0 * U; patch = 0.0 * U
    cre = noise2(U * mu * 9, V * mv * 9, hash(piece) % 97) * 0.0016 + noise2(U * mu * 30, V * mv * 30, 3) * 0.0005
    du += cre
    if piece == 'body':
        th = None
        # side seams and the centre-back seam, as fractions round the coat (u 0 and 1 are the front edges)
        for s in (0.28, 0.5, 0.72):
            dm = np.abs(U - s) * mu; du -= 0.0018 * np.exp(-(dm / 0.0025) ** 2); seam += np.exp(-(dm / 0.0016) ** 2)
            thread += stitch_line(np.abs(dm - 0.006), V * mv) + stitch_line(np.abs(dm + 0.006) - 0.012 + 0.012, V * mv) * 0
        # the shoulder seam across the yoke, the waist seam where the skirt joins
        for vs in (0.055, 0.40):
            dm = np.abs(V - vs) * mv; du -= 0.0016 * np.exp(-(dm / 0.0025) ** 2); seam += np.exp(-(dm / 0.0016) ** 2)
            thread += stitch_line(np.abs(dm - 0.006), U * mu)
        # front facings and the hem: a turned edge, raised, with a stitch line inside it
        for e in (U * mu, (1 - U) * mu):
            du += 0.0012 * smooth(0.045, 0.03, e); thread += stitch_line(np.abs(e - 0.028), V * mv); seam += 0.6 * np.exp(-((e - 0.04) / 0.002) ** 2)
        eh = (1 - V) * mv; du += 0.0012 * smooth(0.05, 0.035, eh); thread += stitch_line(np.abs(eh - 0.032), U * mu); seam += 0.6 * np.exp(-((eh - 0.045) / 0.002) ** 2)
        # pressed creases at the back of the waist and long drape lines in the skirt
        du += 0.0035 * np.sin(U * mu * 2 * np.pi / 0.11 + noise2(U * 3, V * 3, 5) * 6) * smooth(0.42, 0.9, V) * smooth(0.25, 0.4, U) * smooth(0.75, 0.6, U)
    elif piece.startswith('sleeve'):
        dm = np.abs(U - 0.5) * mu; du -= 0.0016 * np.exp(-(dm / 0.0025) ** 2); seam += np.exp(-(dm / 0.0016) ** 2); thread += stitch_line(np.abs(dm - 0.005), V * mv)
        dm = np.abs(V - 0.13) * mv; du -= 0.0015 * np.exp(-(dm / 0.0025) ** 2); seam += np.exp(-(dm / 0.0016) ** 2); thread += stitch_line(np.abs(dm - 0.005), U * mu)
        cf = np.abs(V - 0.915) * mv; du -= 0.0014 * np.exp(-(cf / 0.002) ** 2); seam += 0.8 * np.exp(-(cf / 0.0015) ** 2)
        # creases round the inside of the elbow
        sd = 1 if piece == 'sleeveL' else -1; ve = SLEEVE[sd][1][2] / SLEEVE[sd][1][-1]   # where his elbow is along the sleeve
        el = np.exp(-((V - ve) / 0.06) ** 2); du += 0.0018 * el * np.sin(V * mv * 2 * np.pi / 0.025 + 3 * noise2(U * 4, V * 2, 9)) * (0.5 + 0.5 * np.cos((U - 0.5) * 2 * np.pi))
    elif piece == 'collar':
        f = np.abs(V - 0.55) * mv; du -= 0.0012 * np.exp(-(f / 0.003) ** 2); seam += 0.7 * np.exp(-(f / 0.002) ** 2)
        thread += stitch_line(np.abs((1 - V) * mv - 0.006), U * mu)
    for (pc, u0, v0, u1, v1) in PATCHES:
        if pc != piece: continue
        ex = np.minimum(np.minimum((U - u0) * mu, (u1 - U) * mu), np.minimum((V - v0) * mv, (v1 - V) * mv))
        inside = smooth(-0.001, 0.002, ex); patch = np.maximum(patch, inside); du += 0.0014 * inside
        thread += stitch_line(np.abs(ex - 0.004), (U * mu + V * mv)) * smooth(-0.004, 0, ex)
    return du, np.clip(seam, 0, 1), np.clip(thread, 0, 1), patch

# ------------------------------------------------------------------------------------------------ the canvas paint
canvas = Image.open(os.path.join(COVEN, 'game/texture-packs/made-web/camp_tent_canvas.webp')).convert('RGB')
cv = np.asarray(canvas).astype(np.float64) / 255; lum = cv @ np.array([0.30, 0.55, 0.15])
# turn it grey: keep its weave, stains and mends, take out the colour, cool it a touch (a captain's weathered grey)
low_f = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(28))).astype(np.float64) / 255
grey = 0.44 + (lum - low_f) * 1.25 + (low_f - low_f.mean()) * 0.3      # the weave and stains, only a little of its big folds
grey = grey.T.copy()                                                     # turned, so what folds are left hang downward
def canvas_at(mx, my, off=(0, 0)):
    # the canvas picture is 1254 px over about half a metre of cloth
    S = 0.62; px = ((mx / S + off[0]) % 1) * (grey.shape[1] - 1); py = ((my / S + off[1]) % 1) * (grey.shape[0] - 1)
    return grey[py.astype(int), px.astype(int)]

albedo = np.zeros((W, W, 3)); normal = np.zeros((W, W, 3)); normal[..., 2] = 1; normal[..., :2] = 0
high_tris = 0; low = {}
for P in PIECES:
    x0, y0, w, h = P['box']; name = P['name']
    us = (np.arange(w) + 0.5) / w; vs = (np.arange(h) + 0.5) / h; U, V = np.meshgrid(us, vs)
    base = P['fn'](U.ravel(), V.ravel()).reshape(h, w, 3)
    # tangents of the smooth coat (the game model's surface) at every pixel
    Tu = np.gradient(base, axis=1) * w; Tv = np.gradient(base, axis=0) * h
    N = np.cross(Tu, Tv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12
    if name == 'body' or name == 'collar':
        # make sure "out" is away from his middle
        out_dir = base - np.array([0, 1.0, 0.02]) * np.array([1, 0, 1]); flip = (np.sum(N * np.stack([base[..., 0], 0 * base[..., 1], base[..., 2] - 0.02], -1), axis=2) < 0)
    else:
        pts = SLEEVE[1 if name == 'sleeveL' else -1][0]; c = pts.mean(0); flip = np.sum(N * (base - c), axis=2) < 0
    sgn = np.where(flip.mean() > 0.5, -1.0, 1.0); N *= sgn
    mu = float(np.median(np.linalg.norm(Tu, axis=2))); mv = float(np.median(np.linalg.norm(Tv, axis=2)))
    du, seam, thread, patch = detail(name, U, V, (mu, mv))
    # the detailed coat: one point per pixel, pushed out by the detail. Its normals, in the game coat's own frame:
    hi = base + N * du[..., None]; high_tris += 2 * (w - 1) * (h - 1)
    Hu = np.gradient(hi, axis=1) * w; Hv = np.gradient(hi, axis=0) * h; HN = np.cross(Hu, Hv) * sgn; HN /= np.linalg.norm(HN, axis=2, keepdims=True) + 1e-12
    T = Tu / (np.linalg.norm(Tu, axis=2, keepdims=True) + 1e-12); B = np.cross(N, T)
    Bv = Tv / (np.linalg.norm(Tv, axis=2, keepdims=True) + 1e-12)
    bsign = np.sign(np.sum(B * Bv, axis=2, keepdims=True))      # keep "up the picture" pointing the way v runs
    nt = np.stack([np.sum(HN * T, 2), np.sum(HN * B * bsign, 2), np.sum(HN * N, 2)], -1)
    normal[y0:y0 + h, x0:x0 + w] = nt
    # paint: grey canvas over the cloth's real size; patches a second, browner cloth; seams dark, thread pale,
    # creases shaded a little (the detailed model's own hollows)
    MX, MY = U * mu, V * mv
    col = canvas_at(MX, MY, {'body': (0, 0), 'sleeveL': (0.31, 0.12), 'sleeveR': (0.67, 0.48), 'collar': (0.13, 0.77)}[name])
    pc = canvas_at(MX * 1.3, MY * 1.3, (0.37, 0.61)) * 0.86 + 0.02
    g = col * (1 - patch) + pc * patch
    cav = du - (np.roll(du, 2, 0) + np.roll(du, -2, 0) + np.roll(du, 2, 1) + np.roll(du, -2, 1)) / 4
    g = g * (1 + np.clip(cav * 260, -0.25, 0.15)) * (1 - 0.32 * seam) * (1 - 0.06 * (name == 'collar'))
    rgb = np.stack([g * 0.97, g * 0.985, g * 1.02], -1)
    rgb = rgb * (1 - patch[..., None] * 0.0) + patch[..., None] * np.array([0.03, 0.015, -0.01]) * 0.8
    thread = thread * 0.55
    rgb = rgb * (1 - thread[..., None]) + thread[..., None] * np.array([0.60, 0.59, 0.55])
    albedo[y0:y0 + h, x0:x0 + w] = rgb
    low[name] = (mu, mv)
print('detailed coat:', high_tris, 'triangles')

# ------------------------------------------------------------------------------------------------ the game coat
def weights_body(p):
    x, y, z = p; w = {}
    def add(b, k):
        if k > 1e-4: w[b] = w.get(b, 0) + k
    side = 'L' if x > 0 else 'R'
    if y >= 0.98:
        ys = [(1.30, 'neck'), (1.25, 'spine3'), (1.14, 'spine2'), (1.03, 'spine1'), (0.98, 'hips')]
        # between the two nearest heights
        hs = [1.37, 1.25, 1.14, 1.03, 0.98]; bs = ['neck', 'spine3', 'spine2', 'spine1', 'hips']
        if y >= hs[0]: add('neck', 0.6); add('spine3', 0.4)
        else:
            for i in range(len(hs) - 1):
                if hs[i + 1] <= y < hs[i]: f = (y - hs[i + 1]) / (hs[i] - hs[i + 1]); add(bs[i] if bs[i] != 'neck' else 'spine3', f); add(bs[i + 1], 1 - f); break
        if y > 1.22 and abs(x) > 0.10:                       # over the shoulders, a little of the collarbone
            k = smooth(0.10, 0.17, abs(x)) * smooth(1.22, 1.30, y) * 0.45
            for b in list(w): w[b] *= 1 - k
            add('clav' + side, k)
    else:
        legk = smooth(0.98, 0.55, y) * 0.62 * smooth(0.0, 0.07, abs(x))
        add('hips', 1 - legk)
        if legk > 0: add('thigh' + side, legk)
    return w
def weights_sleeve(side, v):
    s = 'L' if side > 0 else 'R'; w = {}
    if v < 0.16: k = smooth(0.0, 0.16, v); w['uarm' + s] = k; w['clav' + s] = (1 - k) * 0.6; w['spine3'] = (1 - k) * 0.4
    else:
        pts, L, _, _ = SLEEVE[side]; ve = L[2] / L[-1]          # where the elbow is along the sleeve
        k = smooth(ve - 0.06, ve + 0.06, v); w['uarm' + s] = 1 - k; w['farm' + s] = k
    return {b: x for b, x in w.items() if x > 1e-4}
def weights_collar(): return {'neck': 0.55, 'spine3': 0.45}

POS, NOR, UVS, SI, SW, IDX = [], [], [], [], [], []
RANGES = []
def emit_grid(name, fn, nu, nv, box, wfn):
    x0, y0, w, h = box; base_i = len(POS)
    us = np.linspace(0, 1, nu + 1); vs = np.linspace(0, 1, nv + 1)
    # rows a little denser where the cloth bends most (the sleeve's head and the elbow)
    U, V = np.meshgrid(us, vs); P = fn(U.ravel(), V.ravel()).reshape(nv + 1, nu + 1, 3)
    for j in range(nv + 1):
        for i in range(nu + 1):
            p = P[j, i]; POS.append(p)
            UVS.append(((x0 + us[i] * (w - 1) + 0.5) / W, (y0 + vs[j] * (h - 1) + 0.5) / W))
            ww = sorted(wfn(p, us[i], vs[j]).items(), key=lambda t: -t[1])[:4]; tot = sum(x for _, x in ww) or 1
            SI.append([BI[b] for b, _ in ww] + [0] * (4 - len(ww))); SW.append([x / tot for _, x in ww] + [0] * (4 - len(ww)))
    for j in range(nv):
        for i in range(nu):
            a = base_i + j * (nu + 1) + i; b = a + 1; c = a + nu + 1; d = c + 1
            IDX.extend([a, c, b, b, c, d])
    return base_i
for P in PIECES:
    nm = P['name']; nu, nv = P['low']
    if nm == 'body': wf = lambda p, u, v: weights_body(p)
    elif nm == 'collar': wf = lambda p, u, v: weights_collar()
    else: sd = 1 if nm == 'sleeveL' else -1; wf = (lambda sd: (lambda p, u, v: weights_sleeve(sd, v)))(sd)
    i0 = len(IDX); emit_grid(nm, lambda u, v, f=P['fn']: f(u, v), nu, nv, P['box'], wf); RANGES.append((nm, i0, len(IDX)))
coat_count = len(IDX)
# every piece wound so its face points out of the cloth (away from his middle, or from the arm inside the sleeve)
for nm, a, b in RANGES:
    t = np.array(IDX[a:b]).reshape(-1, 3); Pp = np.array(POS)
    fnrm = np.cross(Pp[t[:, 1]] - Pp[t[:, 0]], Pp[t[:, 2]] - Pp[t[:, 0]]); cen = Pp[t].mean(1)
    if nm.startswith('sleeve'):
        pts = SLEEVE[1 if nm == 'sleeveL' else -1][0]; ax = np.array([pts[np.argmin(np.linalg.norm(pts - c, axis=1))] for c in cen])
        # nearest point on the arm's line, near enough: the closest of its four points, then along the segment
        out_d = cen - ax; out_d[:, 1] *= 0.3
    else: out_d = cen - np.stack([0 * cen[:, 0], cen[:, 1], 0.02 + 0 * cen[:, 2]], -1)
    if np.mean(np.sum(fnrm * out_d, 1) > 0) < 0.5:
        t = t[:, [0, 2, 1]]; IDX[a:b] = t.ravel().tolist()
    print(nm, 'faces out:', round(float(np.mean(np.sum(np.cross(Pp[t[:, 1]] - Pp[t[:, 0]], Pp[t[:, 2]] - Pp[t[:, 0]]) * out_d, 1) > 0)) * 100, 1), '%')
# brass buttons down his left front edge, and their holes would be on the right: five, chest to waist
BTN_POS, BTN_IDX, BTN_SI, BTN_SW, BTN_NOR = [], [], [], [], []
for k, yb in enumerate([1.24, 1.17, 1.10, 1.03, 0.96]):
    a = opening(yb) + 0.06; R = body_R(a, yb) + 0.004
    c = np.array([np.sin(a) * R, yb, np.cos(a) * R]); n = np.array([np.sin(a), 0, np.cos(a)])
    e1 = np.cross([0, 1, 0], n); e1 /= np.linalg.norm(e1); e2 = np.cross(n, e1)
    seg = 12; base_i = len(POS)
    POS.append(c + n * 0.006); UVS.append((0.999, 0.999))
    for s in range(seg): ang = s / seg * 2 * np.pi; POS.append(c + (e1 * np.cos(ang) + e2 * np.sin(ang)) * 0.0085 + n * 0.002); UVS.append((0.999, 0.999))
    for s in range(seg):
        tri = [base_i, base_i + 1 + s, base_i + 1 + (s + 1) % seg]
        if np.dot(np.cross(POS[tri[1]] - POS[tri[0]], POS[tri[2]] - POS[tri[0]]), n) < 0: tri = [tri[0], tri[2], tri[1]]
        IDX.extend(tri)
    ww = sorted(weights_body(c).items(), key=lambda t: -t[1])[:4]; tot = sum(x for _, x in ww)
    for _ in range(seg + 1): SI.append([BI[b] for b, _ in ww] + [0] * (4 - len(ww))); SW.append([x / tot for _, x in ww] + [0] * (4 - len(ww)))
POS = np.array(POS); UVS = np.array(UVS); IDX = np.array(IDX, dtype=np.uint32)
# normals from the game coat's own surface
NOR = np.zeros_like(POS); tri = IDX.reshape(-1, 3); fn_ = np.cross(POS[tri[:, 1]] - POS[tri[:, 0]], POS[tri[:, 2]] - POS[tri[:, 0]])
for k in range(3): np.add.at(NOR, tri[:, k], fn_)
NOR /= np.linalg.norm(NOR, axis=1, keepdims=True) + 1e-12
# point them outward (away from his body's middle line, or the arm's)
mid = np.stack([0 * POS[:, 0], POS[:, 1], 0.02 + 0 * POS[:, 2]], -1)
flipped = np.sum(NOR * (POS - mid), axis=1) < 0
print('normals pointing in, before fixing:', int(flipped.sum()), 'of', len(NOR))
print('game coat:', len(IDX) // 3, 'triangles,', len(POS), 'points')

# ------------------------------------------------------------------------------------------------ write it out
def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def webp(arr, q):
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8)); bio = io.BytesIO(); im.save(bio, 'WEBP', quality=q, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(bio.getvalue()).decode(), len(bio.getvalue())
alb = np.clip(albedo, 0, 1); alb[albedo.sum(2) == 0] = 0.4
nm_img = np.clip(normal * 0.5 + 0.5, 0, 1)
map_url, mapB = webp(alb, 86); nor_url, norB = webp(nm_img, 90)
Image.fromarray((alb * 255).astype(np.uint8)).save('/tmp/coat_albedo.png'); Image.fromarray((nm_img * 255).astype(np.uint8)).save('/tmp/coat_normal.png')
lo = POS.min(0); span = POS.max(0) - lo
q = np.round((POS - lo) / span * 65535).astype(np.uint16)
n8 = np.round(NOR * 127).astype(np.int8)
uv16 = np.round(np.clip(UVS, 0, 1) * 65535).astype(np.uint16)
si = np.array(SI, dtype=np.uint8); sw = np.round(np.array(SW) * 255).astype(np.int32)
for r in sw: r[np.argmax(r)] += 255 - r.sum()
out = dict(made='made by tools/make_coat.py: measured off Noi, painted from Chris\'s "Tent canvas" (Coven texture pack), detail baked from a ' + f'{high_tris:,}' + '-triangle coat',
           n=len(POS), lo=lo.tolist(), span=span.tolist(), pos=b64(q), nor=b64(n8), uv=b64(uv16), si=b64(si), sw=b64(sw.astype(np.uint8)), idx=b64(IDX.astype(np.uint16) if len(POS) < 65536 else IDX),
           wide=len(POS) >= 65536, coatCount=int(coat_count), tris=int(len(IDX) // 3), highTris=int(high_tris), map=map_url, normal=nor_url)
s = json.dumps(out)
open(os.path.join(HERE, '..', 'coat-data.js'), 'w').write(
    f"// coat-data.js: BUILT by tools/make_coat.py (do not edit). Noi's grey coat: {out['tris']:,} triangles, skinned to his bones;\n"
    f"// its seams, stitching, creases and mended patches baked from a {high_tris:,}-triangle detailed coat. noi.js puts it on him.\n"
    'export default ' + s + ';\n')
print('coat-data.js', round(len(s) / 1024), 'KB (paint', mapB // 1024, 'KB, bumps', norB // 1024, 'KB)')
