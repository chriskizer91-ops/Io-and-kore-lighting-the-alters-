# Pictures of a region for the report: from the air over it, on the shore, on the ridge looking out and in, at the
# wall, in the forest; and the same place on the Aethermoor map, with the region's border drawn on it.
#   python3 tools/regionkit/shots.py mirrormere [laptop] [out_dir]
import json, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MAP_ONLY = '--map-only' in sys.argv; argv = [a for a in sys.argv if a != '--map-only']
rid = argv[1] if len(argv) > 1 else 'mirrormere'; preset = argv[2] if len(argv) > 2 else 'laptop'
OUT = argv[3] if len(argv) > 3 else os.path.join(ROOT, 'tools', 'regionkit', 'shots'); os.makedirs(OUT, exist_ok=True)
border = json.load(open(os.path.join(ROOT, 'tools', 'regionkit', 'out', rid + '.border.json')))

SETUP = """(() => { const R = __R(), W = R.world, st = R.stops(), mid = W.middle, sp = W.SPAWN;
  const crest = st.find(s => s.name.startsWith('Ridge')), wall = st.find(s => s.name.startsWith('The wall')), forest = st.find(s => s.name.startsWith('Deep'));
  window.__views = {
    air: { cam: [sp.x + (sp.x - mid.x) * 0.25, W.h(sp.x, sp.z) + 230, sp.z + (sp.z - mid.z) * 0.25], look: [mid.x, 3, mid.z] },
    shore: { at: [sp.x, sp.z], yaw: Math.atan2(mid.x - sp.x, mid.z - sp.z), pitch: 0.12, dist: 6.5 },
    ridgeOut: { at: [crest.x, crest.z], yaw: Math.atan2(crest.x - mid.x, crest.z - mid.z), pitch: 0.18, dist: 7 },
    ridgeIn: { at: [crest.x, crest.z], yaw: Math.atan2(mid.x - crest.x, mid.z - crest.z), pitch: 0.28, dist: 7 },
    wall: { at: [wall.x, wall.z], yaw: Math.atan2(wall.x - mid.x, wall.z - mid.z), pitch: 0.1, dist: 6 },
    forest: { at: [forest.x, forest.z], yaw: Math.atan2(mid.x - forest.x, mid.z - forest.z), pitch: 0.14, dist: 6.5 },
  };
  return { crest: [crest.x, crest.z], wall: [wall.x, wall.z] }; })()"""
POSE = """(v) => { const R = __R(), W = R.world, S = R.S, p = R.player; S.freeCam = null;
  if (v.cam) { S.bench = true; S.freeCam = { pos: v.cam, look: v.look }; p.pos.set(v.look[0], W.h(v.look[0], v.look[2]), v.look[2]); return; }
  S.bench = true; p.pos.set(v.at[0], Math.max(W.h(v.at[0], v.at[1]), 2.1), v.at[1]); p.yaw = v.yaw; S.camYaw = v.yaw; S.camPitch = v.pitch; S.camDist = v.dist; }"""
with sync_playwright() as p:
  if not MAP_ONLY:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1200, 'height': 720}); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x)))
    pg.goto(f'file://{ROOT}/play/region-{rid}.html#auto-{preset}')
    pg.wait_for_function('window.__R && window.__R().S.started', timeout=600000)
    print(pg.evaluate(SETUP))
    for name in ['shore', 'air', 'ridgeOut', 'ridgeIn', 'wall', 'forest']:
        pg.evaluate('v => (' + POSE + ')(v)', pg.evaluate(f'__views.{name}'))
        time.sleep(7)
        pg.screenshot(path=f'{OUT}/{rid}-{name}.png'); print('shot', name)
    # the whole crater with the night haze thinned, so its shape can be seen against the map
    pg.evaluate("(() => { const R = __R(); R.U.uFogDensity.value = 0.00035; R.scene.fog.density = 0.0003; })()")
    pg.evaluate('v => (' + POSE + ')(v)', pg.evaluate("(() => { const W = __R().world, m = W.middle; return { cam: [m.x, 1150, m.z - 1350], look: [m.x, 3, m.z + 80] }; })()"))
    time.sleep(9); pg.screenshot(path=f'{OUT}/{rid}-air-clear.png'); print('shot air-clear')
    print('errors', errs[:5])
    b.close()
  if True:
    # the map: the same crater, from above, with the border drawn on the land (its own browser: the map is heavy)
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    mp = b.new_page(viewport={'width': 1200, 'height': 720}); merr = []
    mp.on('pageerror', lambda x: merr.append(str(x)))
    mp.goto(f'file://{ROOT}/map/aethermoor-map.html?test')
    mp.wait_for_function('window.__ready', timeout=600000)
    cx = sum(q[0] for q in border['borderAtlas']) / len(border['borderAtlas']); cy = sum(q[1] for q in border['borderAtlas']) / len(border['borderAtlas'])
    mp.evaluate("""(B) => { const T = window.THREE, map = window.__map, { scene } = map.P, AW = 4608, AH = 3072;
      const pts = B.map(([ax, ay]) => new T.Vector3(ax - AW / 2, Math.max(0, map.heightAt(ax, ay)) + 3, ay - AH / 2)); pts.push(pts[0].clone());
      const g = new T.BufferGeometry().setFromPoints(pts); const l = new T.Line(g, new T.LineBasicMaterial({ color: 0xffd98a })); l.renderOrder = 10; l.material.depthTest = false; scene.add(l); }""", border['borderAtlas'])
    mp.evaluate(f'__map.flyTo({cx}, {cy}, 420, 0.2, 0, 0.9)')
    time.sleep(12); mp.screenshot(path=f'{OUT}/{rid}-map.png', timeout=180000); print('shot map', merr[:3])
    b.close()
