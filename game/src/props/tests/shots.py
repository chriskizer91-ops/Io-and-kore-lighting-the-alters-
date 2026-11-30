# Pictures from the props viewer, saved as JPEG into game/src/props/shots/ (or $OUT).
#   python3 src/props/tests/shots.py <out name>=<viewer hash> ...     e.g.  trunk=trunk_rings?pose=scrambled
# Headless Chrome with software drawing (slow): each page waits until the maps are loaded, then WAIT more seconds.
import sys, os, time
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = 'file://' + os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', 'play', 'props-viewer.html')) + '#'
OUT = os.environ.get('OUT') or os.path.normpath(os.path.join(HERE, '..', 'shots')); os.makedirs(OUT, exist_ok=True)
WAIT = float(os.environ.get('WAIT', '3')); SIZE = tuple(int(x) for x in os.environ.get('SIZE', '1280x800').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for job in sys.argv[1:]:
        name, h = job.split('=', 1)
        mobile = 'phone' in name
        ctx = b.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': SIZE[0], 'height': SIZE[1]}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
        pg.goto(PAGE + h, timeout=300000, wait_until='load'); pg.wait_for_function('window.VIEWER', timeout=300000)
        pg.evaluate('window.VIEWER.ready'); pg.wait_for_function('window.VIEWER.held', timeout=120000); time.sleep(WAIT)
        tmp = f'/tmp/_shot_{name}.png'; pg.screenshot(path=tmp)
        im = Image.open(tmp).convert('RGB')
        if im.size[0] > 1280 and not mobile: im = im.resize((1280, round(im.size[1] * 1280 / im.size[0])), Image.LANCZOS)
        im.save(os.path.join(OUT, name + '.jpg'), quality=88)
        print(name, pg.evaluate("document.getElementById('label').innerText").replace('\n', ' | ')[:300], errs[:4]); ctx.close()
    b.close()
