# Studio screenshots of the witches. usage: python3 view.py out.png '<json list of view() option objects>' [width height] [light]
import sys, json, time
from playwright.sync_api import sync_playwright
from PIL import Image
import io as _io
out = sys.argv[1]; views = json.loads(sys.argv[2]); W = int(sys.argv[3]) if len(sys.argv) > 3 else 520; H = int(sys.argv[4]) if len(sys.argv) > 4 else 900
light = sys.argv[5] if len(sys.argv) > 5 else 'studio'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: ' + str(e)))
    pg.goto('file:///home/claude/unbinding/helper/viewer.html#light=' + light)
    t0 = time.time()
    while time.time() - t0 < 240:
        if pg.evaluate('!!window.READY'): break
        if any(l.startswith('PAGEERR') for l in logs): break
        time.sleep(0.5)
    if not pg.evaluate('!!window.READY'):
        for l in logs[:12]: print(l[:600])
        b.close(); sys.exit(1)
    print('ready s', round(time.time() - t0, 1))
    print(json.dumps(pg.evaluate('window.stats()')))
    ims = []
    for v in views:
        r = pg.evaluate('(o)=>window.view(o)', v); time.sleep(0.3)
        ims.append(Image.open(_io.BytesIO(pg.screenshot())).convert('RGB')); print(r)
    sheet = Image.new('RGB', (W * len(ims), H))
    for i, im in enumerate(ims): sheet.paste(im, (i * W, 0))
    sheet.save(out)
    for l in logs[:12]: print(l[:400])
    b.close()
