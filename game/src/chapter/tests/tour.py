# Pictures of a chapter page: each view parks the witches (or the camera in the air) and takes a picture.
#   python3 tour.py <page.html> <out-dir> <preset> <views.json> [query] [W] [H]
# views: [{ "name", "at": "landing" | [x, z] | "site:<key>", "yaw", "pitch", "dist", "air", "js", "wait" }]
import sys, time, os, json
from playwright.sync_api import sync_playwright
page, out, preset, views = sys.argv[1], sys.argv[2], sys.argv[3], json.load(open(sys.argv[4]))
q = sys.argv[5] if len(sys.argv) > 5 else ''; Wd = int(sys.argv[6]) if len(sys.argv) > 6 else 1000; Ht = int(sys.argv[7]) if len(sys.argv) > 7 else 640
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': Wd, 'height': Ht}, has_touch=Wd < 600, is_mobile=Wd < 600); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' and 'ReadPixels' not in m.text and 'GPU stall' not in m.text else None)
    if os.environ.get('INIT'): ctx.add_init_script(os.environ['INIT'])
    t0 = time.time(); pg.goto('file://' + page + q + '#auto-' + preset)
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000); print('load', round(time.time() - t0, 1))
    for v in views:
        if v.get('js'): r = pg.evaluate(v['js']); print(v['name'], 'js ->', json.dumps(r)[:600] if r is not None else '')
        if v.get('cam'):   # a camera placed by hand: { p: [x, y, z] or 'site:k', l: ..., up, back } (y relative to the ground)
            pg.evaluate("""(c)=>{const g=__G(),S=g.ch?g.ch.S:null,W=g.world; const P=a=>{ if(typeof a==='string'){ if(a==='js') a=window.__cam; else { const o=S[a.replace('site:','')]; a=[o.x,0,o.z]; } } return a; };
              if(c==='off'){ g.S.shot=null; return; } const p=P(c.p), l=P(c.l); g.S.shot={ p:[p[0], Math.max(W.h(p[0],p[2]), (W.WL??3))+p[1], p[2]], l:[l[0], Math.max(W.h(l[0],l[2]), (W.WL??3))+l[1], l[2]] }; }""", v['cam'])
        if v.get('at') is not None:
            pg.evaluate("""(v)=>{const g=__G(), c=g.ch, S=c?c.S:null; let at=v.at;
              if(at==='js') at=window.__at; else if(typeof at==='string'){ const k=at.replace('site:',''); const o=S[k]; at=[o.x,o.z]; }
              for(const w of [g.player,g.ally]){ w.pos.set(at[0]+(w===g.ally?-2:0),0,at[1]+(w===g.ally?-1.5:0)); w.pos.y=Math.max(g.world.h(w.pos.x,w.pos.z),(g.world.WL??3)-0.9)+(v.air||0); w.vy=0; w.ground=!v.air; w.soar=!!v.air; }
              if(v.lookAt){ let L=v.lookAt; if(L==='js') L=window.__look; else if(typeof L==='string'){ const o=S[L.replace('site:','')]; L=[o.x,o.z]; } g.S.camYaw=Math.atan2(L[0]-at[0],L[1]-at[1]); } else if(v.yaw!==undefined) g.S.camYaw=v.yaw;
              if(v.pitch!==undefined) g.S.camPitch=v.pitch; if(v.dist!==undefined) g.S.camDist=v.dist;
              if(v.air){ const p=g.player; g.__hold=setInterval(()=>{ p.pos.y=g.world.h(p.pos.x,p.pos.z)+v.air; p.vy=0; },16); } else if(g.__hold){ clearInterval(g.__hold); g.__hold=null; } }""", v)
        time.sleep(v.get('wait', 7))
        if v.get('wait', 7) < 0.5: continue
        if v.get('after'): pg.evaluate(v['after'])
        pg.screenshot(path=f"{out}/{v['name']}.jpg", quality=84, type='jpeg')
        if v.get('stats'): print(v['name'], pg.evaluate("()=>{const g=__G(); return {drawn:g.renderer.info.render.triangles, calls:g.renderer.info.render.calls, beasts:g.creatures.activeCount}}"))
    print('ERRORS', len(errs)); print('\n'.join(errs[:30]))
    b.close()
