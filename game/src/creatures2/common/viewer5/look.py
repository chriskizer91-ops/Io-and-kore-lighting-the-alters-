# Quick looks while building (slip creatures5): side on, three-quarter and front, freed by day, plus corrupted at night.
#   python3 look.py <key> [key...] [--move idle] [--t 1.0] [--out /tmp/c5/look]
import sys, os, time
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(__file__))
VIEW = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..', '..', 'play', 'creatures-creatures5.html'))
a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
keys = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))]
MOVE = opt('--move', 'idle'); TT = float(opt('--t', '1.0')); OUT = opt('--out', '/tmp/c5/look'); W, H = 640, 520
os.makedirs(OUT, exist_ok=True)
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'; font = ImageFont.truetype(F, 18) if os.path.exists(F) else ImageFont.load_default()
VIEWS = [('side', 1.5708, 0.08, 'free', 'day'), ('three-quarter', 0.75, 0.15, 'free', 'day'), ('front', 0.0, 0.1, 'free', 'day'), ('back', 3.6, 0.25, 'free', 'day'), ('corrupted', 0.95, 0.12, 'cursed', 'night'), ('close', 0.55, 0.12, 'free', 'day')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + VIEW + '#shot=1'); pg.wait_for_function('window.READY', timeout=300000)
    pg.add_style_tag(content='#top,#bottom,#msg{display:none!important}')
    for key in keys:
        info = pg.evaluate('k=>V.show(k)', key); time.sleep(0.3); paths = []; gnaw = pg.evaluate('k=>V.entry(k).kind', key) == 'gnaw'
        for name, yaw, pitch, look, light in VIEWS:
            if gnaw and name != 'close': look = 'cursed'
            if gnaw and name == 'close': look = 'free'
            pg.evaluate('l=>V.light(l)', light); pg.evaluate('l=>V.look(l)', look); pg.evaluate('a=>V.cam(a[0], a[1], a[2])', [yaw, pitch, 0.55 if name == 'close' else 0.95])
            pg.evaluate('a=>V.pose(a[0], a[1])', [MOVE, TT]); pg.evaluate('l=>V.look(l)', look); pg.evaluate('()=>V.render()')
            f = f'{OUT}/{key}_{name}.png'; pg.screenshot(path=f); paths.append((f, name))
        S = Image.new('RGB', (W * 3, H * 2 + 30), (13, 8, 22)); d = ImageDraw.Draw(S)
        d.text((8, 4), f"{info['name']}: {round(info.get('tris', 0)):,} triangles, {info.get('height', 0):.2f} m, {info.get('kb', 0) / 1024:.2f} MB  ({MOVE} {TT}s)", fill=(240, 201, 122), font=font)
        for i, (f, name) in enumerate(paths): S.paste(Image.open(f).convert('RGB'), ((i % 3) * W, 30 + (i // 3) * H)); d.text(((i % 3) * W + 8, 30 + (i // 3) * H + H - 24), name, fill=(239, 230, 247), font=font)
        S.save(f'{OUT}/{key}.jpg', quality=85); print(key, info)
    print('errors:', errs[:6])
    b.close()
