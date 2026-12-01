# One picture of several (2 across), for the report: tools/regionkit/shots/<id>-sheet.jpg from <id>-<view>.jpg.
#   python3 tools/regionkit/sheet.py frostcrown foot air wall back wallAir icewall crevasses icetown
import os, sys
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); SH = os.path.join(HERE, 'shots')
rid, views = sys.argv[1], sys.argv[2:]
W, H = 600, 360; ims = [(v, Image.open(os.path.join(SH, f'{rid}-{v}.jpg')).convert('RGB').resize((W, H))) for v in views]
rows = (len(ims) + 1) // 2; S = Image.new('RGB', (W * 2, H * rows), (13, 8, 22)); d = ImageDraw.Draw(S)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except Exception: font = None
for i, (v, im) in enumerate(ims):
    x, y = (i % 2) * W, (i // 2) * H; S.paste(im, (x, y)); d.rectangle([x, y + H - 24, x + W, y + H], fill=(13, 8, 22)); d.text((x + 8, y + H - 21), v, fill=(240, 201, 122), font=font)
S.save(os.path.join(SH, f'{rid}-sheet.jpg'), quality=85); print('wrote', f'{rid}-sheet.jpg', len(ims), 'pictures')
