# Quick studio pictures of the altars (no world). usage: python3 altarview.py out.png '<json list of view opts>' [w h cols]
import sys, json, time, io, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]; views = json.loads(sys.argv[2]); W = int(sys.argv[3]) if len(sys.argv) > 3 else 800; H = int(sys.argv[4]) if len(sys.argv) > 4 else 640; cols = int(sys.argv[5]) if len(sys.argv) > 5 else 3
subprocess.run(['node', 'buildtools.mjs', 'altarview'], check=True, cwd='/home/claude/unbinding')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); pg.set_default_timeout(300000)
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: ' + str(e)))
    pg.goto('file:///home/claude/unbinding/helper/altarview.html')
    t0 = time.time()
    while time.time() - t0 < 200 and not pg.evaluate('!!window.READY') and not logs: time.sleep(0.5)
    for l in logs[:12]: print(l[:700])
    if not pg.evaluate('!!window.READY'): b.close(); sys.exit(1)
    print(json.dumps(pg.evaluate('window.stats()')))
    ims = []
    for v in views:
        pg.evaluate('(o)=>window.view(o)', v); time.sleep(0.5)
        ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    cols = min(cols, len(ims)); rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (W * cols, H * rows))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * W, (i // cols) * H))
    sheet.save(out)
    for l in logs[:12]: print(l[:500])
    b.close()
