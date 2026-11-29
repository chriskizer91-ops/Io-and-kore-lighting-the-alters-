# Viewer pictures of the altars (play/altars-test.html#look): each kind, night and day, close and far, with the
# numbers panel (triangles drawn, the detailed model's size, the data's size in the game file).
#   python3 tools/tests/altars/viewer_shots.py [out folder]
import sys, time, os
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PAGE = 'file://' + ROOT + '/play/altars-test.html'
OUT = (sys.argv[1:] or ['/home/claude/shots/look'])[0]; os.makedirs(OUT, exist_ok=True)
VIEWS = [('lesser_night_close', 'kind=lesser'), ('lesser_night_far', 'kind=lesser&far'), ('lesser_day_close', 'kind=lesser&day'), ('lesser_day_far', 'kind=lesser&day&far'),
         ('great_night_close', 'kind=great'), ('great_night_far', 'kind=great&far'), ('great_day_close', 'kind=great&day'), ('great_day_far', 'kind=great&day&far'),
         ('mirrormere_night_far', 'kind=great&region=mirrormere&far'), ('mirrormere_lesser_night', 'kind=lesser&region=mirrormere'),
         ('frostcrown_day_far', 'kind=great&region=frostcrown&day&far'), ('redmesas_night_far', 'kind=great&region=redmesas&far'),
         ('greatest_night_far', 'kind=greatest&far'), ('greatest_day_far', 'kind=greatest&day&far')]
only = os.environ.get('ONLY')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for name, h in VIEWS:
        if only and only not in name: continue
        pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(PAGE + '#look&' + h); pg.wait_for_function('window.__ready', timeout=300000)
        f0 = pg.evaluate('__T.frames')
        while pg.evaluate('__T.frames') < f0 + 4: time.sleep(0.3)
        time.sleep(1); pg.screenshot(path=f'{OUT}/{name}.png'); print(name, pg.evaluate("document.querySelector('#nums').innerText.replace(/\\n/g, ' | ')"), errs[:3], flush=True); pg.close()
    b.close()
