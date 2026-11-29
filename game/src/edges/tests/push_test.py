# The push, felt: glide hard toward the edge and see how far she gets, then again with dashes.
# Game time is what counts (the test browser draws slowly). Writes numbers and a few pictures.
import time, sys, json
from playwright.sync_api import sync_playwright
PAGE = 'file:///home/claude/io-and-kore-lighting-the-alters-/play/edges-test.html#auto-laptop'
OUT = '/home/claude/shots/edges'
def run(pg, label, dash, secs=90, shots=()):
    pg.evaluate("""()=>{const g=__G(), a=Math.PI*0.4, p=g.player; const r=930;  // 72 degrees: toward a flat side's middle
      p.pos.set(Math.cos(a)*r,0,Math.sin(a)*r); p.pos.y=g.world.h(p.pos.x,p.pos.z)+45; p.ground=false; p.soar=true; p.vy=0; p.leapUsed=true;
      p.flyV=null; g.S.camYaw=Math.atan2(Math.cos(a),Math.sin(a)); g.S.camPitch=0.15; g.S.camDist=8; __E.cool=0; __E.pushT=0; __E.prompt.hide();}""")
    pg.keyboard.down('w'); pg.keyboard.down('Space')
    t0 = pg.evaluate('__G().S.t'); rows = []; prompt_at = None; k = 0
    while True:
        st = pg.evaluate("(()=>{const g=__G(), p=g.player, s=__E.state; return [g.S.t, s.d, s.push, p.pos.y-__E.groundAt(p.pos.x,p.pos.z), __E.prompt.open, Math.hypot(p.pos.x,p.pos.z), g.fps]})()")
        t = st[0] - t0; rows.append([round(t, 1), round(st[1], 3), round(st[2], 1), round(st[3]), st[4], round(st[5]), round(st[6], 1)])
        if st[4] and prompt_at is None: prompt_at = (round(t, 1), round(st[1], 3))
        for (ts, name) in shots:
            if t >= ts and name not in [r[0] for r in []] and not any(n == name for n in done): pg.screenshot(path=f'{OUT}/{name}.png'); done.append(name)
        if dash and k % 2 == 0: pg.keyboard.press('ShiftLeft')
        k += 1
        if t > secs: break
        time.sleep(0.4)
    pg.keyboard.up('w'); pg.keyboard.up('Space')
    dmax = max(r[1] for r in rows); tmax = next(r[0] for r in rows if r[1] == dmax)
    late = [r[1] for r in rows if r[0] > secs * 0.6]
    print(f'{label}: furthest d {dmax} ({round(dmax*970)} m from the middle, {round((dmax-1)*970)} m past the crest) at {tmax} s; '
          f'settles at d {min(late):.3f}-{max(late):.3f}; prompt at {prompt_at}; fps ~{rows[-1][6]}')
    return rows, prompt_at
done = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 760}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(PAGE); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000)
    print('numbers', pg.evaluate('JSON.stringify(__E.numbers())'))
    rows1, pr1 = run(pg, 'hard glide', False, shots=[(6, 'm_glide_6s'), (20, 'n_glide_20s'), (40, 'o_glide_40s')])
    # the prompt is up: answer it
    shown = pg.evaluate('__E.prompt.open'); pg.screenshot(path=f'{OUT}/p_prompt_laptop.png')
    if shown: pg.click('#edgeCall .no'); time.sleep(0.5)
    print('prompt was open:', shown, '| choices reported:', pg.evaluate('JSON.stringify(__E.choices)'))
    rows2, pr2 = run(pg, 'glide with dashes', True)
    json.dump({'glide': rows1, 'dash': rows2}, open(OUT + '/push_rows.json', 'w'))
    print('errors', errs[:5]); b.close()
