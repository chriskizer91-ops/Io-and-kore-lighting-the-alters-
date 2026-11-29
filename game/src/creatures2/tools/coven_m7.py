# Copies Chris's Aethermoor M7 Sapwight and Rotwarden from Coven of the Moon Faire (read only) into this repo, packed
# like game/src/m7data.js (meta, gzip text of the meshopt model, textures as data URLs).
#   python3 coven_m7.py [path to the Coven checkout]   ->  game/src/creatures2/heartwood/m7coven.data.js
import sys, os, json, base64, subprocess
ROOT = os.path.dirname(os.path.abspath(__file__))
COVEN = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/chriskizer91-ops/coven-of-the-moon-faire'
M7 = os.path.join(COVEN, 'game', 'battle', 'models', 'm7')
rev = subprocess.run(['git', '-C', COVEN, 'log', '-1', '--format=%h'], capture_output=True, text=True).stdout.strip()
out = {}
for key in ('sapwight', 'rotwarden'):
    s = open(os.path.join(M7, key, 'light.js')).read()
    body = s[s.index('window.M7.bin(') + len('window.M7.bin('):]
    a = body.index('{'); depth = 0
    for n, ch in enumerate(body[a:]):
        depth += ch == '{'; depth -= ch == '}'
        if depth == 0: b = a + n + 1; break
    meta = json.loads(body[a:b]); rest = body[b:]; q0 = rest.index('"'); q1 = rest.index('"', q0 + 1); text = rest[q0 + 1:q1]
    tex = {}
    for f in os.listdir(os.path.join(M7, key)):
        if f.endswith('.webp'): tex[f.split('-')[0]] = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(M7, key, f), 'rb').read()).decode()
    out[key] = {'meta': meta, 'text': text, 'tex': tex}
    print(key, meta['vertices'], 'verts', meta['indices'] // 3, 'tris', 'textures', sorted(tex), 'height', meta.get('height'))
dst = os.path.join(ROOT, '..', 'heartwood', 'm7coven.data.js')
open(dst, 'w').write(f"// Chris's Aethermoor M7 Sapwight and Rotwarden, copied unchanged from Coven of the Moon Faire (commit {rev},\n// game/battle/models/m7/sapwight and rotwarden) by tools/coven_m7.py. Coven itself is never written to.\nexport default " + json.dumps(out, separators=(',', ':')) + ";\n")
print('wrote', dst, os.path.getsize(dst) // 1024, 'KB')
