# Proposes lesser altar sites in the home valley: flat, dry, away from the eleven little altars, the Spires and the
# observatory, spread out over the valley (each a short walk from the last). Reads the land from the game itself.
#   python3 tools/tests/altars/find_sites.py [how many]
import sys, json, math, os, time
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 8
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 800, 'height': 500})
    pg.goto('file://' + ROOT + '/play/eleven-altars.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started', timeout=500000)
    res = pg.evaluate("""() => { const g = __G(), h = (x, z) => g.world.h(x, z), out = [];
      const avoid = [...g.altars.list.map(a => [a.x, a.z, 45]), ...g.spires.list.map(s => [s.x, s.z, 60]), [512, 92, 70], [0, -525, 25]];
      for (let x = -640; x <= 640; x += 16) for (let z = -640; z <= 640; z += 16) {
        if (Math.hypot(x, z) > 640) continue; const y = h(x, z); if (y < 4.2) continue;
        let s = 0; for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]]) s = Math.max(s, Math.abs(h(x + dx, z + dz) - y));
        if (s > 0.45) continue; if (avoid.some(([ax, az, r]) => Math.hypot(ax - x, az - z) < r)) continue;
        out.push([x, z, +y.toFixed(2), +s.toFixed(2)]); }
      return out; }""")
    b.close()
# spread them out: start near the spawn, then always the candidate furthest from those chosen
pts = res; chosen = [min(pts, key=lambda q: math.hypot(q[0] - 0, q[1] + 470))]
while len(chosen) < N:
    q = max(pts, key=lambda q: min(math.hypot(q[0] - c[0], q[1] - c[1]) for c in chosen) - 0.6 * math.hypot(q[0], q[1]) * 0.15)
    chosen.append(q)
sites = [{'id': f'home-lesser-{i + 1}', 'kind': 'lesser', 'x': q[0], 'z': q[1], 'rot': round(math.atan2(-q[0], -q[1]), 3), 'height': q[2], 'slope': q[3]} for i, q in enumerate(chosen)]
print(len(pts), 'flat dry spots found'); print(json.dumps(sites, indent=1))
json.dump(sites, open('/tmp/home_sites.json', 'w'), indent=1)
