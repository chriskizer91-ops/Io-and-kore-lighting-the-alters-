# Proof pictures of the altar skull: source model (clay), in-game model (wire / clay + normal map / full).
# usage: python3 skullshots.py out.png '<json list of [mode, view]>' [w h cols]   mode: hi | wire | flat | clay | game | lit
import sys, json, time, io, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]; shots = json.loads(sys.argv[2]); W = int(sys.argv[3]) if len(sys.argv) > 3 else 640; H = int(sys.argv[4]) if len(sys.argv) > 4 else 640; cols = int(sys.argv[5]) if len(sys.argv) > 5 else 4
subprocess.run(['node', 'buildtools.mjs', 'skullview'], check=True, cwd='/home/claude/unbinding')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--js-flags=--max-old-space-size=6000'])
    pg = b.new_page(viewport={'width': W, 'height': H}); pg.set_default_timeout(600000)
    logs = []
    pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: ' + str(e)))
    pg.goto('file:///home/claude/unbinding/helper/skullview.html'); pg.wait_for_function('window.READY')
    ims = []; cur = None
    for mode, v in shots:
        if mode != cur:
            if mode == 'hi': print('source tris', pg.evaluate("window.showHi('file:///tmp/skullbake')"))
            else: pg.evaluate('([m,l])=>window.showLo(m,l)', ['game' if mode == 'lit' else mode, 1 if mode == 'lit' else 0])
            cur = mode
        pg.evaluate('(o)=>{ window.night(!!o.night); window.view(o); }', v); time.sleep(0.4)
        ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
    cols = min(cols, len(ims)); rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (W * cols, H * rows))
    for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * W, (i // cols) * H))
    sheet.save(out)
    for l in logs[:12]: print(l[:500])
    b.close()
