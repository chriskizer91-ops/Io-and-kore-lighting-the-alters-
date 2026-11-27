# In-game screenshots of the witches (night meadow, HUD hidden).
#   python3 witchshots.py [preset] [outdir] [which: all|quick]
import sys, time, json
from playwright.sync_api import sync_playwright
preset = sys.argv[1] if len(sys.argv) > 1 else 'laptop'
out = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/unbinding/ref/v3'
which = sys.argv[3] if len(sys.argv) > 3 else 'all'
X, Z = 12, -480
HOLD = """(o)=>{ const g=__G(); clearInterval(window._h); window._o=o;
  const f=()=>{ const g=__G(), o=window._o, p=g.player, a=g.ally; p.pos.x=%d+(o.px||0); p.pos.z=%d; p.pos.y=g.world.h(p.pos.x,p.pos.z); p.yaw=o.yaw||0; p.speed=0; p.faint=0;
    p.m.root.visible=true; a.m.root.visible=!!o.both; a.faint=999; if(o.both){ a.pos.x=%d+o.ax; a.pos.z=%d+(o.az||0); a.pos.y=g.world.h(a.pos.x,a.pos.z); a.m.root.position.copy(a.pos); a.m.root.rotation.y=o.ayaw||0; } else { a.pos.x=%d+40; a.pos.z=%d+40; }
    g.S.camYaw=o.camYaw; g.S.camPitch=o.pitch; g.S.camDist=o.dist; };
  f(); window._h=setInterval(f,4); }""" % (X, Z, X, Z, X, Z)
shots = [
  ('io_front', dict(kind='io', camYaw=3.14159, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('io_side', dict(kind='io', camYaw=1.5708, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('io_back', dict(kind='io', camYaw=0, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('kore_front', dict(kind='kore', camYaw=3.14159, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('kore_side', dict(kind='kore', camYaw=1.5708, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('kore_back', dict(kind='kore', camYaw=0, pitch=0.04, dist=2.35, crop=(0, 230, 720, 960))),
  ('both_in_meadow', dict(kind='io', camYaw=3.14159, pitch=0.06, dist=3.1, both=True, px=0, ax=1.3, az=0.0, yaw=0.15, ayaw=-0.15, w=1540, h=853, crop=(260, 0, 1540, 853))),
  ('ingame_play_camera', dict(kind='io', camYaw=0.0, pitch=0.28, dist=6.5, both=True, ax=-1.6, az=-0.8, w=1280, h=720)),
]
if which == 'quick': shots = [shots[0], shots[2], shots[3], shots[7]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 720, 'height': 960})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: ' + str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-' + preset)
    t0 = time.time(); pg.wait_for_function('window.__G && window.__G().S.started', timeout=400000); print('load s', round(time.time() - t0, 1))
    pg.evaluate("document.querySelector('#hud').style.display='none'; const t=document.querySelector('#toast'); if(t) t.style.display='none'")
    cur = 'io'
    for name, o in shots:
        pg.set_viewport_size({'width': o.get('w', 720), 'height': o.get('h', 960)})
        if o['kind'] != cur: pg.evaluate('__G().swap()'); cur = o['kind']
        pg.evaluate(HOLD, o); time.sleep(6 if preset == 'phone' else 9)
        pg.screenshot(path=f'{out}/{name}.png'); print(name)
        if 'crop' in o:
            from PIL import Image
            Image.open(f'{out}/{name}.png').crop(o['crop']).save(f'{out}/{name}.png')
    info = pg.evaluate('''(()=>{const g=__G(); const r={}; for (const w of [g.player,g.ally]) { let meshes=0, tris=0; w.m.root.traverse(o=>{ if(o.isMesh){ meshes++; tris+=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3; } }); r[w.kind]={meshes,tris,reported:w.m.tris}; } r.calls=g.renderer.info.render.calls; r.frameTris=g.renderer.info.render.triangles; r.fps=g.fps; return r;})()''')
    print(json.dumps(info))
    print('console/page errors:', logs[:10])
    b.close()
