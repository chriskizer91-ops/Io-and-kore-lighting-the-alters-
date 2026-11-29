# Proof pictures of the bake: source model | game model plain | game model with the bake.  python3 clay.py key[:yaw[:fx,fy,fz,dist]] ...
import sys, os, base64, io, subprocess
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(__file__)); OUT = '/tmp/c2/clay'; os.makedirs(OUT, exist_ok=True)
subprocess.run(['node', '-e', f"""import('{os.path.join(ROOT, '..', '..', '..', 'node_modules', 'esbuild', 'lib', 'main.js')}').then(async m => {{ const r = await m.build({{ entryPoints: ['{ROOT}/clay.js'], bundle: true, format: 'iife', write: false, nodePaths: ['{os.path.join(ROOT, '..', '..', '..', 'node_modules')}'] }}); require('fs').writeFileSync('/tmp/c2/clay.html', '<html><body style=\"margin:0\"><script>' + r.outputFiles[0].text.replace(/<\\/script/g, '<\\\\/script') + '</script></body></html>'); }})"""], check=True)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'; font = ImageFont.truetype(F, 22) if os.path.exists(F) else ImageFont.load_default()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files', '--js-flags=--max-old-space-size=6000'])
    pg = b.new_page(viewport={'width': 600, 'height': 600}); pg.set_default_timeout(600000); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///tmp/c2/clay.html'); pg.wait_for_function('window.READY')
    for arg in sys.argv[1:]:
        k, *rest = arg.split(':'); yaw = float(rest[0]) if rest else 0.6; focus = [float(x) for x in rest[1].split(',')] if len(rest) > 1 else None
        fr = pg.evaluate('k=>load(k)', k); pg.wait_for_timeout(1500)
        ims = pg.evaluate('a=>view3(a[0], a[1])', [yaw, focus])
        ims = [Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))) for u in ims]
        S = Image.new('RGB', (1800, 640), (20, 14, 28)); d = ImageDraw.Draw(S)
        labels = [f"Source model: {fr['hiTris'] / 1e6:.1f} million triangles", f"Game model: {fr['loTris']:,} triangles", "Game model, wearing the bake"]
        for i, (im, lb) in enumerate(zip(ims, labels)): S.paste(im, (i * 600, 0)); d.text((i * 600 + 12, 606), lb, fill=(240, 201, 122), font=font)
        S.save(f'{OUT}/{k}_clay.jpg', quality=88); print(k, fr['hiTris'], fr['loTris'])
    print('errors', errs[:4]); b.close()
