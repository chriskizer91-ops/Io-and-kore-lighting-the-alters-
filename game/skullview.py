# Clay pictures of the altar skull's source model. usage: python3 skullview.py out.png '<build opts json>' '<json list of views>' [w h]
import sys, json, time, io, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]; bopts = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}; views = json.loads(sys.argv[3]) if len(sys.argv) > 3 else None
W = int(sys.argv[4]) if len(sys.argv) > 4 else 560; H = int(sys.argv[5]) if len(sys.argv) > 5 else 560
if views is None:
    views = [{'yaw': 0, 'pitch': 0.15}, {'yaw': 0.75, 'pitch': 0.25}, {'yaw': 1.5708}, {'yaw': 0, 'pitch': 1.5707}, {'yaw': 0, 'pitch': -1.5707}, {'yaw': 2.5, 'pitch': 0.3}, {'yaw': 0.35, 'pitch': 0.9}, {'yaw': 0.9, 'pitch': 0.1, 'dist': 1.6, 'target': [0.08, 0.0, 0.05]}]
subprocess.run(['node', 'buildtools.mjs', 'skullview'], check=True, cwd='/home/claude/unbinding')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); pg.set_default_timeout(600000)
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: ' + str(e)))
    pg.goto('file:///home/claude/unbinding/helper/skullview.html'); pg.wait_for_function('window.READY')
    print(pg.evaluate('(o)=>window.build(o)', bopts))
    ims = []
    for v in views:
        pg.evaluate('(o)=>window.view(o)', v); time.sleep(0.2)
        ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    cols = min(4, len(ims)); rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (W * cols, H * rows))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * W, (i // cols) * H))
    sheet.save(out)
    for l in logs[:12]: print(l[:500])
    b.close()
