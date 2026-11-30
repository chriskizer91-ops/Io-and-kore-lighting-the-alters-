# Load a chapter page, report errors, the load time, the places found, and take a picture.
#   python3 load.py <page.html> <out-prefix> [preset] [query]
import sys, time, os, json
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; preset = sys.argv[3] if len(sys.argv) > 3 else 'laptop'; q = sys.argv[4] if len(sys.argv) > 4 else ''
os.makedirs(os.path.dirname(out), exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 1000, 'height': 640}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') and 'ReadPixels' not in m.text and 'GPU stall' not in m.text else None)
    t0 = time.time(); pg.goto('file://' + page + q + '#auto-' + preset)
    try: pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
    except Exception as e: print('NOT STARTED', e); pg.screenshot(path=out + '_fail.jpg', type='jpeg'); print('\n'.join(errs[:30])); sys.exit(1)
    print('load', round(time.time() - t0, 1), 's')
    info = pg.evaluate("""()=>{const g=__G(), c=g.ch; if(!c) return null; const S=c.S, r=o=>o&&{x:Math.round(o.x),z:Math.round(o.z)};
      return {spawn:r(S.spawn), landing:{...r(S.landing), yaw:+S.landing.yaw.toFixed(3)}, island:r(S.island), lodge:r(S.lodge), stones:r(S.stones), queen:r(S.queen), nest:r(S.nest), village:r(S.village), spring:r(S.spring), cairns:S.cairns.map(r), lesser:S.lesser.map(r), herds:S.herds.length, herons:S.herons.length, otters:S.otters.length, pike:S.pike.length, flies:S.flies.length, snarls:S.snarls.length, calm:S.calm.length,
        beasts:c.beasts.list.length, gnaw:c.gnaw.list.length, adapted:c.edges.adapted, tris:{world:g.world.stats.world}}}""")
    print(json.dumps(info))
    time.sleep(8)
    pg.screenshot(path=out + '_start.jpg', quality=82, type='jpeg')
    print('ERRORS', len(errs)); print('\n'.join(errs[:40]))
    b.close()
