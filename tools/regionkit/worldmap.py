# The world map for the region pages: a small painted picture of all of Aethermoor from the map's own height and
# ground pictures, with the eleven places from docs/regions.md. Writes game/src/regions/aethermoor-small.js.
#   python3 tools/regionkit/worldmap.py
import base64, io, json, os, re
import numpy as np
from PIL import Image
from cut import load_map, ROOT, HERE

COL = {0: (22, 44, 82), 1: (52, 104, 150), 2: (44, 92, 140), 3: (36, 70, 52), 4: (58, 100, 58), 5: (96, 132, 72), 6: (150, 140, 84),
       7: (72, 92, 70), 8: (196, 186, 146), 9: (190, 156, 104), 10: (160, 92, 64), 11: (118, 112, 130), 12: (226, 230, 244)}
H, K = load_map()
img = np.zeros(H.shape + (3,))
for k, c in COL.items(): img[K == k] = c
gy, gx = np.gradient(H, 40.0)
shade = np.clip(0.85 + (-gx + gy) * 0.9, 0.45, 1.35)
land = K != 0
img[land] *= shade[land][:, None]
deep = np.clip(-H / 300, 0, 1)                                 # the sea darkens with depth
img[~land] *= (1 - 0.45 * deep[~land])[:, None]
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
buf = io.BytesIO(); im.save(buf, 'JPEG', quality=82)
# the eleven places, from docs/regions.md's table
places = []
for line in open(os.path.join(ROOT, 'docs', 'regions.md'), encoding='utf-8'):
    m = re.match(r'\| (\d+) \| ([^|]+?) \| (\d+), (\d+) \|', line)
    if m: places.append(dict(n=int(m.group(1)), name=re.sub(r'\s*\(.*\)', '', m.group(2)).strip(), at=[int(m.group(3)), int(m.group(4))]))
# each cut region's own border (atlas pixels), when it has been cut
borders = {}
for f in os.listdir(os.path.join(HERE, 'out')):
    if f.endswith('.border.json'):
        b = json.load(open(os.path.join(HERE, 'out', f))); borders[b['n']] = b['borderAtlas']
data = dict(img='data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode(), w=im.width, h=im.height, aw=4608, ah=3072, places=places, borders=borders)
out = os.path.join(ROOT, 'game', 'src', 'regions', 'aethermoor-small.js')
with open(out, 'w') as f:
    f.write('// All of Aethermoor, painted small from the map\'s height and ground pictures, with the eleven places.\n')
    f.write('// Written by tools/regionkit/worldmap.py; do not edit by hand. 1 pixel = 40 m; aw, ah: the map\'s atlas size.\n')
    f.write('export default ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('wrote', out, os.path.getsize(out) // 1024, 'KB,', len(places), 'places, borders for', sorted(borders))
