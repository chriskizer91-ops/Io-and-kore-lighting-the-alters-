# Views for checking: python3 look.py <name> <angle deg> <radius or 'crest'> <lift m> <yaw offset deg> <pitch> [farland on/off]
import time, sys, math
from playwright.sync_api import sync_playwright
PAGE = 'file:///home/claude/io-and-kore-lighting-the-alters-/play/edges-test.html#auto-laptop'
OUT = '/home/claude/shots/edges'
views = [v.split(',') for v in sys.argv[1:]]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 760}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(PAGE); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000)
    for v in views:
        name, ang, rad, lift, yo, pitch, dist = v[:7]; js = v[7] if len(v) > 7 else ''
        info = pg.evaluate(f"""()=>{{const g=__G(), a={ang}*Math.PI/180; let r={rad};
          if (r<0) {{ let best=0, bh=-1e9; for (let q=820; q<1000; q+=2) {{ const h=g.world.h(Math.cos(a)*q, Math.sin(a)*q); if (h>bh) {{bh=h; best=q;}} }} r=best; }}
          const x=Math.cos(a)*r, z=Math.sin(a)*r; const p=g.player; p.pos.set(x,0,z); const gy=Math.max(g.world.h(x,z), __E.groundAt(x,z));
          p.pos.y=gy+{lift}; if ({lift}>0.5) {{ p.ground=false; p.soar=true; p.vy=0; }} else {{ p.ground=true; p.soar=false; }}
          const la=a+{yo}*Math.PI/180; g.S.camYaw=Math.atan2(Math.cos(la),Math.sin(la)); g.S.camPitch={pitch}; g.S.camDist={dist};
          g.S.hold={{x,z,y:p.pos.y,air:{lift}>0.5}};
          return {{r:Math.round(r), y:Math.round(p.pos.y), d:__E.region.dist(x,z).toFixed(3)}}; }}""")
        if js: pg.evaluate('()=>{' + js.replace(';;', ',') + '}')
        # hold her in place while the picture settles (the wind would push her)
        for k in range(14):
            pg.evaluate("()=>{const g=__G(), h=g.S.hold, p=g.player; p.pos.x=h.x; p.pos.z=h.z; if(h.air){p.pos.y=h.y; p.vy=0; p.soar=true; p.ground=false;}}"); time.sleep(0.5)
        pg.screenshot(path=f'{OUT}/{name}.png'); print(name, info)
    print('errors', errs[:5]); b.close()
