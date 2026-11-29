# Pictures of a piece's very detailed source model (tests/source.html), saved as JPEG into game/src/edges/shots/models/.
#   python3 src/edges/bake/tests/source_shots.py <out name>=<piece>?<options> ...
#   e.g.  python3 src/edges/bake/tests/source_shots.py rockface-source-clay=rockface?clay
import sys, os, time, threading, functools, http.server
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
OUT = os.path.normpath(os.path.join(HERE, '..', '..', 'shots', 'models')); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=GAME)); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for job in sys.argv[1:]:
        name, h = job.split('=', 1)
        pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        pg.goto(f'http://127.0.0.1:{port}/src/edges/bake/tests/source.html#{h}', timeout=300000)
        pg.wait_for_function('window.__done === true', timeout=600000, polling=1000); time.sleep(1)
        tmp = f'/tmp/_src_{name}.png'; pg.screenshot(path=tmp, timeout=300000)
        Image.open(tmp).convert('RGB').save(os.path.join(OUT, name + '.jpg'), quality=88)
        print(name, pg.evaluate("document.getElementById('label').innerText").replace('\n', ' | '), errs[:3]); pg.close()
    b.close()
srv.shutdown()
