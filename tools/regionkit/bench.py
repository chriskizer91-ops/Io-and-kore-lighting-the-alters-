# Measures a region beside the home valley, on all three settings, in headless Chrome (software graphics: the frame
# rates are slow and only good for comparing the two; the triangle counts are real).
#   python3 tools/regionkit/bench.py mirrormere            -> tools/regionkit/out/<id>.bench.json
#   python3 tools/regionkit/bench.py mirrormere --no-valley
import json, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rid = sys.argv[1] if len(sys.argv) > 1 else 'mirrormere'; valley = '--no-valley' not in sys.argv
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
OUTF = os.path.join(ROOT, 'tools', 'regionkit', 'out', rid + '.bench.json')
out = {'region': {}, 'valley': {}}
if not valley and os.path.exists(OUTF): out['valley'] = json.load(open(OUTF)).get('valley', {})   # keep the valley's last run
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    for q in ['phone', 'laptop', 'ultra']:
        pg = b.new_page(viewport={'width': 1000, 'height': 640}); errs = []
        pg.on('pageerror', lambda x: errs.append(str(x)))
        t0 = time.time()
        pg.goto(f'file://{ROOT}/play/region-{rid}.html#bench-{q}')
        pg.wait_for_function('window.__R && window.__R().S.started', timeout=900000, polling=500)
        wall = round(time.time() - t0, 1)                       # measured the same way as the valley's below
        pg.wait_for_function('window.__bench', timeout=900000, polling=2000)
        r = pg.evaluate('window.__bench'); r['errors'] = errs[:3]; r['load'] = wall; out['region'][q] = r
        print(rid, q, 'load', r['load'], 's, whole', round(r['whole'] / 1e6), 'M, loaded', round(r['loaded'] / 1e6, 1), 'M,', [(w['name'], w['fps'], round(w['drawn'] / 1e6, 2)) for w in r['rows']], errs[:2], flush=True)
        pg.close()
    if valley:
        for q in ['phone', 'laptop', 'ultra']:
            pg = b.new_page(viewport={'width': 1000, 'height': 640}); errs = []
            pg.on('pageerror', lambda x: errs.append(str(x)))
            t0 = time.time()
            pg.goto(f'file://{ROOT}/play/eleven-altars.html#bench-{q}')
            pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000, polling=500)
            load = round(time.time() - t0, 1)
            pg.wait_for_function('window.__benchText', timeout=900000, polling=2000)
            txt = pg.evaluate('window.__benchText'); whole = pg.evaluate('__G().world.stats.world')
            out['valley'][q] = {'load': load, 'text': txt, 'whole': whole, 'errors': errs[:3]}
            print('valley', q, 'load', load, 's', txt, flush=True)
            pg.close()
    b.close()
json.dump(out, open(OUTF, 'w'), indent=1)
