# Pictures of a region with a place file (its own wall, far land and kits: Bogmire Fen, the Heartwood) for the report:
# from the air, on foot, at the wall, looking back from the wall, the whole region with the haze thinned, the phone
# screen, and the place's own close-ups; then the same place on the Aethermoor map with its border drawn in gold.
#   python3 tools/regionkit/shots_place.py bogmire [laptop] [out_dir] [--map-only | --no-map] [only=name,name]
import json, os, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
flags = [a for a in sys.argv if a.startswith('--') or a.startswith('only=')]; argv = [a for a in sys.argv if a not in flags]
rid = argv[1]; preset = argv[2] if len(argv) > 2 else 'laptop'
OUT = argv[3] if len(argv) > 3 else os.path.join(ROOT, 'tools', 'regionkit', 'shots'); os.makedirs(OUT, exist_ok=True)
ONLY = next((a[5:].split(',') for a in flags if a.startswith('only=')), None)
border = json.load(open(os.path.join(ROOT, 'tools', 'regionkit', 'out', rid + '.border.json')))
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']

# views: { at: [x, z], yaw, pitch, dist } puts a witch there with the game's camera; { cam, look } is a fixed camera
SETUP = """(() => { const R = __R(), W = R.world, st = R.stops(), mid = W.middle, sp = W.SPAWN, E = R.edge;
  const wall = st[5], toMid = (x, z) => Math.atan2(mid.x - x, mid.z - z), out = (x, z) => Math.atan2(x - mid.x, z - mid.z);
  // a spot 30 m in from the wall, on the side nearest the spawn (looking back in from it)
  let best = null; for (const [x, z] of W.D.border) { const d = Math.hypot(x - sp.x, z - sp.z); if (!best || d < best.d) best = { x, z, d }; }
  // the wall's band: from where its first pieces stand (places.js 'from') to the border; a spot just inside it (looking
  // out at the wall) and one a little further in (looking back into the region)
  const band = Math.max(20, ...E.reg.walls.filter(L => L.piece).map(L => (1 - L.from) * W.deep));
  const at = want => { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const t = (lo + hi) / 2, x = best.x + (mid.x - best.x) * t, z = best.z + (mid.z - best.z) * t; if (W.wallDist(x, z) < want) lo = t; else hi = t; } const t = (lo + hi) / 2; return [best.x + (mid.x - best.x) * t, best.z + (mid.z - best.z) * t]; };
  // a clear spot (no tree within 9 m) for the pictures at the wall, near the spawn's side
  const trees = ['oak', 'birch', 'pine', 'willow', 'cap'].flatMap(n => W.kinds[n] ? W.kinds[n].items : []);
  const crowd = (x, z, r) => trees.reduce((c, it) => c + (Math.abs(it[0] - x) < r && Math.abs(it[2] - z) < r ? 1 : 0), 0);
  let pick = null; const BP = W.D.border, i0 = BP.findIndex(q => q[0] === best.x && q[1] === best.z);
  for (let k = -12; k <= 12; k++) { const q = BP[(i0 + k + BP.length) % BP.length], o = { x: q[0], z: q[1] }, save = best; best = o; const [x, z] = at(band + 9); best = save; const c = crowd(x, z, 9) + (W.slopeAt(x, z) > 0.45 || W.shoreAt(x, z) < 15 ? 99 : 0); if (!pick || c < pick.c) pick = { c, x, z, q: o }; }
  const [wx, wz] = [pick.x, pick.z]; best = pick.q; const [bx, bz] = at(band + 35);
  const V = {
    foot: { at: [sp.x, sp.z], yaw: sp.yaw ?? toMid(sp.x, sp.z), pitch: 0.12, dist: 6.5 },
    air: { cam: [sp.x + (sp.x - mid.x) * 0.35, W.h(sp.x, sp.z) + 160, sp.z + (sp.z - mid.z) * 0.35], look: [mid.x, W.wlAt(mid.x, mid.z), mid.z] },
    wall: { at: [wx, wz], yaw: out(wx, wz), pitch: 0.2, dist: 8 },
    wallIn: { at: [wall.x, wall.z], yaw: out(wall.x, wall.z), pitch: 0.1, dist: 6 },
    back: { at: [bx, bz], yaw: toMid(bx, bz), pitch: 0.16, dist: 6.5 },
    wallAir: { cam: [mid.x + (best.x - mid.x) * 0.82, W.h(best.x, best.z) + 70, mid.z + (best.z - mid.z) * 0.82], look: [best.x + (best.x - mid.x) * 0.4, W.h(best.x, best.z), best.z + (best.z - mid.z) * 0.4] },
  };
  const P = __R().S; return V; })()"""
