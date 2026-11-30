# Pictures of the region kits from their viewer page, saved as JPEG into game/src/kits/shots/.
#   python3 src/kits/shots.py <out name>=<viewer hash> ...     e.g.  reedbed=piece-reedbed  reedbed-clay=piece-reedbed-clay
# Headless Chrome with software drawing (slow): each page gets WAIT seconds before the picture.
import sys, os, time
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = 'file://' + os.path.join(HERE, 'kit-viewer.html') + '#'
OUT = os.path.join(HERE, 'shots'); os.makedirs(OUT, exist_ok=True)
WAIT = float(os.environ.get('WAIT', '12')); SIZE = tuple(int(x) for x in os.environ.get('SIZE', '1200x760').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for job in sys.argv[1:]:
        name, h = job.split('=', 1)
        pg = b.new_page(viewport={'width': SIZE[0], 'height': SIZE[1]}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(PAGE + h, timeout=180000, wait_until='commit'); time.sleep(WAIT)
        tmp = f'/tmp/_kshot_{name}.png'; pg.screenshot(path=tmp)
        Image.open(tmp).convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=86)
        print(name, pg.evaluate("document.getElementById('label').innerText").replace('\n', ' | ')[:300], errs[:3]); pg.close()
    b.close()
