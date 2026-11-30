# Pictures from the Heartisle's viewer (play/heartisle-viewer.html), in headless Chrome (software drawing).
#   python3 src/heartisle/tests/shots.py <out-name>=<viewer hash> ...   (from game/; pictures into src/heartisle/shots/)
#   e.g.  python3 src/heartisle/tests/shots.py curtain=piece-curtain curtain-clay=piece-curtain-clay
import os, sys, time
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = os.path.join(HERE, '..', 'shots'); os.makedirs(OUT, exist_ok=True)
W, H = 1280, 800
jobs = [a.split('=', 1) for a in sys.argv[1:] if '=' in a]
phone = '--phone' in sys.argv
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for name, h in jobs:
        pg = b.new_page(viewport={'width': 390, 'height': 844} if phone else {'width': W, 'height': H}, device_scale_factor=1); errs = []
        pg.on('pageerror', lambda x: errs.append(str(x))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.goto(f'file://{ROOT}/play/heartisle-viewer.html#{h}')
        pg.wait_for_function('window.__V && window.__V.ready', timeout=300000)
        time.sleep(float(os.environ.get('WAIT', '3')))
        pg.screenshot(path=os.path.join(OUT, name + '.jpg'), type='jpeg', quality=88)
        print(name, h, 'errors:', errs[:3], flush=True)
        pg.close()
    b.close()
