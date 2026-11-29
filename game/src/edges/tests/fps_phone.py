# Frame rate with and without the far land (and without the edge at all, from the main build), then the prompt on a phone.
import time, json, sys
from playwright.sync_api import sync_playwright
ROOT = 'file:///home/claude/io-and-kore-lighting-the-alters-/play/'
OUT = '/home/claude/shots/edges'
SPOT = """()=>{const g=__G(), a=Math.PI/4, p=g.player; let r=0,bh=-1e9; for(let q=820;q<1000;q+=2){const h=g.world.h(Math.cos(a)*q,Math.sin(a)*q); if(h>bh){bh=h;r=q;}}
  p.pos.set(Math.cos(a)*r,0,Math.sin(a)*r); p.pos.y=bh+120; p.ground=false; p.soar=true; p.vy=0; g.S.camYaw=Math.atan2(Math.cos(a),Math.sin(a)); g.S.camPitch=0.1; g.S.camDist=8;
  g.S.hold={x:p.pos.x,z:p.pos.z,y:p.pos.y};}"""
HOLD = "()=>{const g=__G(),h=g.S.hold,p=g.player; p.pos.x=h.x; p.pos.z=h.z; p.pos.y=h.y; p.vy=0; p.soar=true; p.ground=false;}"
def measure(pg, label, n=12):
    fps, tri = [], []
    for k in range(n):
        pg.evaluate(HOLD); time.sleep(0.5)
        if k >= 4: fps.append(pg.evaluate("new Promise(r=>{let n=0,t0=performance.now();const f=()=>{n++; if(performance.now()-t0<1500) requestAnimationFrame(f); else r(n*1000/(performance.now()-t0));}; requestAnimationFrame(f);})")); tri.append(pg.evaluate('__G().renderer.info.render.triangles'))
    print(f'{label}: {sum(fps)/len(fps):.1f} frames a second, {sum(tri)/len(tri)/1e6:.2f} million triangles drawn'); return sum(fps)/len(fps), sum(tri)/len(tri)
res = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if 'fps' in sys.argv[1:] or len(sys.argv) == 1:
        for page, label in [('eleven-altars.html', 'main build, no edge'), ('edges-test.html', 'edge with far land')]:
            pg = b.new_page(viewport={'width': 1280, 'height': 760})
            pg.goto(ROOT + page + '#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000)
            pg.evaluate(SPOT); time.sleep(4); res[label] = measure(pg, label)
            if page == 'edges-test.html':
                pg.evaluate('__E.far.visible=false'); time.sleep(2); res['edge without far land'] = measure(pg, 'edge without far land')
                pg.evaluate('__E.far.visible=true')
            pg.close()
    if 'phone' in sys.argv[1:] or len(sys.argv) == 1:
        ctx = b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2.625, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(ROOT + 'edges-test.html#auto-phone'); pg.wait_for_function('window.__G && window.__G().S.started', timeout=600000)
        pg.evaluate("""()=>{const g=__G(), a=Math.PI*0.4, p=g.player; p.pos.set(Math.cos(a)*1080,0,Math.sin(a)*1080); p.pos.y=g.world.h(Math.cos(a)*960,Math.sin(a)*960)+60;
          p.ground=false; p.soar=true; p.vy=0; p.leapUsed=true; g.S.camYaw=Math.atan2(Math.cos(a),Math.sin(a)); g.S.camPitch=0.15; __E.cool=0;}""")
        pg.keyboard.down('w'); pg.keyboard.down('Space'); t0 = time.time()
        while not pg.evaluate('__E.prompt.open') and time.time() - t0 < 240: time.sleep(0.5)
        print('phone: prompt open', pg.evaluate('__E.prompt.open'), 'after', round(time.time() - t0), 's real; d', round(pg.evaluate('__E.state.d'), 3))
        time.sleep(1); pg.screenshot(path=OUT + '/s_prompt_phone.png')
        box = pg.evaluate("(()=>{const r=document.getElementById('edgeCall').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]})()")
        print('prompt size on the phone (CSS px):', box, 'of 412 x 915')
        pg.keyboard.up('w'); pg.keyboard.up('Space')
        pg.tap('#edgeCall .yes'); time.sleep(1); print('phone choice reported:', pg.evaluate('JSON.stringify(__E.choices)'), errs[:3])
        res['prompt_box'] = box
    json.dump(res, open(OUT + '/fps.json', 'w')); b.close()
