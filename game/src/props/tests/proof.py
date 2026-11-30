# The bake, proved: for each prop, the source model (millions of triangles) as clay beside the game model wearing its
# bake as clay (normal map and occlusion only), from the same camera. Into game/src/props/shots/proof/.
#   python3 src/props/tests/proof.py <piece>=<camera: r=..&y=..&ty=..&a=..&cx=..&cz=..> [viewer id] ...
import sys, os, time, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..'))
OUT = os.path.join(ROOT, 'shots', 'proof'); os.makedirs(OUT, exist_ok=True)
subprocess.run(['node', '-e', """
const esbuild = require('esbuild'), fs = require('fs');
esbuild.build({ entryPoints: ['src/props/tests/source.js'], bundle: true, format: 'esm', write: false, target: 'es2022' }).then(r => {
  fs.writeFileSync('src/props/tests/source.html', '<!DOCTYPE html><html><head><meta charset=utf-8><style>html,body{margin:0;background:#14112a;color:#efe6f7;font:15px Georgia,serif}#label{position:fixed;left:12px;top:10px;text-shadow:0 1px 4px #000}#label b{color:#f0c97a;font-size:18px}</style></head><body><div id=label></div><script type=module>' + r.outputFiles[0].text.replace(/<\\/script/g, '<\\\\/script') + '</script></body></html>'); });
"""], check=True, cwd=os.path.join(ROOT, '..', '..'))
VIEW = 'file://' + os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'play', 'props-viewer.html')) + '#'
SRC = 'file://' + os.path.join(ROOT, 'tests', 'source.html') + '#'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
    for job in sys.argv[1:]:
        piece, cam = job.split('=', 1); vid = piece
        if '@' in piece: piece, vid = piece.split('@')
        pg = b.new_page(viewport={'width': 900, 'height': 900}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(SRC + piece + '?' + cam, timeout=600000); pg.wait_for_function('window.DONE', timeout=600000); time.sleep(0.5); pg.screenshot(path='/tmp/_src.png')
        lab1 = pg.evaluate("document.getElementById('label').innerText"); pg.close()
        pg = b.new_page(viewport={'width': 900, 'height': 900}); pg.goto(VIEW + vid + '-clay?ui=0&' + cam, timeout=300000); pg.wait_for_function('window.VIEWER', timeout=300000); pg.evaluate('window.VIEWER.ready'); time.sleep(2.5); pg.screenshot(path='/tmp/_lo.png')
        lab2 = pg.evaluate("document.getElementById('label').innerText"); pg.close()
        a, c = Image.open('/tmp/_src.png').convert('RGB'), Image.open('/tmp/_lo.png').convert('RGB')
        sh = Image.new('RGB', (1800, 900)); sh.paste(a, (0, 0)); sh.paste(c, (900, 0)); d = ImageDraw.Draw(sh); d.line([(900, 0), (900, 900)], fill='#f0c97a', width=2)
        sh.resize((1400, 700), Image.LANCZOS).save(os.path.join(OUT, piece + '_clay.jpg'), quality=86)
        print(piece, '|', lab1.replace('\n', ' '), '||', lab2.replace('\n', ' ')[:160], errs[:2])
    b.close()
