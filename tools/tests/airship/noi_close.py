# Close pictures of Noi on the landing ground in the home valley, from several sides (the moon is low, so some sides
# are lit and some are dark): python3 noi_close.py OUTDIR
import time, sys, os, math
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/io-and-kore-lighting-the-alters-'; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 680}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + ROOT + '/play/airship-test.html?auto=laptop&stay=1'); pg.wait_for_function('window.__airReady', timeout=600000)
    pg.evaluate("()=>{ __G().S.dtMax=0.2; __AIR.arrive({ time: 0.5, say: false }); }"); pg.wait_for_function("__AIR.state==='landed'", timeout=900000)
    pg.evaluate("()=>{ const g=__G(), n=__AIR.noiSpot; g.player.pos.set(n.x-2.6, g.world.h(n.x-2.6,n.z+0.5), n.z+0.5); __AIR.noi.faceNow(n.x-2.6, n.z+0.5); }"); time.sleep(3)
    for k, a in enumerate([200, 250, 300, 340]):
        n = pg.evaluate('__AIR.noiSpot.toArray()'); r = 3.0; ang = math.radians(a)
        cam = [n[0] + math.sin(ang) * r, n[1] + 1.55, n[2] + math.cos(ang) * r]
        pg.evaluate('([c,l])=>{ __AIR.freeze=true; __G().S.building=true; const C=__G().camera; C.position.set(...c); C.lookAt(...l); C.updateMatrixWorld(); __AIR.draw(); }', [cam, [n[0], n[1] + 1.05, n[2]]])
        time.sleep(1.5); pg.screenshot(path=f'{OUT}/noi-{a}.png', timeout=300000); print('shot', a)
    print('errors', errs[:3]); b.close()
