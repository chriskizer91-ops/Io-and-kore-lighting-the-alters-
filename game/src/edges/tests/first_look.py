# First look: the test page loads, the edge is there, a view from the rim out to sea.
import time, sys, json
from playwright.sync_api import sync_playwright
PAGE = 'file:///home/claude/io-and-kore-lighting-the-alters-/play/edges-test.html#auto-' + (sys.argv[1] if len(sys.argv) > 1 else 'laptop')
OUT = '/home/claude/shots/edges'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 760}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    t0 = time.time(); pg.goto(PAGE); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000); print('up in', round(time.time() - t0), 's')
    print('numbers', pg.evaluate('JSON.stringify(__E.numbers())'))
    # stand on the rim's crest at the north-east, looking out (north-east is +x, +z)
    pg.evaluate("""()=>{const g=__G(); const a=Math.PI/4; const r=930; g.player.pos.set(Math.cos(a)*r,0,Math.sin(a)*r); g.player.pos.y=g.world.h(g.player.pos.x,g.player.pos.z);
      g.S.camYaw=Math.atan2(Math.cos(a),Math.sin(a)); g.S.camPitch=0.12; g.S.camDist=7;}""")
    time.sleep(8); pg.screenshot(path=OUT + '/a_rim_ne.png')
    print('state', pg.evaluate("JSON.stringify({d:__E.state.d, fog:__G().U.uFogDensity.value, y:__G().player.pos.y})"))
    print('errors', [e for e in errs if 'ReadPixels' not in e][:8]); b.close()
