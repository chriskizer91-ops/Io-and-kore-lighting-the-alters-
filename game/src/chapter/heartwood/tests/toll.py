# A ring of corruption from the Knell running past a herd on open ground, and the deer it turns (pictures as it comes,
# as it passes, and after).   python3 toll.py <page.html> <out-prefix>
import sys, os, time, json
from playwright.sync_api import sync_playwright
page, out = sys.argv[1], sys.argv[2]; os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1000, 'height': 640}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + page + '#auto-laptop'); pg.evaluate('()=>localStorage.clear()'); pg.reload()
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
    ev = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    ev('()=>{ const g=__G(); g.S.dtMax=0.2; g.S.bench=true; }')
    # the herd nearest the belfry, the witches a little way off it on the far side from the bell, the camera behind them
    d = ev("""()=>{ const g=__G(), S=g.ch.S, K=S.knell; const h=S.herds.slice().sort((a,b)=>Math.hypot(a.x-K.x,a.z-K.z)-Math.hypot(b.x-K.x,b.z-K.z))[0]; window.__h=h;
      const dx=h.x-K.x, dz=h.z-K.z, l=Math.hypot(dx,dz), ux=dx/l, uz=dz/l, W=g.world; for (const w of [g.player,g.ally]) { w.pos.set(h.x+ux*22+(w===g.ally?2:0),0,h.z+uz*22); w.pos.y=W.h(w.pos.x,w.pos.z); w.ringLast=null; }
      const cx=h.x+ux*10-uz*4, cz=h.z+uz*10+ux*4; g.S.shot={p:[cx, W.h(cx,cz)+15, cz], l:[h.x-ux*45, W.h(h.x-ux*45,h.z-uz*45)+1, h.z-uz*45]}; return Math.round(l); }""")
    print('herd from the bell', d, 'm'); time.sleep(6)
    ev('()=>{ const k=__G().ch.knell; k.rings=[]; k.tollT=0.05; }')
    # the game is held still (time stops, it still draws) at each moment for its picture
    for k, (r, name) in enumerate([(d - 80, 'coming'), (d - 35, 'near'), (d - 8, 'passing'), (d + 30, 'past')]):
        t0 = time.time()
        while time.time() - t0 < 60:
            rr = ev('()=>{ const R=__G().ch.knell.rings[0]; return R ? R.r : -1; }')
            if rr >= r or (rr < 0 and k > 0 and time.time() - t0 > 5): break
            time.sleep(0.05)
        ev('()=>{ __G().S.paused = true; }'); time.sleep(2.5)
        pg.screenshot(path=f'{out}_{k + 1}_{name}.jpg', quality=84, type='jpeg')
        ev('()=>{ __G().S.paused = false; }')
        print(name, round(rr), 'turned', ev("()=>__G().ch.beasts.list.filter(c=>c.cursed && c.barT>0).length"))
    print('errors', errs[:4]); b.close()
