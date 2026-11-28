# Quick look at a region test page in headless Chrome (software graphics: slow frames, real triangle counts).
#   python3 tools/regionkit/look.py mirrormere laptop [out_dir]
# Loads the page, reports load time and errors, takes a picture at the spawn, prints the land checks.
import json, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rid = sys.argv[1] if len(sys.argv) > 1 else 'mirrormere'; preset = sys.argv[2] if len(sys.argv) > 2 else 'laptop'
OUT = sys.argv[3] if len(sys.argv) > 3 else '/tmp/rk/shots'; os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1000, 'height': 620}); errs = []
    pg.on('pageerror', lambda x: errs.append(str(x))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    t0 = time.time()
    pg.goto(f'file://{ROOT}/play/region-{rid}.html#auto-{preset}')
    pg.wait_for_function('window.__R && window.__R().S.started', timeout=600000)
    print('load', round(time.time() - t0, 1), 's (page says', pg.evaluate('__R().S.loadSeconds.toFixed(1)'), 's)')
    time.sleep(6)
    pg.screenshot(path=f'{OUT}/{rid}-{preset}-spawn.png')
    print(json.dumps(pg.evaluate("(()=>{const w=__R().world;return {size:w.SIZE,N:w.N,stats:w.stats,spawn:w.SPAWN,middle:w.middle,deep:w.deep,check:w.measure()}})()"), indent=1))
    print('errors', errs[:5])
    b.close()
