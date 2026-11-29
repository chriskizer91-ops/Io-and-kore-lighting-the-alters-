# Pictures of the wall kit: all pieces, each piece, and each place's wall on a sample region.
import time, sys
from playwright.sync_api import sync_playwright
PAGE = 'file:///home/claude/io-and-kore-lighting-the-alters-/game/src/edges/kit-viewer.html#'
OUT = '/home/claude/shots/edges/kit'
import os; os.makedirs(OUT, exist_ok=True)
modes = sys.argv[1:] or ['pieces']
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for m in modes:
        pg = b.new_page(viewport={'width': 1100, 'height': 700}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.goto(PAGE + m, timeout=180000, wait_until='commit'); time.sleep(12); pg.screenshot(path=f'{OUT}/{m}.png')
        print(m, 'tris', pg.evaluate('window.__tris ? __tris() : 0'), pg.evaluate("document.getElementById('label').innerText").replace('\n', ' | ')[:300], errs[:3]); pg.close()
    b.close()
