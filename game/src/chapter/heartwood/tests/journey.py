# The whole of Chapter IV, played in the test browser, with a picture at every step (docs/slips/chapter4.md, Done means):
# Mirrormere -> Noi -> the map (the Heartwood offered) -> the Heartwood by airship (arriving, the title card) -> a beast
# cursed and calmed -> a toll of the Knell (the ring of corruption) -> the high root arch opened with Vinecall -> the
# Elder Hart calmed -> the Knell, cut loose in three parts -> the great altar lit -> the Rite of the Rings -> Rootway
# used -> a lesser altar raised and a level built -> leaving with Noi -> the map -> home again.
#   python3 journey.py <site dir with play/ and map/> <out dir> [steps]
# Numbers (level, XP, rites, places reached) are printed and written to <out>/journey.json.
import sys, os, time, json
from playwright.sync_api import sync_playwright
SITE, OUT = sys.argv[1], sys.argv[2]; STEPS = sys.argv[3].split(',') if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
LOG = {'steps': [], 'numbers': {}}
def log(*a): print(*a, flush=True); LOG['steps'].append(' '.join(str(x) for x in a))
def want(s): return STEPS is None or s in STEPS

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': 1000, 'height': 640}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' and 'ReadPixels' not in m.text and 'GPU stall' not in m.text else None)
    n = [0]
    def shot(name, wait=0):
        if wait: time.sleep(wait)
        n[0] += 1; f = f'{OUT}/{n[0]:02d}_{name}.jpg'; pg.screenshot(path=f, quality=84, type='jpeg'); log('shot', f)
    def ev(js, arg=None):
        try: return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)
        except Exception as e: log('EVAL FAIL', str(e)[:300]); return None
    def until(js, t=120, step=0.5):
        t0 = time.time()
        while time.time() - t0 < t:
            try:
                if pg.evaluate(js): return True
            except Exception: pass
            time.sleep(step)
        log('TIMEOUT', js[:120]); return False
    def started():
        ok = until('window.__G && window.__G().S.started', 900, 1)
        ev('()=>{ __G().S.dtMax = 0.2; }')   # the test browser draws a few frames a second: let game time keep up in the scenes
        return ok
    def nums(tag):
        r = ev("""()=>{ const g=__G(), RS=g.RS, tv=JSON.parse(localStorage.getItem('eleven-altars.travel')||'{}'), pr=JSON.parse(localStorage.getItem('eleven-altars.progress')||'{}'), chs=JSON.parse(localStorage.getItem('eleven-altars.chapters')||'{}');
          return { place: g.PLACE, level: RS.level, xp: Math.round(RS.xp), rites: pr.learned||[], chapterRites: (chs.heartwood||{}).learned||[], reached: tv.reached||[], lit: tv.lit||[], freed: g.creatures.freedCount }; }""")
        LOG['numbers'][tag] = r; log('numbers', tag, json.dumps(r))
    # the witches at (x, z); the camera by hand (heights over the ground or the water there)
    def put(x, z, yaw=None):
        ev("""([x,z,yaw])=>{ const g=__G(), W=g.world; for (const w of [g.player, g.ally]) { w.pos.set(x+(w===g.ally?-1.8:0),0,z+(w===g.ally?-1.2:0)); w.pos.y=Math.max(W.h(w.pos.x,w.pos.z),(W.wlAt?W.wlAt(w.pos.x,w.pos.z):3)-0.9); w.vy=0; w.ground=true; w.soar=false; w.ringLast=null; } if (yaw!==null) g.S.camYaw=yaw; }""", [x, z, yaw])
    def cam(c):
        if c is None: ev('()=>{__G().S.shot=null}'); return
        ev("""(c)=>{ const g=__G(), W=g.world, H=(x,z)=>Math.max(W.h(x,z),W.wlAt?W.wlAt(x,z):3); g.S.shot={ p:[c[0],H(c[0],c[2])+c[1],c[2]], l:[c[3],H(c[3],c[5])+c[4],c[5]] }; }""", c)
    def S(js): return ev('()=>{ const g=__G(), S=g.ch.S; return ' + js + '; }')

    # ------------------------------------------------------------------ 1. Mirrormere: Noi, the map, the Heartwood offered
    if want('fly'):
        pg.goto('file://' + SITE + '/play/chapter-mirrormere.html#auto-laptop'); pg.evaluate('()=>localStorage.clear()')
        # what the witches carry from the first three chapters: the valley's rites (Vinecall among them), some XP, Mirrormere and Bogmire reached (so the Heartwood is next)
        pg.evaluate("""()=>{ localStorage.setItem('eleven-altars.progress', JSON.stringify({learned:['lantern','windcall','moonstep','vinecall'], kindled:[0,2,5,7]}));
          localStorage.setItem('eleven-altars.travel', JSON.stringify({at:'mirrormere', reached:['home','mirrormere','bogmire'], lit:['home','mirrormere','bogmire'], metNoi:true, visits:{}})); }""")
        pg.reload(); started(); time.sleep(3)
        ev("""()=>{ const g=__G(); for (let i=0;i<30;i++) g.R.award(g.RS,'cutEntity'); localStorage.setItem('eleven-altars.rules', JSON.stringify(g.R.save(g.RS))); }""")
        pg.reload(); started(); time.sleep(3); nums('mirrormere_before')
        until("__G().airship.state==='landed'", 60)
        ev("""()=>{ const g=__G(), a=g.airship; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); g.S.camPitch=0.2; g.S.camDist=7; }"""); time.sleep(3)
        ev('()=>__G().airship.talk()'); shot('mirrormere_noi_talks', 2.5)
        ev('()=>__G().airship.board()'); shot('mirrormere_boarding', 5)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        log('ticket carries xp', ev("()=>{ const t=JSON.parse(localStorage.getItem('eleven-altars.ticket')); return JSON.parse(t.saves['eleven-altars.rules']).xp; }"))
        until("!!document.querySelector('.tv .region[data-id=\"heartwood\"]')", 240, 1); time.sleep(3)
        log('map offers', ev("()=>[...document.querySelectorAll('.tv .region')].map(b=>b.dataset.id+':'+(b.disabled?'no':'yes'))"))
        shot('map_where_to', 1)
        ev("()=>document.querySelector('.tv .region[data-id=\"heartwood\"]').click()"); time.sleep(3); shot('map_heartwood_chosen', 1)
        ev("()=>document.querySelector('.tv .row .go').click()"); shot('map_flight', 4)
        until("location.href.includes('chapter-heartwood')", 180); time.sleep(2)
    # (for a quicker run: the same saves, straight onto the Heartwood's page)
    if STEPS is not None and 'setup' in STEPS:          # only when asked for by name
        pg.goto('file://' + SITE + '/play/chapter-heartwood.html'); pg.evaluate('()=>localStorage.clear()')
        pg.evaluate("""()=>{ localStorage.setItem('eleven-altars.progress', JSON.stringify({learned:['lantern','windcall','moonstep','vinecall'], kindled:[0,2,5,7]}));
          localStorage.setItem('eleven-altars.travel', JSON.stringify({at:'mirrormere', reached:['home','mirrormere','bogmire'], lit:['home','mirrormere','bogmire'], metNoi:true, visits:{}})); }""")
        pg.reload()
    # ------------------------------------------------------------------ 2. the Heartwood: arriving by airship
    if want('arrive'):
        if 'chapter-heartwood' not in pg.url: pg.goto('file://' + SITE + '/play/chapter-heartwood.html')
        log('at', pg.url[:160])
        until("!!document.querySelector('[data-q=\"laptop\"]')", 120); shot('heartwood_start_plate', 1)
        ev("()=>document.querySelector('[data-q=\"laptop\"]').click()"); started()
        shot('arriving_by_airship_1', 3); shot('arriving_by_airship_2', 4); shot('arriving_stepping_off', 4)
        until('!__G().airship.busy', 90); shot('arrived_title_card', 2.0); shot('arrived_lines', 5.5)
        nums('heartwood_after_arriving')
        ev('()=>{__G().S.bench=true}')    # pictures: the witches take no harm (the fights still play)
    # ------------------------------------------------------------------ 3. a beast, cursed, then calmed
    if want('beast'):
        c = ev("""()=>{ const g=__G(), S=g.ch.S, sp=S.spawn; let best=null, bd=1e9; for (const c of g.creatures.list) if (c.cursed && !c.great && c.sp==='deerhind') { const d=Math.hypot(c.x-sp.x,c.z-sp.z); if (d<bd) { bd=d; best=c; } } window.__b=best; return best && [best.sp, Math.round(best.x), Math.round(best.z)]; }""")
        log('beast', c)
        ev("""()=>{ const g=__G(), c=window.__b; c.state='peace'; c.home={x:c.x,z:c.z}; for (const w of [g.player,g.ally]) { w.pos.set(c.x-8+(w===g.ally?-2:0),0,c.z-6); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.camYaw=Math.atan2(c.x-g.player.pos.x, c.z-g.player.pos.z); }"""); time.sleep(1.5)
        ev("""()=>{ const g=__G(); clearInterval(window.__trk); window.__trk=setInterval(()=>{ const c=window.__b, y=g.world.h(c.x,c.z), a=Math.atan2(g.player.pos.x-c.x, g.player.pos.z-c.z)+0.7; g.S.shot={p:[c.x+Math.sin(a)*5.2,y+2.2,c.z+Math.cos(a)*5.2], l:[c.x,y+1.0,c.z]}; }, 80); window.__b.state='wander'; }""")
        shot('beast_cursed', 4)
        for k in range(60):
            if not ev('()=>window.__b.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, window.__b); }'); time.sleep(0.4)
        shot('beast_calming', 1.2); shot('beast_calmed_thanks', 3.5); shot('beast_wild_again', 4)
        ev('()=>{ clearInterval(window.__trk); __G().S.shot=null; }')
    # ------------------------------------------------------------------ 4. the Knell tolls: a ring of corruption through the trees
    if want('toll'):
        # first from above, the ring of the oldest trees and the forest round it; then on the ground as a ring runs past
        put(*S('[S.arch.foot.x+Math.cos(S.arch.a)*40, S.arch.foot.z+Math.sin(S.arch.a)*40, S.arch.yaw+Math.PI]'))
        cam(S('[S.ring.x+Math.cos(S.arch.a)*120, 70, S.ring.z+Math.sin(S.arch.a)*120, S.ring.x, 0, S.ring.z]'))
        time.sleep(3)
        ev('()=>{ const k=__G().ch.knell; k.tollT=0.1; }')
        shot('toll_struck', 1.6); shot('toll_ring_spreading', 2.0)
        log('turned by the toll', ev("()=>__G().ch.beasts.list.filter(c=>c.cursed && c.barT>0).length"))
        a2 = S('S.arch.a + 0.5')
        put(*S('[S.knell.x+Math.cos(S.arch.a+0.5)*95, S.knell.z+Math.sin(S.arch.a+0.5)*95, null]'))
        cam(S('[S.knell.x+Math.cos(S.arch.a+0.5)*118+Math.cos(S.arch.a+2.07)*14, 4.5, S.knell.z+Math.sin(S.arch.a+0.5)*118+Math.sin(S.arch.a+2.07)*14, S.knell.x+Math.cos(S.arch.a+0.5)*80, 1.5, S.knell.z+Math.sin(S.arch.a+0.5)*80]'))
        time.sleep(4); ev('()=>{ const k=__G().ch.knell; k.tollT=0.1; k.rings=[]; }')
        for k in range(4): shot('toll_ring_passing_%d' % (k + 1), 0.55)
        cam(None)
    # ------------------------------------------------------------------ 5. the high root arch, opened with Vinecall
    if want('arch'):
        put(*S('[S.arch.foot.x+Math.cos(S.arch.a)*3, S.arch.foot.z+Math.sin(S.arch.a)*3, S.arch.yaw+Math.PI]'))
        ev("()=>{ const g=__G(); g.S.camPitch=0.12; g.S.camDist=7; }")
        cam(S('[S.arch.foot.x+Math.cos(S.arch.a)*24, 8, S.arch.foot.z+Math.sin(S.arch.a)*24, S.arch.x, 10, S.arch.z]'))
        shot('arch_closed', 4)
        # a first Vinecall from the foot of the arch: the vine flings her up, and the arch's vines answer it
        r = ev("()=>{ const g=__G(); g.S.spell='vinecall'; g.S.shot=null; g.riteKey(); return [g.ch.ring.isOpen, g.player.vy]; }"); log('vinecall cast', r)
        cam(S('[S.arch.foot.x+Math.cos(S.arch.a)*24, 8, S.arch.foot.z+Math.sin(S.arch.a)*24, S.arch.x, 10, S.arch.z]'))
        shot('vinecall_flung_up', 0.8); shot('arch_vines_drawing_back', 2.0); shot('arch_open', 2.5)
        until('__G().player.ground', 20)
        # and through: the foot again, Vinecall facing in, steering in and holding jump to glide (as a player does)
        put(*S('[S.arch.foot.x+Math.cos(S.arch.a)*2, S.arch.foot.z+Math.sin(S.arch.a)*2, S.arch.yaw+Math.PI]')); time.sleep(1)
        ev("()=>{ const g=__G(); g.field.cd.vinecall=0; g.S.spell='vinecall'; g.player.yaw=g.S.camYaw; g.input.y=1; g.riteKey(); g.input.jump=true; }")
        cam(None); shot('vinecall_into_the_arch', 1.0)
        for k in range(16):
            time.sleep(0.25)
            if ev("()=>{ const g=__G(), S=g.ch.S; return Math.hypot(g.player.pos.x-S.ring.x, g.player.pos.z-S.ring.z) < S.ring.r-10; }"): break
        ev("()=>{ const g=__G(); g.input.y=0; g.input.jump=false; }")
        shot('through_the_arch', 1.5)
        log('inside the ring', ev("()=>{ const g=__G(), S=g.ch.S; return [Math.round(Math.hypot(g.player.pos.x-S.ring.x, g.player.pos.z-S.ring.z)), g.player.ringSide]; }"))
    # ------------------------------------------------------------------ 6. the Elder Hart, charging at every toll, calmed
    if want('hart'):
        ev("""()=>{ const g=__G(), h=g.ch.hart, S=g.ch.S; const a=Math.atan2(S.arch.inner.z-h.z, S.arch.inner.x-h.x); for (const w of [g.player,g.ally]) { w.pos.set(h.x+Math.cos(a)*16+(w===g.ally?2:0),0,h.z+Math.sin(a)*16); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } window.__hc=()=>{ const H=g.world.h(h.x,h.z); g.S.shot={p:[h.x+Math.cos(a+0.5)*26, H+8, h.z+Math.sin(a+0.5)*26], l:[h.x, H+5, h.z]}; }; window.__hc(); }"""); time.sleep(2)
        shot('elder_hart_cursed', 4)
        ev('()=>{ __G().ch.knell.tollT=0.1; }'); shot('elder_hart_charges_at_the_toll', 1.4); ev('()=>window.__hc()'); shot('elder_hart_charging', 1.0)
        ev("()=>{ const g=__G(), q=g.ch.hart; while (q.curse > 60) g.creatures.hit(q, 40, g.player.target); }")
        for k in range(40):
            if not ev('()=>__G().ch.hart.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, g.ch.hart); g.cast(g.ally, g.ch.hart); window.__hc(); }'); time.sleep(0.45)
        shot('elder_hart_calming', 1.2); shot('elder_hart_kneels', 3.5)
        nums('after_hart')
    # ------------------------------------------------------------------ 7. the Knell, cut loose in three parts
    if want('knell'):
        ev("""()=>{ const g=__G(), S=g.ch.S, k=g.ch.knell, a=Math.atan2(S.arch.inner.z-S.knell.z, S.arch.inner.x-S.knell.x); for (const w of [g.player,g.ally]) { w.pos.set(S.knell.x+Math.cos(a)*9+(w===g.ally?1.5:0),0,S.knell.z+Math.sin(a)*9); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.camYaw=a+Math.PI;
          window.__kc=()=>{ const H=g.world.h(S.knell.x,S.knell.z); g.S.shot={p:[S.knell.x+Math.cos(a+0.55)*17, H+6.5, S.knell.z+Math.sin(a+0.55)*17], l:[S.knell.x, H+3.2, S.knell.z]}; }; window.__kc(); }""")
        shot('knell_in_its_belfry', 3)
        until("__G().ch.knell.state==='fight'", 20); shot('knell_wakes', 1.5)
        for k in range(10): ev('()=>{ const g=__G(); g.blades.press(g.player); setTimeout(()=>g.blades.release(g.player), 80); }'); time.sleep(0.5); ev('()=>window.__kc()')
        shot('knell_roots_blades', 0.4)
        ev("()=>{ const k=__G().ch.knell; let n=0; while (k.phase===0 && n++<400) k.hit(30, true, 'blade'); }"); shot('knell_roots_cut', 2.5)
        ev('()=>{ __G().ch.knell.tollT=0.1; }'); shot('knell_tolls_in_the_fight', 1.8)
        for k in range(8): ev('()=>{ const g=__G(); g.cast(g.player, g.ch.knell); g.cast(g.ally, g.ch.knell); }'); time.sleep(0.45); ev('()=>window.__kc()')
        shot('knell_wrap_spells', 0.3)
        ev("()=>{ const k=__G().ch.knell; let n=0; while (k.phase===1 && n++<400) k.hit(30, false); }"); shot('knell_heart_bare', 2.5)
        ev('()=>{ const g=__G(); g.player.cd.ult=0; window.__ult(g.player); }'); shot('knell_great_ritual', 2.5)
        ev("()=>{ const k=__G().ch.knell; let r=null, n=0; while (k.phase===2 && r!=='banished' && n++<400) r=k.hit(80, true, 'great'); }")
        shot('knell_cut_loose_1', 1.2); shot('knell_cut_loose_2', 2.4)
        nums('after_knell')
    # ------------------------------------------------------------------ 8. the great altar lit, by the ruined chapel
    if want('altar_lit'):
        ev("""()=>{ const g=__G(), S=g.ch.S, G=S.great, O=S.oak, dx=G.x-O.x, dz=G.z-O.z, l=Math.hypot(dx,dz); for (const w of [g.player,g.ally]) { w.pos.set(G.x+dx/l*9+(w===g.ally?1.5:0),0,G.z+dz/l*9); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; }
          const H=g.world.h(G.x,G.z); g.S.shot={p:[G.x+dz/l*14+dx/l*3, H+6, G.z-dx/l*14+dz/l*3], l:[G.x, H+2.6, G.z]}; }""")
        until("__G().rests.isLit(__G().rests.byId('great-heartwood'))", 30); shot('great_altar_lighting', 2); shot('great_altar_lit', 6)
        nums('after_altar')
    # ------------------------------------------------------------------ 9. the Rite of the Rings
    if want('rite'):
        put(*S('[S.rings.x+Math.sin(S.rings.yaw)*-3, S.rings.z+Math.cos(S.rings.yaw)*-3, S.rings.yaw]'))
        cam(S('[S.rings.x+Math.sin(S.rings.yaw)*-5+2.5, 3.2, S.rings.z+Math.cos(S.rings.yaw)*-5+1.5, S.rings.x, 0.9, S.rings.z]'))
        shot('cut_trunk', 4)
        ev('()=>__G().riteKey()'); shot('rite_panel', 2)
        # from the heart out: turn each ring back to true (the ring outside it is dragged along)
        for i in range(5):
            st = ev('()=>__G().ch.rite.rig.steps.slice()'); k = st[i]
            dirn = 2 if k <= 5 else 3           # the column: 2 = turn back (◀), 3 = turn on (▶)
            clicks = k if k <= 5 else 10 - k
            for c in range(clicks):
                pg.click(f'#chRite .board > div > div > button:nth-of-type({i * 2 + (1 if dirn == 2 else 2)})'); time.sleep(0.35)
            if i == 0: shot('rite_heart_ring_true', 0.6)
        shot('rite_solved', 0.8); shot('rite_trunk_glows', 3.5)
        log('rite', ev('()=>[__G().ch.rite.solved, __G().ch.rite.rig.steps]'))
        nums('after_rite')
    # ------------------------------------------------------------------ 10. Rootway: into the oldest oak's roots, up in the belfry's clearing
    if want('rootway'):
        t = S("S.trees.find(t=>t.id==='oak')"); put(t['x'] + (t['exit']['x'] - t['x']) * 1.0, t['z'] + (t['exit']['z'] - t['z']) * 1.0, None)
        ev("()=>{ const g=__G(); g.S.shot=null; g.S.spell='rootway'; g.S.camPitch=0.22; g.S.camDist=8; }"); time.sleep(1)
        shot('rootway_tree_glows', 2.5)
        r = ev('()=>{ const g=__G(); g.riteKey(); return !!document.getElementById("chRoot"); }'); log('rootway panel', r)
        shot('rootway_choose', 1)
        ev("""()=>{ const b=[...document.querySelectorAll('#chRoot button')].find(b=>/belfry/i.test(b.textContent)); b && b.click(); }""")
        shot('rootway_into_the_roots', 0.5); shot('rootway_up_in_the_clearing', 2.5)
        log('after rootway', ev("()=>{ const g=__G(), S=g.ch.S; return [Math.round(Math.hypot(g.player.pos.x-S.ring.x, g.player.pos.z-S.ring.z)), g.player.ringSide]; }"))
        shot('rootway_clearing_freed', 3)
    # ------------------------------------------------------------------ 11. a lesser altar raised, and a level built
    if want('level'):
        ev("()=>{ const g=__G(); g.S.shot=null; const o=g.rests.byId('heartwood-lesser-1'); window.__la=o; for (const w of [g.player,g.ally]) { w.pos.set(o.x+Math.sin(o.rot)*2.6+(w===g.ally?1.6:0),0,o.z+Math.cos(o.rot)*2.6); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.camYaw=o.rot+Math.PI; g.S.camPitch=0.3; g.S.camDist=6; }")
        ev("""()=>{ const g=__G(), o=window.__la, y=g.world.h(o.x,o.z); g.S.shot={p:[o.x+Math.sin(o.rot+0.6)*5, y+2.2, o.z+Math.cos(o.rot+0.6)*5], l:[o.x,y+0.6,o.z]}; }""")
        shot('lesser_altar_asleep', 3)
        ev('()=>__G().riteKey()'); shot('lesser_altar_rising', 0.8); shot('lesser_altar_raised', 2.5)
        ev("()=>{ const g=__G(); let n=0; while (!g.levelUp.ready() && n++ < 60) g.R.award(g.RS, 'cutEntity'); }")
        until("__G().altarLabel()==='Build the altar'", 60); shot('build_the_altar_button', 1.5)
        ev('()=>{__G().S.shot=null}')
        ev('()=>__G().riteKey()')
        until("!!document.querySelector('#altar-workshop-host') && document.querySelector('#altar-workshop-host').style.display === '' && !!window.__W", 120)
        until("(() => { const r = document.querySelector('#altar-workshop-host').shadowRoot; return r.querySelectorAll('.th').length > 0 && !r.querySelector('.pic.wait') && !r.querySelector('#loading'); })()", 200)
        time.sleep(2); shot('workshop_level_up', 1)
        ids = ev("()=>[...document.querySelector('#altar-workshop-host').shadowRoot.querySelectorAll('.th')].map(t=>t.dataset.id)"); log('pieces offered', ids)
        want_ids = [i for i in (ids or []) if i and ('look_' in i or i == 'candle')][:4] or (ids or [])[:3]
        spots = [(-0.12, 0.3), (0.22, 0.24), (0.0, 0.02), (0.1, 0.32)]
        for k, pid in enumerate(want_ids):
            x, z = spots[k % len(spots)]
            try:
                pg.click(f'#altar-workshop-host .th[data-id="{pid}"]'); time.sleep(0.8)
                sx, sy = pg.evaluate('([x, y, z]) => __W.project(x, y, z)', [x, 0.73, z]); pg.mouse.move(sx - 4, sy - 4); time.sleep(0.15); pg.mouse.move(sx, sy); time.sleep(0.6); pg.mouse.click(sx, sy); time.sleep(1.2)
            except Exception as e: log('place fail', pid, str(e)[:120])
        shot('workshop_pieces_set', 1.5)
        try: pg.click('#altar-workshop-host #lvlp .go')
        except Exception as e: log('go fail', str(e)[:120])
        until("!!document.querySelector('#altar-workshop-host').shadowRoot.querySelector('#grew')", 120); shot('level_built_growth', 1.5)
        try: pg.click('#altar-workshop-host #grew .done')
        except Exception as e: log('done fail', str(e)[:120])
        until("document.querySelector('#altar-workshop-host').style.display === 'none'", 60)
        ev("""()=>{ const g=__G(), o=window.__la, y=g.world.h(o.x,o.z); g.S.shot={p:[o.x+Math.sin(o.rot+0.5)*3.6, y+1.9, o.z+Math.cos(o.rot+0.5)*3.6], l:[o.x,y+0.7,o.z]}; }""")
        shot('lesser_altar_built', 4); ev('()=>{__G().S.shot=null}')
        nums('after_level')
    # ------------------------------------------------------------------ 12. leaving with Noi
    if want('leave'):
        ev("""()=>{ const g=__G(), a=g.airship; g.S.shot=null; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); g.S.camPitch=0.2; g.S.camDist=7; return a.state; }"""); time.sleep(4)
        until("__G().airship.state==='landed'", 60)
        ev('()=>__G().airship.talk()'); shot('leaving_noi_talks', 2.5)
        nums('heartwood_before_leaving')
        ev("()=>{ const g=__G(), a=g.airship; g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); }")
        ev('()=>__G().airship.board()'); shot('leaving_boarding', 5); shot('leaving_lifting', 6)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        until("!!document.querySelector('.tv .region[data-id=\"home\"]')", 240, 1); time.sleep(3)
        log('map offers', ev("()=>[...document.querySelectorAll('.tv .region')].map(b=>b.dataset.id+':'+(b.disabled?'no':'yes'))"))
        shot('map_from_the_heartwood', 1)
        ev("()=>document.querySelector('.tv .region[data-id=\"home\"]').click()"); time.sleep(3); ev("()=>document.querySelector('.tv .row .go').click()"); shot('map_flight_home', 4)
        until("location.href.includes('eleven-altars')", 180); time.sleep(2)
        until("!!document.querySelector('[data-q=\"laptop\"]')", 120); ev("()=>document.querySelector('[data-q=\"laptop\"]').click()"); started()
        shot('home_arriving', 4)
        if not until('!__G().airship.busy', 400, 2): log('airship', ev('()=>{ const a=__G().airship; return [a.state, +a.t.toFixed(1), __G().S.t]; }'))
        shot('home_again', 3)
        nums('home_after')
    LOG['errors'] = errs
    json.dump(LOG, open(OUT + '/journey.json', 'w'), indent=1)
    log('ERRORS', len(errs)); [log(e) for e in errs[:30]]
    b.close()
