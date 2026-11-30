# The edge of a region with a place file, tested by walking and flying at it (headless Chrome: slow frames, so it
# counts game time, not real time).
#   python3 tools/regionkit/edge_test.py bogmire
# 1. On foot, at three places round the border: walk straight out, dashing every chance, for 16 s of game time. Where
#    is she held (metres in from the border), and does she get back in again (6 s walking in)?
# 2. In the air: Moonleap at the wall's inner edge and glide straight out, dashing, for 45 s of game time. How far past
#    the border does the wind stop her, does she ever land outside, and does "Call the airship?" come up?
import json, os, sys, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
rid = sys.argv[1]
GO = """(o) => { const R = __R(), W = R.world, p = R.player, m = W.middle, P = W.D.border, k = Math.floor(o.a * P.length) % P.length, start = o.start;
  // a spot `start` metres in from the border at that point, facing straight out
  const bx = P[k][0], bz = P[k][1]; let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const t = (lo + hi) / 2, x = bx + (m.x - bx) * t, z = bz + (m.z - bz) * t; if (W.wallDist(x, z) < start) lo = t; else hi = t; }
  const x = bx + (m.x - bx) * lo, z = bz + (m.z - bz) * lo, yaw = Math.atan2(bx - m.x, bz - m.z);
  p.pos.set(x, Math.max(W.h(x, z), W.wlAt(x, z) - 0.9), z); p.vy = 0; p.ground = true; p.soar = false; R.S.camYaw = yaw; R.S.camPitch = 0.2; return { x, z }; }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 640, 'height': 400})
    pg.goto(f'file://{ROOT}/play/region-{rid}.html#auto-phone')
    pg.wait_for_function('window.__R && window.__R().S.started', timeout=900000); time.sleep(3)
    t = lambda: pg.evaluate('__R().S.t')
    def run(sec, dash=True):
        t0 = t()
        while t() - t0 < sec:
            if dash: pg.keyboard.press('ShiftLeft')
            time.sleep(0.4)
    out = {'foot': [], 'air': []}
    for i, a in enumerate([0.1, 0.43, 0.76]):
        pg.evaluate('o => (' + GO + ')(o)', {'a': a, 'start': 140})
        pg.keyboard.down('KeyW'); run(16); held = pg.evaluate('(() => { const R = __R(), p = R.player; return { wall: Math.round(R.world.wallDist(p.pos.x, p.pos.z) * 10) / 10, y: p.pos.y, ground: p.ground, where: document.querySelector("#where").textContent }; })()'); pg.keyboard.up('KeyW')
        # walk back in
        pg.evaluate('(() => { const R = __R(); R.S.camYaw += Math.PI; })()'); pg.keyboard.down('KeyW'); run(6, dash=False); pg.keyboard.up('KeyW')
        back = pg.evaluate('(() => { const R = __R(), p = R.player; return Math.round(R.world.wallDist(p.pos.x, p.pos.z)); })()')
        out['foot'].append({ 'at': a, 'held_m_in_from_border': held['wall'], 'where': held['where'], 'after_6s_walking_in': back }); print('foot', out['foot'][-1], flush=True)
    for a in [0.25]:
        pg.evaluate('o => (' + GO + ')(o)', {'a': a, 'start': 160})
        pg.keyboard.down('KeyW'); pg.keyboard.press('Space'); time.sleep(0.3); pg.keyboard.down('Space'); time.sleep(0.6)  # jump, then Moonleap and hold to glide
        pg.keyboard.up('Space'); pg.keyboard.press('Space'); pg.keyboard.down('Space')
        far, landed_out, prompt, t0 = -1e9, False, None, t()
        while t() - t0 < 45:
            pg.keyboard.press('ShiftLeft'); time.sleep(0.5)
            r = pg.evaluate('(() => { const R = __R(), p = R.player, E = R.edge; return { out: -R.world.wallDist(p.pos.x, p.pos.z), d: E.reg.dist(p.pos.x, p.pos.z), ground: p.ground, prompt: E.prompt.open, t: R.S.t }; })()')
            far = max(far, r['out']); landed_out = landed_out or (r['ground'] and r['out'] > 0)
            if r['prompt'] and prompt is None: prompt = round(r['t'] - t0, 1)
            if r['ground']:  # landed (inside): leap again
                pg.keyboard.up('Space'); pg.keyboard.press('Space'); time.sleep(0.3); pg.keyboard.press('Space'); pg.keyboard.down('Space')
        pg.keyboard.up('Space'); pg.keyboard.up('KeyW')
        out['air'].append({ 'at': a, 'furthest_past_border_m': round(far), 'landed_outside': landed_out, 'airship_prompt_after_s': prompt }); print('air', out['air'][-1], flush=True)
    out['numbers'] = pg.evaluate('__R().edge.numbers()'); out['numbers'].pop('wall', None)
    json.dump(out, open(os.path.join(ROOT, 'tools', 'regionkit', 'out', rid + '.edge.json'), 'w'), indent=1)
    b.close()
