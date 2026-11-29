import time, sys
from playwright.sync_api import sync_playwright
PAGE = 'file:///home/claude/io-and-kore-lighting-the-alters-/play/edges-test.html#auto-laptop'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 800, 'height': 500}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append(m.text))
    pg.goto(PAGE); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000)
    for js in sys.argv[1:]: print(pg.evaluate('()=>{' + js + '}'))
    print('console', errs[:10]); b.close()