POSE = """(v) => { const R = __R(), W = R.world, S = R.S, p = R.player; S.freeCam = null;
  if (v.cam) { S.bench = true; S.freeCam = { pos: v.cam, look: v.look }; p.pos.set(v.look[0], W.h(v.look[0], v.look[2]), v.look[2]); return; }
  S.bench = true; p.pos.set(v.at[0], Math.max(W.h(v.at[0], v.at[1]), W.wlAt(v.at[0], v.at[1]) - 0.9), v.at[1]); p.yaw = v.yaw; S.camYaw = v.yaw; S.camPitch = v.pitch; S.camDist = v.dist; }"""
# the place's own close-ups
EXTRA = {
  'bogmire': """(() => { const W = __R().world, K = W.kinds, sp = W.SPAWN; const near = (k, x, z) => { let b = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!b || d < b.d) b = { it, d }; } return b.it; };
    const r = near('reedbed', sp.x + 30, sp.z + 30), pb = near('peatbank', sp.x, sp.z), l = near('lilypads', sp.x, sp.z), h = W.sites[0];
    return { reeds: { at: [r[0] + 7, r[2] + 7], yaw: Math.atan2(r[0] - (r[0] + 7), r[2] - (r[2] + 7)), pitch: 0.08, dist: 5 },
      peat: { cam: [pb[0] - Math.sin(pb[3]) * 9, pb[1] + 3, pb[2] - Math.cos(pb[3]) * 9], look: [pb[0], pb[1] + 0.8, pb[2]] },
      lilies: { cam: [l[0] + 4, l[1] + 2.2, l[2] + 4], look: [l[0], l[1], l[2]] },
      heart: { at: [h.x - 60, h.z - 20], yaw: Math.atan2(60, 20), pitch: 0.12, dist: 7 } }; })()""",
  'heartwood': """(() => { const W = __R().world, R0 = W.ruins, s = W.sites; const t = s.find(q => q.name.includes('town')), c = s.find(q => q.name.includes('chapel'));
    const h = R0.houses[1], fx = h.x - Math.sin(h.rot) * 14, fz = h.z - Math.cos(h.rot) * 14;
    return { town: { at: [fx, fz], yaw: Math.atan2(h.x - fx, h.z - fz), pitch: 0.18, dist: 7 },
      townAir: { cam: [t.x - 70, W.h(t.x, t.z) + 45, t.z - 60], look: [t.x, W.h(t.x, t.z) + 3, t.z] },
      chapel: { cam: [c.x + 22, W.h(c.x, c.z) + 7, c.z - 18], look: [c.x, W.h(c.x, c.z) + 4, c.z] } }; })()""",
  # lands5: Northwood, Harvest Downs, the Stormwall
  'northwood': """(() => { const W = __R().world, K = W.kinds, sp = W.SPAWN; const near = (k, x, z) => { let b = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!b || d < b.d) b = { it, d }; } return b.it; };
    const f = near('fallenpine', sp.x + 40, sp.z + 40), c = W._clear[1];
    return { fallen: { cam: [f[0] + 9 * Math.sin(f[3] + 1.2), f[1] + 3.2, f[2] + 9 * Math.cos(f[3] + 1.2)], look: [f[0], f[1] + 0.6, f[2]] },
      clearing: { at: [c.x - c.r * 0.6, c.z], yaw: Math.PI / 2, pitch: 0.15, dist: 7 },
      deep: { at: [W.middle.x + W.deep * 0.4, W.middle.z], yaw: -Math.PI / 2, pitch: 0.1, dist: 6 } }; })()""",
  'harvest': """(() => { const W = __R().world, F = W.farm, m = F.mills[0], b = F.barns[0], K = W.kinds, sp = W.SPAWN;
    const near = (k, x, z) => { let q = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!q || d < q.d) q = { it, d }; } return q.it; };
    const wh = near('wheat', sp.x + 30, sp.z), co = near('corn', sp.x, sp.z), hg = near('hedgerow', sp.x, sp.z);
    return { mill: { cam: [m.x + 6, W.h(m.x, m.z) + 5, m.z - 26], look: [m.x, W.h(m.x, m.z) + 8, m.z] },
      barn: { cam: [b.x - Math.cos(b.rot) * 24 + Math.sin(b.rot) * 10, b.y + 5, b.z + Math.sin(b.rot) * 24 + Math.cos(b.rot) * 10], look: [b.x, b.y + 4, b.z] },
      wheat: { cam: [wh[0] + 6, wh[1] + 1.6, wh[2] + 6], look: [wh[0], wh[1] + 0.6, wh[2]] },
      corn: { cam: [co[0] + 7, co[1] + 1.8, co[2] + 7], look: [co[0], co[1] + 1.2, co[2]] },
      hedge: { cam: [hg[0] + 9 * Math.sin(-hg[3]), hg[1] + 2.5, hg[2] + 9 * Math.cos(-hg[3])], look: [hg[0], hg[1] + 1.2, hg[2]] },
      farmAir: { cam: [b.x - 70, b.y + 50, b.z - 60], look: [b.x, b.y, b.z] } }; })()""",
  'stormwall': """(() => { const W = __R().world, K = W.kinds, sp = W.SPAWN; const near = (k, x, z) => { let b = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!b || d < b.d) b = { it, d }; } return b.it; };
    const sh = near('shingle', sp.x, sp.z), cl = near('seacliff', sp.x, sp.z), st = near('stack', sp.x, sp.z);
    const fr = (it, r, up) => [it[0] - Math.sin(it[3]) * r, it[1] + up, it[2] - Math.cos(it[3]) * r];
    return { shingle: { cam: fr(sh, 7, 2.2), look: [sh[0], sh[1] + 0.4, sh[2]] }, cliff: { cam: fr(cl, 38, 9), look: [cl[0], cl[1] + 12, cl[2]] },
      stack: { cam: [st[0] + 55, W.WL + 22, st[2] + 40], look: [st[0], W.WL + 10, st[2]] } }; })()""",
  # (lands8) the dry places' close-ups
  'frostcrown': """(() => { const W = __R().world, K = W.kinds, sp = W.SPAWN; const near = (k, x, z) => { let b = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!b || d < b.d) b = { it, d }; } return b && b.it; };
    const iw = near('icewall', sp.x, sp.z), cv = K.crevasse.items.find(it => W.place.crevAt(it[0], it[2]) > 0.3) || K.crevasse.items[0], t = W.sites[0];
    const f = (it, d, up) => { const fx = -Math.sin(it[3]), fz = -Math.cos(it[3]), cx = it[0] + fx * d, cz = it[2] + fz * d; return { cam: [cx, Math.max(it[1] + up, W.h(cx, cz) + 2.5), cz], look: [it[0], it[1] + 4, it[2]] }; };
    const along = (it, d, up) => { const ax = Math.cos(it[3]), az = -Math.sin(it[3]); return { cam: [it[0] + ax * d + 6, it[1] + up, it[2] + az * d + 6], look: [it[0], it[1] - 3, it[2]] }; };
    return { icewall: f(iw, 22, 6), crevasses: along(cv, 26, 14), icetown: { cam: [t.x + 60, W.h(t.x, t.z) + 30, t.z - 50], look: [t.x, W.h(t.x, t.z), t.z] } }; })()""",
  'mesas': """(() => { const W = __R().world, K = W.kinds; const T = K.suntemple.items[0], D = K.cliffdwelling.items[0], B = K.butte.items.reduce((a, b) => b[4] > a[4] ? b : a);
    const f = (it, d, up) => { const fx = -Math.sin(it[3]), fz = -Math.cos(it[3]); return { cam: [it[0] + fx * d, it[1] + up, it[2] + fz * d], look: [it[0], it[1] + up * 0.5, it[2]] }; };
    return { temple: { cam: [T[0] + 26, T[1] + 14, T[2] - 22], look: [T[0], T[1] + 2, T[2]] }, dwelling: f(D, 30, 6), butte: { cam: [B[0] + 30 * B[4], B[1] + 10, B[2] + 24 * B[4]], look: [B[0], B[1] + 8 * B[4], B[2]] },
      canyon: { at: [D[0] - Math.sin(D[3]) * 60, D[2] - Math.cos(D[3]) * 60], yaw: Math.atan2(Math.sin(D[3]), Math.cos(D[3])), pitch: 0.25, dist: 7 } }; })()""",
  'glass': """(() => { const W = __R().world, K = W.kinds, sp = W.SPAWN; const near = (k, x, z) => { let b = null; for (const it of K[k].items) { const d = Math.hypot(it[0] - x, it[2] - z); if (!b || d < b.d) b = { it, d }; } return b && b.it; };
    const g = near('glassdune', sp.x, sp.z), s = near('glassshards', sp.x + 200, sp.z), B = { x: -700, z: 520 };
    return { glassdune: (() => { const cx = g[0] + Math.sin(g[3]) * 26 + 8, cz = g[2] + Math.cos(g[3]) * 26; return { cam: [cx, Math.max(g[1] + 7, W.h(cx, cz) + 4), cz], look: [g[0], g[1] + 1, g[2]] }; })(), shards: { cam: [s[0] + 6, s[1] + 2.2, s[2] + 5], look: [s[0], s[1] + 1, s[2]] },
      burn: { cam: [B.x + 170, W.h(B.x, B.z) + 60, B.z - 150], look: [B.x, W.h(B.x, B.z), B.z] } }; })()""",
}
def jpg(png, name):
    Image.open(png).convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=86); os.remove(png)
