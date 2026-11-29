# One picture per creature for the report: close up corrupted and freed, night and day, then every move.
#   python3 sheets.py <out dir>     (reads /tmp/c2/final/*_close pngs and /tmp/c2/shots/*_move_*.png)
import sys, os, json, glob, subprocess
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ROOT = os.path.dirname(os.path.abspath(__file__))
L = json.loads(subprocess.run(['node', '-e', "import('" + ROOT + "/../catalog.js').then(m => console.log(JSON.stringify(m.CATALOG.map(e => ({ key: e.key, name: e.name, kind: e.kind, needs: !!e.needs, moves: e.moves || m.BEAST_MOVES, names: e.names || {}, look: e.lookNames || ['Corrupted', 'Freed'] })))))"], capture_output=True, text=True, cwd=ROOT).stdout.strip().split('\n')[-1])
MN = {'idle': 'Stand', 'walk': 'Walk', 'run': 'Run', 'attack': 'Attack', 'flinch': 'Flinch', 'calmed': 'Calmed', 'thanks': 'Thank-you', 'wild': 'Wild life', 'cutloose': 'Cut loose', 'rise': 'Rise', 'toll': 'Toll', 'pull': 'Pull', 'hum': 'Hum', 'free': 'Free lamps'}
F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'; f1 = ImageFont.truetype(F, 26); f2 = ImageFont.truetype(F, 16)
for e in L:
    if e['needs']: continue
    k = e['key']; W = 1600; cw, ch = 400, 311; mw = W // 8; mh = int(mw * 540 / 700)
    moves = e['moves']; rows = (len(moves) + 7) // 8
    S = Image.new('RGB', (W, 44 + ch + 24 + rows * (mh + 22)), (13, 8, 22)); d = ImageDraw.Draw(S)
    d.text((14, 8), e['name'], fill=(240, 201, 122), font=f1)
    for i, (light, look) in enumerate([('night', 'cursed'), ('night', 'free'), ('day', 'cursed'), ('day', 'free')]):
        p = f'/tmp/c2/final/{k}_{light}_{look}.png'
        if os.path.exists(p): S.paste(Image.open(p).convert('RGB').resize((cw, ch)), (i * cw, 44))
        d.text((i * cw + 8, 44 + ch + 3), f"{e['look'][0] if look == 'cursed' else e['look'][1]} · {light}", fill=(239, 230, 247), font=f2)
    y0 = 44 + ch + 24
    for j, m in enumerate(moves):
        p = f'/tmp/c2/shots/{k}_move_{m}.png'; x, y = (j % 8) * mw, y0 + (j // 8) * (mh + 22)
        if os.path.exists(p): S.paste(Image.open(p).convert('RGB').resize((mw, mh)), (x, y))
        d.text((x + 6, y + mh + 2), e['names'].get(m) or MN.get(m, m), fill=(191, 176, 207), font=f2)
    S.save(f'{OUT}/{k}.jpg', quality=76, optimize=True)
print('sheets', len([e for e in L if not e['needs']]))
