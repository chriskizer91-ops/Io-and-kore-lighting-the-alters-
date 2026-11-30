# Pictures of the standing stones' viewer page: python3 viewer_shots.py <stones-viewer.html> <out dir>
import sys, os, time
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
VIEWS = [('all', 'all?a=0.35'), ('all_game_light', 'all?game&a=0.6'), ('close', 'close'), ('close_turned', 'close?turn=2&a=-0.3'), ('lit', 'lit?turn=2&game'), ('clay', 'clay?a=0.4'), ('maps', 'maps')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for name, h in VIEWS:
        pg = b.new_page(viewport={'width': 1100, 'height': 700}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + page + '#' + h); pg.wait_for_function('window.__ready', timeout=300000); time.sleep(4)
        pg.screenshot(path=f'{out}/{name}.jpg', quality=88, type='jpeg'); print(name, 'errors', errs[:3]); pg.close()
    b.close()
