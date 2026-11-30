# Load the Heartwood's chapter page, report errors, the load time, the places found, and take a picture.
#   python3 load.py <page.html> <out-prefix> [preset] [query]
import sys, time, os, json
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; preset = sys.argv[3] if len(sys.argv) > 3 else 'laptop'; q = sys.argv[4] if len(sys.argv) > 4 else ''
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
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
      return {spawn:r(S.spawn), landing:{...r(S.landing), yaw:+S.landing.yaw.toFixed(3)}, knell:r(S.knell), ring:S.ring, arch:{...r(S.arch), foot:r(S.arch.foot), a:+S.arch.a.toFixed(2)}, great:r(S.great), oak:r(S.oak), rings:r(S.rings), gate:r(S.gate), hollow:r(S.hollow), bridge:S.bridge&&{a:r(S.bridge.a), b:r(S.bridge.b)},
        trees:S.trees.map(t=>({id:t.id,...r(t)})), lesser:S.lesser.map(r), herds:S.herds.length, owls:S.owls.length, badgers:S.badgers.length, boars:S.boars.length, martens:S.martens.length, sapwights:S.sapwights.length, snarls:S.snarls.length, wardens:S.wardens.length, calm:S.calm.length,
        beasts:c.beasts.list.length, gnaw:c.gnaw.list.length, tris:{world:g.world.stats.world, ring:c.ring.tris, marks:c.marks.tris, wall:g.world.stats.wall}}}""")
    print(json.dumps(info))
    time.sleep(8)
    pg.screenshot(path=out + '_start.jpg', quality=82, type='jpeg')
    print('drawn', pg.evaluate('__G().renderer.info.render.triangles'))
    print('ERRORS', len(errs)); print('\n'.join(errs[:40]))
    b.close()
