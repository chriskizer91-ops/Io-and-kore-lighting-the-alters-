# The same view on the map: from above the home valley's north-east rim, looking north-east (sea, islands, mainland).
import time, math
from playwright.sync_api import sync_playwright
SRC = '/home/claude/io-and-kore-lighting-the-alters-/map/aethermoor-map.html'
OUT = '/home/claude/shots/edges'
a = math.pi / 4; cr = 954                                   # the crest point the game view stands on (game metres)
ax, ay = 420 + cr * math.cos(a) / 10, 2732 - cr * math.sin(a) / 10
hd = 197; tx, ty = ax + math.cos(a) * hd, ay - math.sin(a) * hd   # the map looks at a spot 2 km out, from above the crest
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1280, 'height': 760}); e = []; pg.on('pageerror', lambda x: e.append(str(x)))
    pg.goto('file://' + SRC + '?test&detail=laptop', timeout=400000); pg.wait_for_function('window.__ready', timeout=400000)
    pg.evaluate(f"__map.flyTo({tx},{ty},200,1,{-math.pi/4},0.16)"); time.sleep(14)
    pg.screenshot(path=OUT + '/q_map_ne.png', timeout=240000)
    pg.evaluate(f"__map.flyTo({ax},{ay},1100,1,{-math.pi/4},0.55)"); time.sleep(14)
    pg.screenshot(path=OUT + '/q_map_ne_above.png', timeout=240000)
    print('map shots done', e[:3]); b.close()
