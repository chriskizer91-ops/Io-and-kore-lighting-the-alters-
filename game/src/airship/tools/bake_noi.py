# Bake Noi (Coven's Grey Hat) into this game's data: game/src/airship/noi-data.js.
# Coven's people are built by its own person kit on an older three.js, so he is built there once, in a test browser,
# and his shapes, paint, skeleton and moves are written out as plain data that this game's three.js draws.
#   python3 bake_noi.py /path/to/coven-of-the-moon-faire [full|half|quarter]
import json, os, sys, tempfile
from playwright.sync_api import sync_playwright
COVEN = os.path.abspath(sys.argv[1]); WEIGHT = sys.argv[2] if len(sys.argv) > 2 else 'full'
HERE = os.path.dirname(os.path.abspath(__file__)); G = COVEN + '/game'
scripts = ['lib/three.r128.min.js', 'witches/io/meshopt_simplifier.js', 'witches/kore/jester_tex.js', 'witches/kore/jester_kit.js', 'witches/kore/lod.js',
           'people/folk/face_plain.js', 'people/folk/person-kit.js', 'people/folk/emotes.js', 'people/folk/greyhat_npc.js', 'people/folk/npc.js']
page = '<!DOCTYPE html><html><body>' + ''.join(f'<script src="file://{G}/{s}"></script>' for s in scripts) + \
       f'<script src="file://{HERE}/bake_noi.js"></script><script>window.READY=true</script></body></html>'
tmp = tempfile.mkdtemp(); open(tmp + '/bake.html', 'w').write(page)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
    pg = b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + tmp + '/bake.html'); pg.wait_for_function('window.READY', timeout=300000)
    s = pg.evaluate('(w)=>BAKE(w)', WEIGHT); b.close()
d = json.loads(s)
head = ('// noi-data.js: BUILT by tools/bake_noi.py from Coven of the Moon Faire\'s Grey Hat (game/people/folk/greyhat_npc.js, '
        f'"{WEIGHT}" weight). Do not edit by hand.\n// {d["tris"]} triangles, {len(d["bones"])} bones, moves: {", ".join(d["clips"])}. noi.js draws him.\n')
open(os.path.join(HERE, '..', 'noi-data.js'), 'w').write(head + 'export default ' + s + ';\n')
print('noi-data.js:', d['tris'], 'triangles,', round(len(s) / 1024), 'KB', errs[:3])
