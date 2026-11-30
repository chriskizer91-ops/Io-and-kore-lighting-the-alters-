# One picture per creature for the report (slip creatures8): corrupted by night and freed by day, side on and
# three-quarter, then every move. A copy of tools/sheets.py reading this slip's pictures (shots8.py).
#   python3 sheets8.py <out dir>
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); SH = '/tmp/c8/shots'
ROOT = os.path.dirname(os.path.abspath(__file__))
L = json.loads(subprocess.run(['node', '--no-warnings', '-e', "import('" + ROOT + "/../../catalog.js').then(m => console.log(JSON.stringify(m.CATALOG.filter(e => ['frostcrown', 'mesas', 'desert'].includes(e.region)).map(e => ({ key: e.key, name: e.name, moves: e.moves || m.BEAST_MOVES, names: { ...m.MOVE_NAMES, ...(e.names || {}) }, look: e.lookNames || ['Corrupted', 'Freed'] })))))"], capture_output=True, text=True, cwd=ROOT).stdout.strip().split('\n')[-1])
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'; f1 = ImageFont.truetype(F, 26); f2 = ImageFont.truetype(F, 16)
for e in L:
    k = e['key']; W = 1600; cw, ch = 400, 311; mw = W // 8; mh = int(mw * 540 / 700)
    moves = e['moves']; rows = (len(moves) + 7) // 8
    S = Image.new('RGB', (W, 44 + ch + 24 + rows * (mh + 22)), (13, 8, 22)); d = ImageDraw.Draw(S)
    d.text((14, 8), e['name'], fill=(240, 201, 122), font=f1)
    for i, (light, look, v, vn) in enumerate([('night', 'cursed', 'side', 'side on'), ('night', 'cursed', 'tq', 'three-quarter'), ('day', 'free', 'side', 'side on'), ('day', 'free', 'tq', 'three-quarter')]):
        p = f'{SH}/{k}_{light}_{look}_{v}.png'
        if os.path.exists(p): S.paste(Image.open(p).convert('RGB').resize((cw, ch)), (i * cw, 44))
        d.text((i * cw + 8, 44 + ch + 3), f"{e['look'][0] if look == 'cursed' else e['look'][1]} · {vn} · {light}", fill=(239, 230, 247), font=f2)
    y0 = 44 + ch + 24
    for j, m in enumerate(moves):
        p = f'{SH}/{k}_move_{m}.png'; x, y = (j % 8) * mw, y0 + (j // 8) * (mh + 22)
        if os.path.exists(p): S.paste(Image.open(p).convert('RGB').resize((mw, mh)), (x, y))
        d.text((x + 6, y + mh + 2), e['names'].get(m, m), fill=(191, 176, 207), font=f2)
    S.save(f'{OUT}/{k}.jpg', quality=76, optimize=True)
print('sheets', len(L))
