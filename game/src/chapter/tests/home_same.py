# The home valley before and after the chapter work: same pictures, same load time, no errors.
#   python3 home_same.py <page.html> <out-prefix> [preset]
# Loads the page three times on the setting, times start-to-playing, then takes the same three views.
import sys, time, os, json
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; preset = sys.argv[3] if len(sys.argv) > 3 else 'laptop'
os.makedirs(os.path.dirname(out), exist_ok=True)
VIEWS = [('spawn', None, 0.0, 0.28), ('lake', (180, -120), 2.3, 0.22), ('moonstair', (-260, 330), 4.0, 0.3)]
res = {'page': page, 'preset': preset, 'loads': [], 'errors': []}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for run in range(int(os.environ.get('RUNS', '2'))):
        ctx = b.new_context(viewport={'width': 1000, 'height': 640})
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ReadPixels' not in m.text and 'GPU stall' not in m.text else None)
        t0 = time.time(); pg.goto('file://' + page + '#auto-' + preset)
        pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
        res['loads'].append(round(time.time() - t0, 1))
        if run == 0:
            pg.evaluate("()=>{const g=__G(); g.S.dtMax=0.05;}")
            for name, at, yaw, pitch in VIEWS:
                pg.evaluate("""([at,yaw,pitch])=>{const g=__G(); if(at){ for(const w of [g.player,g.ally]){ w.pos.set(at[0]+(w===g.ally?-2:0),0,at[1]); w.pos.y=g.world.h(w.pos.x,w.pos.z);} } g.S.camYaw=yaw; g.S.camPitch=pitch; g.S.camDist=6.5;}""", [at, yaw, pitch])
                time.sleep(6)
                pg.screenshot(path=f'{out}_{name}.jpg', quality=82, type='jpeg')
            res['tris'] = pg.evaluate("()=>{const g=__G(); return {drawn: g.renderer.info.render.triangles, world: g.world.stats.world}}")
            res['title'] = pg.title()
        res['errors'] += errs
        ctx.close()
    b.close()
print(json.dumps(res))
open(out + '_result.json', 'w').write(json.dumps(res, indent=1))
