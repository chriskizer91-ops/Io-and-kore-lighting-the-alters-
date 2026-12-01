# Pictures of Hearthstone Keep in the walkable Heartisle (play/region-heartisle.html), for the slip's report: the keep
# from the air (dark, then with the Rite of Ten Roots done: every tower's brazier burning, the altar lit), the old road up
# to the gate, the hall of hats and veils, the great hall and the greatest altar dark and lit, the wall walk, and the
# drowned causeway looking back. The region kit's own tools/regionkit/shots_place.py takes the land's pictures (the
# air, on foot, the sea wall, the phone screen, the map); this takes the keep's. Headless Chrome, software drawing.
#   python3 game/src/heartisle/tests/region_shots.py [laptop|phone] [out_dir]      (from the repo)
import os, sys, time
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
preset = sys.argv[1] if len(sys.argv) > 1 else 'laptop'; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/hk/region'
os.makedirs(OUT, exist_ok=True)
VIEWS = """(() => { const R = __R(), W = R.world, K = W.place.keep, S = K.site, h = S.h, wl = W.wlAt(S.x, S.z + 1050), d = Math.PI / 180;
  const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z), a = 36 * d, r = 101;
  return [
    ['keep-air', { cam: [S.x + 175, h + 125, S.z - 150], look: [S.x, h + 6, S.z] }],
    ['road', { at: [S.x + 9, S.z + 176], yaw: yawTo(S.x + 9, S.z + 176, S.x, S.z), pitch: 0.1, dist: 7.5 }],
    ['statues', { cam: [S.x + 1.5, h + 2.4, S.z + 84], look: [S.x, h + 2.6, S.z + 30] }],
    ['hall', { cam: [S.x + 12.5, h + 3.6, S.z + 13.5], look: [S.x, h + 5.5, S.z] }],
    ['wallwalk', { cam: [S.x + Math.sin(a) * r, h + 13.5, S.z + Math.cos(a) * r], look: [S.x, h + 7, S.z] }],
    ['causeway', { cam: [S.x + 66, wl + 3.2, S.z + 1060], look: [S.x + 30, h + 10, S.z + 200] }],
    ['rite', { lit: true, cam: [S.x + 12.5, h + 3.6, S.z + 13.5], look: [S.x, h + 5.5, S.z] }],
    ['keep-air-lit', { lit: true, cam: [S.x + 175, h + 125, S.z - 150], look: [S.x, h + 6, S.z] }],
  ]; })()"""
POSE = """(v) => { const R = __R(), W = R.world, S = R.S, p = R.player; S.freeCam = null; S.bench = true;
  if (v.lit && !W.place.keep.rite.done) { W.place.keep.rite.all(); W.place.keep.altar.setLit(1); }
  if (v.cam) { S.freeCam = { pos: v.cam, look: v.look }; p.pos.set(v.look[0], W.h(v.look[0], v.look[2]), v.look[2]); return; }
  p.pos.set(v.at[0], Math.max(W.h(v.at[0], v.at[1]), W.wlAt(v.at[0], v.at[1]) - 0.9), v.at[1]); p.yaw = v.yaw; S.camYaw = v.yaw; S.camPitch = v.pitch; S.camDist = v.dist; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1200, 'height': 720}); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'file://{ROOT}/play/region-heartisle.html#auto-{preset}')
    pg.wait_for_function('window.__R && window.__R().S.started', timeout=900000)
    for name, v in pg.evaluate(VIEWS):
        pg.evaluate(POSE, v); time.sleep(9 if v.get('lit') else 7)
        tris = pg.evaluate('() => __R().renderer.info.render.triangles')
        pg.screenshot(path=f'/tmp/_hk.png'); Image.open('/tmp/_hk.png').convert('RGB').save(os.path.join(OUT, f'heartisle-{name}.jpg'), quality=84)
        print(name, f'{tris:,} triangles drawn')
    print('errors', errs[:5]); b.close()
