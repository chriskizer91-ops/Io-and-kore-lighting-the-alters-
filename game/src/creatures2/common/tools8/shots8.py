# Pictures from this slip's viewer (play/creatures-creatures8.html), a copy of tools/shots.py with its own views:
# headless Chrome, software graphics: slow, so poses are stepped in game time.
#   python3 shots.py <key> [key...] [--set close|moves|both] [--out DIR] [--w 900 --h 700]
# close: corrupted and freed, day and night, close up.  moves: every move at a telling moment.
import sys, os, time, json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(__file__))
VIEW = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..', '..', 'play', 'creatures-creatures8.html'))
a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
keys = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))]
SET = opt('--set', 'both'); OUT = opt('--out', '/tmp/c8/shots'); W = int(opt('--w', 900)); H = int(opt('--h', 700))
os.makedirs(OUT, exist_ok=True)
MOMENT = {'free': 1.2, 'idle': 1.0, 'walk': 0.55, 'run': 0.3, 'attack': 0.5, 'flinch': 0.12, 'calmed': 1.25, 'thanks': 1.4, 'wild': 3.7, 'cutloose': 1.4, 'rise': 1.6, 'toll': 0.9, 'pull': 1.4, 'hum': 1.0, 'spirit': 1.3, 'rattle': 1.0, 'sound': 1.4, 'flash': 0.6, 'glint': 0.9, 'gnaw': 1.4, 'turn': 1.6, 'flare': 0.6, 'breath': 1.6, 'shake': 1.1, 'trample': 1.8, 'shell': 1.4, 'breach': 1.3, 'freeze': 1.2, 'sting': 0.55, 'stall': 1.4, 'dart': 0.4, 'sun': 2.0}
MOVE_LABEL = {'idle': 'Stand', 'walk': 'Walk', 'run': 'Run', 'attack': 'Attack', 'flinch': 'Flinch', 'calmed': 'Calmed', 'thanks': 'Thank-you', 'wild': 'Wild life', 'cutloose': 'Cut loose', 'rise': 'Rise', 'spirit': 'Called'}
def font(sz):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf', '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
def sheet(paths, labels, cols, out, title):
    ims = [Image.open(p).convert('RGB') for p in paths]; w, h = ims[0].size; tw = 34
    rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (cols * w, rows * h + tw), (13, 8, 22)); d = ImageDraw.Draw(S)
    d.text((10, 6), title, fill=(240, 201, 122), font=font(22))
    for i, (im, lb) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * w, (i // cols) * h + tw; S.paste(im, (x, y)); d.rectangle([x, y + h - 30, x + w, y + h], fill=(13, 8, 22)); d.text((x + 10, y + h - 27), lb, fill=(239, 230, 247), font=font(19))
    S.save(out, quality=88); return out
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + VIEW + '#shot=1'); pg.wait_for_function('window.READY', timeout=300000)
    pg.add_style_tag(content='#top,#bottom,#msg{display:none!important}')
    allinfo = {}
    for key in keys:
        info = pg.evaluate('k=>V.show(k)', key); allinfo[key] = info; e = [x for x in pg.evaluate('V.list()') if x['key'] == key][0]
        time.sleep(0.5); made = []; shotAt = pg.evaluate('k => V.entry(k).shot || {}', key)
        if SET in ('close', 'both'):
            paths, labels = [], []
            for (light, look, view, yaw) in (('night', 'cursed', 'side on', 1.5708), ('night', 'cursed', 'three-quarter', 0.85), ('day', 'free', 'side on', 1.5708), ('day', 'free', 'three-quarter', 0.85)):
                pg.evaluate('l=>V.light(l)', light); pg.evaluate('l=>V.look(l)', look); pg.evaluate('a=>V.cam(a[0], 0.1, a[1])', [yaw, float(opt('--k', 0.9))])
                pg.evaluate('a=>V.pose(a[0], a[1])', ['idle', 1.0]); pg.evaluate('l=>V.look(l)', look); pg.evaluate('()=>V.render()'); time.sleep(0.2)
                f = f'{OUT}/{key}_{light}_{look}_{"side" if yaw > 1.5 else "tq"}.png'; pg.screenshot(path=f); paths.append(f); labels.append(f"{e['look'][0] if look == 'cursed' else e['look'][1]} · {view} · {light}")
            made.append(sheet(paths, labels, 2, f'{OUT}/{key}_close.jpg', f"{info['name']}: " + (f"{e['look'][0].replace('Corrupted', 'corrupted').replace('The Gnaw', 'the Gnaw')} (night) and {e['look'][1].lower()} (day)" if e['look'][0] != e['look'][1] else f"{e['look'][0]}, night and day") + ", side on and three-quarter"))
        if SET in ('moves', 'both'):
            paths, labels = [], []
            pg.evaluate('()=>V.light("night")')
            for m in e['moves']:
                look = 'free' if m in ('thanks', 'wild') else 'cursed'
                pg.evaluate('l=>V.look(l)', look); pg.evaluate('a=>V.cam(1.25, 0.12, a)', float(opt('--mk', 1.0)))
                pg.evaluate('a=>V.pose(a[0], a[1])', [m, shotAt.get(m, MOMENT.get(m, 1.0))]); time.sleep(0.15)
                f = f'{OUT}/{key}_move_{m}.png'; pg.screenshot(path=f); paths.append(f); labels.append(e['names'].get(m) or MOVE_LABEL.get(m, m))
            made.append(sheet(paths, labels, 4, f'{OUT}/{key}_moves.jpg', f"{info['name']}: every move"))
        print(key, json.dumps(info), made)
    print('errors:', errs[:8])
    json.dump(allinfo, open(f'{OUT}/info.json', 'w'), indent=1)
    b.close()
