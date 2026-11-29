# The whole journey: (after valley_board.py) the map with the travel choices, the flight on the map, and arriving at the
# stand-in Mirrormere page with the progress intact. Reads the link valley_board.py saved (left.txt).
import time, json, os, sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/shots/air/valley'
left = open(f'{OUT}/left.txt').read().strip()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 1100, 'height': 680}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    # a fresh browser: nothing in storage, so only the link carries the saves (the hardest case)
    url = left.replace('?travel=1', '?travel=1&stay=1')
    pg.goto(url); pg.wait_for_function("window.__travel && document.getElementById('load').hidden", timeout=900000); time.sleep(8)
    pg.screenshot(path=f'{OUT}/08-map-where-to.png', timeout=300000); print('shot 8: choosable', pg.evaluate('__travel.open'))
    pg.evaluate("__travel.pick('mirrormere')"); time.sleep(10); pg.screenshot(path=f'{OUT}/09-map-mirrormere-picked.png', timeout=300000); print('shot 9')
    pg.evaluate('__travel.fly()'); pg.wait_for_function('window.__flight && __flight.t > 0.45', timeout=600000)
    pg.screenshot(path=f'{OUT}/10-map-flight.png', timeout=300000); print('shot 10')
    pg.wait_for_function('window.__flight && __flight.done', timeout=600000); dest = pg.evaluate('__flight.url'); print('to', dest[:200])
    pg.close()
    # the stand-in page, in a second fresh browser (no shared storage at all: only the link)
    ctx2 = b.new_context(viewport={'width': 1100, 'height': 680}); pg = ctx2.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(dest.replace('airship-standin.html?', 'airship-standin.html?stay=1&')); pg.wait_for_function('window.__ready', timeout=600000)
    pg.evaluate('window.__dtMax=0.2')
    print('hash after taking the ticket:', repr(pg.evaluate('location.hash')))
    def gt(): return pg.evaluate('__AIR.t')
    t0 = gt()
    while gt() - t0 < 4: time.sleep(0.5)
    pg.evaluate('__AIR.freeze=true'); time.sleep(1.5); pg.screenshot(path=f'{OUT}/11-flying-in.png'); pg.evaluate('__AIR.freeze=false'); print('shot 11', pg.evaluate('__AIR.state'))
    pg.wait_for_function('__AIR.st.down', timeout=600000); t0 = gt()
    while gt() - t0 < 3.5: time.sleep(0.5)
    pg.evaluate('__AIR.freeze=true'); time.sleep(1.5); pg.screenshot(path=f'{OUT}/12-stepping-off.png'); pg.evaluate('__AIR.freeze=false'); print('shot 12')
    pg.wait_for_function("__AIR.state==='landed'", timeout=600000); time.sleep(4)
    pg.screenshot(path=f'{OUT}/13-arrived-progress.png'); print('shot 13')
    print('after', json.dumps(pg.evaluate('window.__NUMS')))
    print('errors', errs[:6]); b.close()
