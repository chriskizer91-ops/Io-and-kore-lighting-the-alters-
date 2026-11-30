# The report's pictures (slip creatures5): one sheet per creature from play/creatures-creatures5.html.
# Top row: corrupted (the Gnaw) side on and three-quarter at night, freed (cut loose) side on and three-quarter by day.
# Below: a strip of every move at a telling moment (corrupted at night, the thank-you and wild life freed).
#   python3 sheets5.py [key ...] [--out DIR]      (no keys: every creature of the three places)
import sys, os, time, json
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(__file__))
VIEW = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..', '..', 'play', 'creatures-creatures5.html'))
a = sys.argv[1:]; opt = lambda k, d: a[a.index(k) + 1] if k in a else d
keys = [x for i, x in enumerate(a) if not x.startswith('--') and (i == 0 or not a[i - 1].startswith('--'))]
OUT = opt('--out', '/tmp/c5/sheets'); RAW = '/tmp/c5/raw'; os.makedirs(OUT, exist_ok=True); os.makedirs(RAW, exist_ok=True)
W, H = 720, 560
MOMENT = {'idle': 1.0, 'walk': 0.55, 'run': 0.3, 'attack': 0.55, 'flinch': 0.12, 'calmed': 1.25, 'thanks': 1.4, 'wild': 3.7, 'cutloose': 1.6, 'fade': 1.4, 'still': 1.3, 'reap': 1.3, 'sweep': 1.5, 'drag': 0.9}
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'
def font(sz): return ImageFont.truetype(F, sz) if os.path.exists(F) else ImageFont.load_default()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + VIEW + '#shot=1'); pg.wait_for_function('window.READY', timeout=300000)
    pg.add_style_tag(content='#top,#bottom,#msg{display:none!important}')
    L = {e['key']: e for e in pg.evaluate('V.list()')}
    if not keys: keys = list(L)
    allinfo = {}
    for key in keys:
        e0 = len(errs); t0 = time.time()
        info = pg.evaluate('k=>V.show(k)', key); ent = pg.evaluate('k=>{const e=V.entry(k);return {kind:e.kind,names:e.names||{},look:e.lookNames||["Corrupted","Freed"]}}', key); time.sleep(0.3)
        tiles = []
        for look, light in (('cursed', 'night'), ('free', 'day')):
            for view, yaw in (('side on', 1.5708), ('three-quarter', 0.75)):
                pg.evaluate('l=>V.light(l)', light); pg.evaluate('l=>V.look(l)', look); pg.evaluate('a=>V.cam(a[0], a[1], a[2])', [yaw, 0.12, 0.95])
                pg.evaluate('a=>V.pose(a[0], a[1])', ['idle', 1.0]); pg.evaluate('l=>V.look(l)', look); pg.evaluate('()=>V.render()')
                f = f'{RAW}/{key}_{look}_{view.replace(" ", "")}.png'; pg.screenshot(path=f); tiles.append((f, f"{ent['look'][0] if look == 'cursed' else ent['look'][1]} · {view}"))
        moves = L[key]['moves']; mt = []
        pg.evaluate('()=>V.light("night")')
        for m in moves:
            look = 'free' if m in ('thanks', 'wild') else 'cursed'
            pg.evaluate('l=>V.look(l)', look); pg.evaluate('()=>V.cam(1.25, 0.12, 1.0)')
            pg.evaluate('a=>V.pose(a[0], a[1])', [m, MOMENT.get(m, 1.0)])
            f = f'{RAW}/{key}_move_{m}.png'; pg.screenshot(path=f); mt.append((f, ent['names'].get(m) or {'idle': 'Stand', 'walk': 'Walk', 'run': 'Run', 'attack': 'Attack', 'flinch': 'Flinch', 'calmed': 'Calmed', 'thanks': 'Thank-you', 'wild': 'Wild life', 'cutloose': 'Cut loose', 'fade': 'Fade', 'still': 'Stand still', 'reap': 'Reap', 'sweep': 'Sweep', 'drag': 'Drag'}.get(m, m)))
        # the sheet: four tiles across, then the moves, eight across
        tw, th = 480, int(480 * H / W); mw = 1920 // 8; mh = int(mw * H / W); rows = (len(mt) + 7) // 8
        S = Image.new('RGB', (1920, 46 + th + 26 + rows * (mh + 22) + 4), (13, 8, 22)); d = ImageDraw.Draw(S)
        tri = f"{round(info.get('tris', 0)):,} triangles" + (f", baked from {info['hiTris'] / 1e6:.1f} million" if info.get('hiTris') else '')
        d.text((14, 10), f"{info['name']}  ·  {tri}  ·  {(info.get('kb', 0) / 1024):.2f} MB", fill=(240, 201, 122), font=font(24))
        for i, (f, lb) in enumerate(tiles): S.paste(Image.open(f).convert('RGB').resize((tw, th)), (i * tw, 46)); d.text((i * tw + 8, 46 + th + 3), lb, fill=(239, 230, 247), font=font(17))
        y0 = 46 + th + 26
        for j, (f, lb) in enumerate(mt): x, y = (j % 8) * mw, y0 + (j // 8) * (mh + 22); S.paste(Image.open(f).convert('RGB').resize((mw, mh)), (x, y)); d.text((x + 6, y + mh + 2), lb, fill=(191, 176, 207), font=font(15))
        S.save(f'{OUT}/{key}.jpg', quality=78, optimize=True)
        allinfo[key] = {**info, 'errors': errs[e0:]}
        print(key, json.dumps({k: v for k, v in info.items() if k != 'note'}), f'{time.time() - t0:.0f}s', 'errors:', errs[e0:][:3], flush=True)
    json.dump(allinfo, open(f'{OUT}/info.json', 'w'), indent=1)
    b.close()