with sync_playwright() as p:
  if '--map-only' not in flags:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    pg = b.new_page(viewport={'width': 1200, 'height': 720}); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    pg.goto(f'file://{ROOT}/play/region-{rid}.html#auto-{preset}')
    pg.wait_for_function('window.__R && window.__R().S.started', timeout=900000)
    views = pg.evaluate(SETUP)
    if rid in EXTRA: views.update(pg.evaluate(EXTRA[rid]))
    for name, v in views.items():
        if ONLY and name not in ONLY: continue
        pg.evaluate('v => (' + POSE + ')(v)', v); time.sleep(9)
        pg.screenshot(path=f'/tmp/_{rid}-{name}.png'); jpg(f'/tmp/_{rid}-{name}.png', f'{rid}-{name}')
        print('shot', name, pg.evaluate("document.querySelector('#where').textContent"), flush=True)
    if not ONLY or 'clear' in ONLY:
        # the whole region from high up, the night haze thinned, to set beside the map
        pg.evaluate("(() => { const R = __R(); R.U.uFogDensity.value = 0.00035; R.scene.fog.density = 0.0003; if (R.edge) { R.edge.fog0 = 0.00035; R.edge.sfog0 = 0.0003; } })()")
        pg.evaluate('v => (' + POSE + ')(v)', pg.evaluate("(() => { const W = __R().world, m = W.middle, D = W.deep; return { cam: [m.x, W.wlAt(m.x, m.z) + D * 1.15, m.z - D * 1.35], look: [m.x, W.wlAt(m.x, m.z), m.z + D * 0.08] }; })()"))
        time.sleep(11); pg.screenshot(path=f'/tmp/_{rid}-clear.png'); jpg(f'/tmp/_{rid}-clear.png', f'{rid}-air-clear'); print('shot air-clear')
    print('errors', errs[:5]); b.close()
    if not ONLY or 'phone' in ONLY:
        # the phone screen (a Pixel 7a's 412 x 915), on the Phone setting, at the spawn
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=1, is_mobile=True, has_touch=True); pg = ctx.new_page()
        pg.goto(f'file://{ROOT}/play/region-{rid}.html#auto-phone'); pg.wait_for_function('window.__R && window.__R().S.started', timeout=900000); time.sleep(10)
        pg.screenshot(path=f'/tmp/_{rid}-phone.png'); jpg(f'/tmp/_{rid}-phone.png', f'{rid}-phone-screen'); print('shot phone'); b.close()
  if '--no-map' not in flags:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    mp = b.new_page(viewport={'width': 1200, 'height': 720}); merr = []
    mp.on('pageerror', lambda x: merr.append(str(x)))
    mp.goto(f'file://{ROOT}/map/aethermoor-map.html?test')
    mp.wait_for_function('window.__ready', timeout=900000)
    cx = sum(q[0] for q in border['borderAtlas']) / len(border['borderAtlas']); cy = sum(q[1] for q in border['borderAtlas']) / len(border['borderAtlas'])
    mp.evaluate("""(B) => { const T = window.THREE, map = window.__map, { scene } = map.P, AW = 4608, AH = 3072;
      const pts = B.map(([ax, ay]) => new T.Vector3(ax - AW / 2, Math.max(0, map.heightAt(ax, ay)) + 3, ay - AH / 2)); pts.push(pts[0].clone());
      const g = new T.BufferGeometry().setFromPoints(pts); const l = new T.Line(g, new T.LineBasicMaterial({ color: 0xffd98a })); l.renderOrder = 10; l.material.depthTest = false; scene.add(l); }""", border['borderAtlas'])
    span = max(max(q[0] for q in border['borderAtlas']) - min(q[0] for q in border['borderAtlas']), max(q[1] for q in border['borderAtlas']) - min(q[1] for q in border['borderAtlas']))
    mp.evaluate(f'__map.flyTo({cx}, {cy}, {max(300, span * 1.5)}, 0.2, 0, 0.9)')
    time.sleep(12); mp.screenshot(path=f'/tmp/_{rid}-map.png', timeout=180000); jpg(f'/tmp/_{rid}-map.png', f'{rid}-map'); print('shot map', merr[:3])
    b.close()
