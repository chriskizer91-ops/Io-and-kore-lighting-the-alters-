# Screenshots of the airship's models in the viewer page: python3 view_shots.py OUTDIR [model:yaw:pitch:dist:move ...]
import sys, time, os
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); PAGE = os.path.abspath(HERE + '/../../../../play/airship-viewer.html')
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 900, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    for spec in sys.argv[2:]:
        model, yaw, pitch, dist, move, night, ly = (spec.split(':') + ['', '', '', '', '', '', ''])[:7]
        pg.goto(f'file://{PAGE}?model={model}&yaw={yaw}&pitch={pitch}&dist={dist}&move={move}&night={night}&ly={ly}'); pg.wait_for_function('window.__ready', timeout=200000)
        time.sleep(4 if not move else 1.6); name = spec.replace(':', '_').replace('.', 'p'); pg.screenshot(path=f'{out}/{name}.png'); print('shot', name, pg.evaluate("document.querySelector('#info').textContent"))
    print('errors', errs[:5]); b.close()
