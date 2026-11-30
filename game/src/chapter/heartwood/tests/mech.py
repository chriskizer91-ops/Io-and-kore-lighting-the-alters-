# The Heartwood's own mechanics, checked in the test browser with numbers (and a picture each):
#   the ring of the oldest trees holds a witch out on foot and in the air (anywhere but the open arch)
#   a Rotwarden: small spells only scratch it, blades cut it loose; snarls fall to a cut or a spell
#   the hollow giant: its updraft carries a witch up inside to the Acorn Knife
#   the root bridge: walk it bank to bank above the green water, and find the Root Bangle on it
#   the four lakes at their own levels: a witch swims at each lake's own surface
#   python3 mech.py <page.html> <out dir>
import sys, os, time, json
from playwright.sync_api import sync_playwright
page, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
R = {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1000, 'height': 640}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('file://' + page + '#auto-laptop'); pg.evaluate('()=>localStorage.clear()'); pg.reload()
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
    ev = lambda js, a=None: pg.evaluate(js, a) if a is not None else pg.evaluate(js)
    ev('()=>{ const g=__G(); g.S.dtMax=0.2; g.S.bench=true; }')
    def put(x, z, yaw=None):
        ev("""([x,z,yaw])=>{ const g=__G(), W=g.world; for (const w of [g.player, g.ally]) { w.pos.set(x+(w===g.ally?-1.8:0),0,z+(w===g.ally?-1.2:0)); w.pos.y=Math.max(W.h(w.pos.x,w.pos.z),W.wlAt(w.pos.x,w.pos.z)-0.9); w.vy=0; w.ground=true; w.soar=false; w.ringLast=null; } if (yaw!==null) g.S.camYaw=yaw; }""", [x, z, yaw])
    def shot(name, wait=0):
        if wait: time.sleep(wait)
        pg.screenshot(path=f'{OUT}/{name}.jpg', quality=82, type='jpeg')
    # 1. the ring: walk at it on foot (away from the arch) for 8 s, then Moonleap and glide at it for 8 s
    a = ev('()=>{ const S=__G().ch.S; return S.arch.a + Math.PI * 0.6; }')
    put(*ev('(a)=>{ const S=__G().ch.S; return [S.ring.x+Math.cos(a)*(S.ring.r+14), S.ring.z+Math.sin(a)*(S.ring.r+14), Math.atan2(-Math.cos(a), -Math.sin(a))]; }', a)); time.sleep(1)
    ev('()=>{ __G().input.y = 1; }'); time.sleep(8)
    R['ring_on_foot'] = ev('()=>{ const g=__G(), S=g.ch.S; return Math.round(Math.hypot(g.player.pos.x-S.ring.x, g.player.pos.z-S.ring.z)*10)/10; }')
    shot('ring_holds_on_foot')
    ev('()=>{ const g=__G(); g.input.jump=true; }'); time.sleep(0.3); ev('()=>{ const g=__G(); g.input.jump=false; }'); time.sleep(0.3); ev('()=>{ const g=__G(); g.input.jump=true; }')
    time.sleep(8); ev('()=>{ const g=__G(); g.input.y=0; g.input.jump=false; }')
    R['ring_in_the_air'] = ev('()=>{ const g=__G(), S=g.ch.S; return [Math.round(Math.hypot(g.player.pos.x-S.ring.x, g.player.pos.z-S.ring.z)*10)/10, Math.round(g.player.pos.y-g.world.h(S.ring.x,S.ring.z)), g.player.ringSide]; }')
    shot('ring_holds_in_the_air')
    # 2. a Rotwarden and snarls in the walled town
    r = ev("""()=>{ const g=__G(), G=g.ch.gnaw; const w=G.list.find(x=>x.key==='rotwarden' && x.alive()), s=G.list.find(x=>x.key==='snarls_heart' && x.alive()); if (!w || !s) return null;
      const hp0=w.hp; for (let i=0;i<5;i++) G.hit(w, 20, false); const afterSpells=w.hp; let cuts=0; while (w.alive() && cuts<40) { w.hideT=0; G.hit(w, 24, true, 'blade'); cuts++; }
      const s0=s.hp; const r1=G.hit(s, 20, false); const r2=s.alive()?G.hit(s, 20, false):'banished';
      return { warden: { hp: hp0, afterFiveSpells: Math.round(afterSpells), bladeCutsToFree: cuts, cut: !w.alive() }, snarls: { hp: s0, spellsToFree: r1==='banished'?1:2 } }; }""")
    R['gnaw'] = r
    # 3. the hollow giant's updraft, and the Acorn Knife at the top
    H = ev('()=>{ const S=__G().ch.S; return [S.hollow.x, S.hollow.z]; }'); put(H[0] + 0.5, H[1] + 0.5, 0); time.sleep(0.5)
    ev("""()=>{ const g=__G(), S=g.ch.S; g.S.shot={p:[S.hollow.x+3.5, g.world.h(S.hollow.x,S.hollow.z)+2, S.hollow.z+3.5], l:[S.hollow.x, g.world.h(S.hollow.x,S.hollow.z)+20, S.hollow.z]}; }""")
    shot('hollow_giant_inside', 2.5)
    ys = []
    for k in range(14): time.sleep(0.6); ys.append(ev('()=>{ const g=__G(); return Math.round(g.player.pos.y - g.world.h(g.ch.S.hollow.x, g.ch.S.hollow.z)); }'))
    R['hollow_updraft_heights'] = ys
    R['acorn_knife_found'] = ev("()=>__G().ch.store.found('find:acornknife')")
    shot('hollow_giant_carried_up')
    ev('()=>{ __G().S.shot=null; }')
    # 4. the root bridge: walk it from one bank to the other
    B = ev('()=>{ const B=__G().ch.S.bridge; return B && [B.a.x, B.a.z, B.b.x, B.b.z, B.wl]; }')
    if B:
        put(B[0], B[1], ev('(B)=>Math.atan2(B[2]-B[0], B[3]-B[1])', B)); time.sleep(1)
        ev('()=>{ __G().input.y = 1; }'); low = []
        for k in range(16):
            time.sleep(0.5); low.append(ev('(wl)=>{ const g=__G(); return Math.round((g.player.pos.y - wl) * 10) / 10; }', B[4]))
            if k == 6: shot('root_bridge_walking')
        ev('()=>{ __G().input.y = 0; }')
        R['bridge'] = { 'heightOverWater': low, 'end': ev('(B)=>{ const g=__G(); return Math.round(Math.hypot(g.player.pos.x-B[2], g.player.pos.z-B[3])); }', B), 'rootBangleFound': ev("()=>__G().ch.store.found('find:rootbangle')") }
    # 5. a lake at each level: swim at its own surface
    L = ev("""()=>{ const g=__G(), W=g.world, H=W.HALF, out={}; for (let z=-H; z<H; z+=20) for (let x=-H; x<H; x+=20) { if (W.wallDist(x,z)<120) continue; const L=W.wlAt(x,z); if (W.h(x,z) < L-3 && W.shoreAt(x,z) < -8) { const k=Math.round(L); if (!out[k]) out[k]=[x,z]; } } return out; }""")
    swims = {}
    for lv, (x, z) in L.items():
        put(x, z, 0); time.sleep(2.5)
        swims[lv] = ev('([x,z])=>{ const g=__G(), W=g.world; return { surface: Math.round(W.wlAt(x,z)*10)/10, witchFeet: Math.round(g.player.pos.y*10)/10, bed: Math.round(W.h(x,z)*10)/10 }; }', [x, z])
    R['lakes'] = swims
    R['errors'] = errs
    print(json.dumps(R, indent=1)); json.dump(R, open(OUT + '/mech.json', 'w'), indent=1)
    b.close()
