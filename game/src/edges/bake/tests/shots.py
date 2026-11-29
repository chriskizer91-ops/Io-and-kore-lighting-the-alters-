# Pictures of a baked piece from the wall kit's viewer, saved as JPEG (at most 1280 wide) into
# game/src/edges/shots/models/.   python3 src/edges/bake/tests/shots.py <out name>=<viewer hash> ...
#   e.g.  python3 src/edges/bake/tests/shots.py rockface-close=piece-rockface-close?a=-1.9
# Headless Chrome with software drawing (slow): each page gets `WAIT` seconds before the picture.
import sys, os, time
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = 'file://' + os.path.normpath(os.path.join(HERE, '..', '..', 'kit-viewer.html')) + '#'
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'shots', 'models')); os.makedirs(OUT, exist_ok=True)
WAIT = float(os.environ.get('WAIT', '14')); SIZE = tuple(int(x) for x in os.environ.get('SIZE', '1280x800').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for job in sys.argv[1:]:
        name, h = job.split('=', 1)
        pg = b.new_page(viewport={'width': SIZE[0], 'height': SIZE[1]}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
        pg.goto(PAGE + h, timeout=180000, wait_until='commit'); time.sleep(WAIT)
        tmp = f'/tmp/_shot_{name}.png'; pg.screenshot(path=tmp)
        im = Image.open(tmp).convert('RGB')
        if im.size[0] > 1280: im = im.resize((1280, round(im.size[1] * 1280 / im.size[0])), Image.LANCZOS)
        im.save(os.path.join(OUT, name + '.jpg'), quality=88)
        print(name, pg.evaluate("document.getElementById('label').innerText").replace('\n', ' | ')[:300], errs[:4]); pg.close()
    b.close()
