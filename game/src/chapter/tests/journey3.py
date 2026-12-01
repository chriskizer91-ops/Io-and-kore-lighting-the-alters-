# The whole of Chapter III, played in the test browser, with a picture at every step (docs/slips/chapter3.md, Done means):
# Mirrormere (done) -> Noi -> the map -> Bogmire Fen by airship (arriving, the title card) -> a beast cursed and calmed
# -> the drowned thickets and the web -> Reedbreath under the thickets -> Old Gulp, calmed -> the Lantern Choir woken,
# fought in three parts and cut loose -> the great altar lit -> the Rite of the Rush-Lights -> Featherfoot on the black
# mire -> a lesser altar raised and a level built -> leaving with Noi -> the map -> back to Mirrormere.
#   python3 journey3.py <site dir with play/ and map/> <out dir> [steps]
# Numbers (level, XP, rites, places reached, altars lit) are printed and written to <out>/journey.json.
import sys, os, time, json, math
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
        ev('()=>{ __G().S.dtMax = 0.2; }')
        return ok
    def nums(tag):
        r = ev("""()=>{ const g=__G(), RS=g.RS, tv=JSON.parse(localStorage.getItem('eleven-altars.travel')||'{}'), chs=JSON.parse(localStorage.getItem('eleven-altars.chapters')||'{}');
          return { place: g.PLACE, level: RS.level, xp: Math.round(RS.xp), rites: g.progress().learned, chapterRites: { mirrormere: (chs.mirrormere||{}).learned||[], bogmire: (chs.bogmire||{}).learned||[] }, reached: tv.reached||[], lit: tv.lit||[], freed: g.creatures.freedCount }; }""")
        LOG['numbers'][tag] = r; log('numbers', tag, json.dumps(r))
    # place the witches (on the ground or the water) and the camera by hand: heights over the ground or the water
    def put(x, z, yaw=None):
        ev("""([x,z,yaw])=>{ const g=__G(), W=g.world; for (const w of [g.player, g.ally]) { w.pos.set(x+(w===g.ally?-1.8:0),0,z+(w===g.ally?-1.2:0)); w.pos.y=Math.max(W.h(w.pos.x,w.pos.z),W.wlAt(w.pos.x,w.pos.z)-0.9); w.vy=0; w.ground=true; w.soar=false; } if (yaw!==null) g.S.camYaw=yaw; }""", [x, z, yaw])
    def cam(c):
        if c is None: ev('()=>{__G().S.shot=null}'); return
        ev("""(c)=>{ const g=__G(), W=g.world, H=(x,z)=>Math.max(W.h(x,z),W.wlAt(x,z)); g.S.shot={ p:[c[0],H(c[0],c[2])+c[1],c[2]], l:[c[3],H(c[3],c[5])+c[4],c[5]] }; }""", c)
    def S(): return ev("""()=>{ const S=__G().ch.S, r=o=>o&&[o.x,o.z]; return {spawn:r(S.spawn), landing:r(S.landing), heart:r(S.heart), wl:S.heart.wl, face:S.heart.face, ring:r(S.ring), gulp:r(S.gulp), choir:r(S.choir), dive:r(S.dive), mire:r(S.mire), mireR:S.mire&&S.mire.r, huts:r(S.huts)}; }""")
    def walk(dx, dz, secs):   # hold the stick toward (dx, dz) in world terms (the camera's yaw turns it)
        ev("""([dx,dz])=>{ const g=__G(), a=Math.atan2(dx,dz)-g.S.camYaw; g.input.x=-Math.sin(a); g.input.y=Math.cos(a); }""", [dx, dz]); time.sleep(secs); ev('()=>{ const g=__G(); g.input.x=0; g.input.y=0; }')

    # ------------------------------------------------------------------ 1. Mirrormere, done: Noi offers Bogmire
    if want('mirrormere'):
        pg.goto('file://' + SITE + '/play/chapter-mirrormere.html#auto-laptop'); pg.evaluate('()=>localStorage.clear()')
        # what the witches bring from the first two chapters: the valley's three rites, Mirrormere's Reedbreath, Mirrormere lit
        pg.evaluate("""()=>{ localStorage.setItem('eleven-altars.progress', JSON.stringify({learned:['lantern','windcall','moonstep'], kindled:[0,2,5]}));
          localStorage.setItem('eleven-altars.chapters', JSON.stringify({ mirrormere: { learned:['reedbreath'], done:{ queen:true, falsemoon:true, stillmere:true }, found:[], said:{}, gear:[] } }));
          localStorage.setItem('eleven-altars.travel', JSON.stringify({ at:'mirrormere', reached:['home','mirrormere'], lit:['home','mirrormere'], metNoi:true })); }""")
        pg.reload(); started(); time.sleep(4)
        ev("""()=>{ const g=__G(); for (let i=0;i<30;i++) g.R.award(g.RS,'cutEntity'); localStorage.setItem('eleven-altars.rules', JSON.stringify(g.R.save(g.RS))); }""")
        pg.reload(); started(); time.sleep(4); nums('mirrormere_before')
        until("__G().airship.state==='landed'", 60)
        ev("""()=>{ const g=__G(), a=g.airship; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); g.S.camPitch=0.2; g.S.camDist=7; }"""); time.sleep(3)
        ev('()=>__G().airship.talk()'); shot('mirrormere_noi_talks', 2.5)
        ev('()=>__G().airship.board()'); shot('mirrormere_boarding', 5)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        until("!!document.querySelector('.tv .region[data-id=\"bogmire\"]')", 240, 1); time.sleep(3)
        shot('map_where_to', 1)
        log('bogmire on the map', ev("()=>{ const b=document.querySelector('.tv .region[data-id=\"bogmire\"]'); return [b.disabled, b.textContent]; }"))
        ev("()=>document.querySelector('.tv .region[data-id=\"bogmire\"]').click()"); time.sleep(3); shot('map_bogmire_chosen', 1)
        ev("()=>document.querySelector('.tv .row .go').click()"); shot('map_flight', 4)
        until("location.href.includes('chapter-bogmire')", 180); time.sleep(2)
    # ------------------------------------------------------------------ 2. Bogmire: arriving by airship
    if want('arrive'):
        if 'chapter-bogmire' not in pg.url:
            pg.goto('file://' + SITE + '/play/chapter-bogmire.html')
        log('at', pg.url[:160])
        until("!!document.querySelector('[data-q=\"laptop\"]')", 120); shot('bogmire_start_plate', 1)
        ev("()=>document.querySelector('[data-q=\"laptop\"]').click()"); started()
        shot('arriving_by_airship_1', 3); shot('arriving_by_airship_2', 4); shot('arriving_stepping_off', 4)
        until('!__G().airship.busy', 90); shot('arrived_title_card', 2.0); shot('arrived_lines', 5.5)
        nums('bogmire_after_arriving')
        ev('()=>{__G().S.bench=true}')    # pictures: the witches take no harm (the fights still play)
    s = S()
    hx, hz = s['heart']; f = s['face']; wl = s['wl']
    def P(r, a=0.0): return [hx + math.sin(f + a) * r, hz + math.cos(f + a) * r]
    # ------------------------------------------------------------------ 3. a beast, cursed, then calmed
    if want('beast'):
        c = ev("""()=>{ const g=__G(), S=g.ch.S, sp=S.spawn; let best=null, bd=1e9; for (const c of g.creatures.list) if (c.cursed && !c.great && (c.sp==='toad'||c.sp==='bittern'||c.sp==='bogcap')) { const d=Math.hypot(c.x-sp.x,c.z-sp.z); if (d<bd) { bd=d; best=c; } } window.__b=best; return best && [best.sp, Math.round(best.x), Math.round(best.z)]; }""")
        log('beast', c)
        ev("""()=>{ const g=__G(), c=window.__b; c.state='peace'; c.home={x:c.x,z:c.z}; for (const w of [g.player,g.ally]) { w.pos.set(c.x-6+(w===g.ally?-2:0),0,c.z-5); w.pos.y=Math.max(g.world.h(w.pos.x,w.pos.z),g.world.wlAt(w.pos.x,w.pos.z)-0.9); } g.S.camYaw=Math.atan2(c.x-g.player.pos.x, c.z-g.player.pos.z); }"""); time.sleep(1.5)
        ev("""()=>{ const g=__G(); clearInterval(window.__trk); window.__trk=setInterval(()=>{ const c=window.__b, k=c.S.top>0.6?1:0.45, y=Math.max(c.y,g.world.h(c.x,c.z)); g.S.shot={p:[c.x+2.2*k+0.9,y+1.1*k+0.35,c.z+1.8*k+0.8], l:[c.x,y+c.S.top*0.6,c.z]}; }, 80); window.__b.state='wander'; }""")
        shot('beast_cursed', 4)
        for k in range(60):
            if not ev('()=>window.__b.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, window.__b); }'); time.sleep(0.4)
        shot('beast_calming', 1.2); shot('beast_calmed_thanks', 3.5); shot('beast_wild_again', 4)
        ev('()=>{ clearInterval(window.__trk); __G().S.shot=null; }')
    # ------------------------------------------------------------------ 4. the dark heart: the thickets hold, the web turns them back
    if want('band'):
        o = P(82); put(o[0], o[1], f + math.pi); time.sleep(2)
        cam([*P(92, 0.25)[:1], 6, *P(92, 0.25)[1:], hx, 2, hz]); shot('dark_heart_from_outside', 3)
        # swim into the thickets: they hold her at the surface
        ev('()=>{__G().S.shot=null; __G().S.camPitch=0.18; __G().S.camDist=7;}')
        walk(hx - o[0], hz - o[1], 12)
        d = ev("()=>{ const g=__G(), S=g.ch.S; return Math.round(Math.hypot(g.player.pos.x-S.heart.x, g.player.pos.z-S.heart.z)*10)/10; }"); log('swam at the thickets, distance from the middle', d)
        shot('thickets_hold', 1)
        # in the air: the web turns her back
        ev("""([x,z,y])=>{ const g=__G(); g.S.shot=null; g.player.pos.set(x,y,z); g.player.ground=false; g.player.soar=true; g.player.vy=0; g.player.flyV=null; }""", [*P(110), wl + 22])
        walk(hx - P(110)[0], hz - P(110)[1], 8)
        d = ev("()=>{ const g=__G(), S=g.ch.S; return [Math.round(Math.hypot(g.player.pos.x-S.heart.x, g.player.pos.z-S.heart.z)*10)/10, Math.round(g.player.pos.y)]; }"); log('flew at the web, distance and height', d)
        shot('web_turns_back', 0.5)
        o = P(72); put(o[0], o[1], f + math.pi); time.sleep(3)
    # ------------------------------------------------------------------ 5. Reedbreath: under the drowned thickets
    if want('dive'):
        o = P(72); put(o[0], o[1], f + math.pi)
        ev("()=>{ const g=__G(); g.S.shot=null; g.S.spell='reedbreath'; g.S.camPitch=0.12; g.S.camDist=6; }"); time.sleep(1)
        r = ev('()=>{ const g=__G(); g.riteKey(); return [g.S.spell, g.progress().learned, g.ch.learned()]; }'); log('reedbreath cast', r)
        shot('reedbreath_cast', 1.5)
        walk(hx - o[0], hz - o[1], 3); shot('reedbreath_sinking', 1)
        walk(hx - o[0], hz - o[1], 6); shot('under_the_thickets', 0.5)
        walk(hx - o[0], hz - o[1], 8)
        st = ev("()=>{ const g=__G(), S=g.ch.S, p=g.player.pos; return { d: Math.round(Math.hypot(p.x-S.heart.x, p.z-S.heart.z)*10)/10, feetUnderWater: +(S.heart.wl-p.y).toFixed(2), diving: g.ch.diving() }; }"); log('after the dive', st)
        shot('under_the_black_water', 0.5)
        walk(hx - o[0], hz - o[1], 8)
        # up onto the island
        ev("()=>{ const g=__G(), S=g.ch.S, p=g.player.pos; return Math.round(Math.hypot(p.x-S.heart.x,p.z-S.heart.z)); }")
        i = P(22); put(i[0], i[1], f + math.pi); time.sleep(3)
        shot('inside_the_dark_heart', 2)
        nums('in_the_heart')
    # ------------------------------------------------------------------ 6. Old Gulp
    if want('gulp'):
        ev("""()=>{ const g=__G(), q=g.ch.gulp; q.state='wander'; const S=g.ch.S, a=S.heart.face+0.6; for (const w of [g.player,g.ally]) { w.pos.set(q.x+Math.sin(a)*13+(w===g.ally?2:0),0,q.z+Math.cos(a)*13); w.pos.y=g.world.h(w.pos.x,w.pos.z); } }"""); time.sleep(2)
        ev("""()=>{ const g=__G(), q=g.ch.gulp, H=(x,z)=>Math.max(g.world.h(x,z),g.world.wlAt(x,z)), a=g.ch.S.heart.face+0.9; window.__gc=()=>{ g.S.shot={p:[q.x+Math.sin(a)*17,H(q.x,q.z)+5,q.z+Math.cos(a)*17], l:[q.x,H(q.x,q.z)+1.6,q.z]}; }; window.__gc(); }""")
        shot('old_gulp_cursed', 5)
        ev("()=>{ const g=__G(), q=g.ch.gulp; while (q.curse > 60) g.creatures.hit(q, 40, g.player.target); }")
        for k in range(40):
            if not ev('()=>__G().ch.gulp.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, g.ch.gulp); g.cast(g.ally, g.ch.gulp); window.__gc(); }'); time.sleep(0.45)
        shot('old_gulp_calming', 1.5); shot('old_gulp_blinks', 3.5)
    # ------------------------------------------------------------------ 7. the Lantern Choir
    if want('choir'):
        i = P(31, math.pi); put(i[0], i[1], f)
        ev("""()=>{ const g=__G(), S=g.ch.S, m=g.ch.choir, a=S.heart.face+Math.PI; window.__cc=()=>{ const H=S.heart.wl; g.S.shot={p:[S.heart.x+Math.sin(a+0.55)*20, H+6, S.heart.z+Math.cos(a+0.55)*20], l:[m.pos.x, H+5, m.pos.z]}; }; window.__cc(); }""")
        until("['waking','fight'].includes(__G().ch.choir.state)", 30); shot('choir_wakes', 1.5)
        until("__G().ch.choir.state==='fight'", 20); shot('choir_fight', 1.5)
        ev("()=>{ const g=__G(), m=g.ch.choir; for (const w of [g.player,g.ally]) { const a=Math.atan2(w.pos.x-m.pos.x, w.pos.z-m.pos.z); w.pos.x=m.pos.x+Math.sin(a)*7; w.pos.z=m.pos.z+Math.cos(a)*7; w.pos.y=Math.max(g.world.h(w.pos.x,w.pos.z),g.world.wlAt(w.pos.x,w.pos.z)-0.9); } }")
        for k in range(10): ev('()=>{ const g=__G(); g.blades.press(g.player); setTimeout(()=>g.blades.release(g.player), 80); }'); time.sleep(0.5); ev('()=>window.__cc()')
        log('choir after blades', ev("()=>{ const m=__G().ch.choir; return [m.phase, Math.round(m.hp), m.freed]; }"))
        shot('choir_strings_blades', 0.5)
        ev("()=>{ const m=__G().ch.choir; while (m.phase===0) m.hit(60, true, 'blade'); }"); shot('choir_spokes', 2.5)
        for k in range(8): ev('()=>{ const g=__G(); g.cast(g.player, g.ch.choir); g.cast(g.ally, g.ch.choir); }'); time.sleep(0.45); ev('()=>window.__cc()')
        shot('choir_spells', 0.3)
        ev("()=>{ const m=__G().ch.choir; while (m.phase===1) m.hit(60, false); }"); shot('choir_heart', 2.5)
        log('choir before the great ritual', ev("()=>{ const m=__G().ch.choir; return [m.phase, Math.round(m.hp), m.freed]; }"))
        ev('()=>{ const g=__G(); g.player.cd.ult=0; window.__ult(g.player); }'); shot('choir_great_ritual', 2.5)
        ev("()=>{ const m=__G().ch.choir; let r=null; while (m.phase===2 && r!=='banished') r=m.hit(80, true, 'great'); }")
        shot('choir_cut_loose_1', 1.2); shot('choir_cut_loose_2', 2.2)
        ev("""()=>{ const g=__G(), S=g.ch.S, a=S.heart.face; g.S.shot={p:[S.heart.x+Math.sin(a+0.4)*15, S.heart.wl+5, S.heart.z+Math.cos(a+0.4)*15], l:[S.altar.x, S.heart.wl+2.6, S.altar.z]}; }""")
        until("__G().rests.isLit(__G().rests.byId('great-bogmire'))", 30); shot('great_altar_lighting', 2); shot('great_altar_lit', 6)
        o = P(140, 0.2); cam([o[0], 50, o[1], hx, 2, hz]); shot('the_web_has_fallen', 3)
        nums('after_choir')
    # ------------------------------------------------------------------ 8. the Rite of the Rush-Lights
    if want('rite'):
        r = ev("()=>{ const S=__G().ch.S; return [S.ring.x, S.ring.z]; }")
        put(r[0] + 3.5, r[1] + 3.5, math.atan2(-3.5, -3.5))
        cam([r[0] + 7, 2.6, r[1] + 6, r[0], 1.1, r[1]]); shot('rush_lights', 4)
        ev('()=>__G().riteKey()'); shot('rite_panel', 2)
        # the presses that make every flame stand (each press flips a pole and its two neighbours)
        presses = ev("""()=>{ const L=__G().ch.rite.ring.lit.slice(); for (let m=0;m<128;m++) { const t=L.slice(); for (let k=0;k<7;k++) if (m>>k&1) for (const j of [k-1,k,k+1]) t[(j+7)%7]=!t[(j+7)%7]; if (t.every(Boolean)) return [0,1,2,3,4,5,6].filter(k=>m>>k&1); } return null; }""")
        log('rite presses', presses)
        for i, k in enumerate(presses or []):
            pg.click(f'#chRite .board button[aria-label="Light pole {k + 1}"]'); time.sleep(1.1)
            if i == 0: shot('rite_first_pole_lit', 0.3)
        shot('rite_solved', 0.8); cam([r[0] + 7, 2.6, r[1] + 6, r[0], 1.1, r[1]]); shot('rush_lights_all_standing', 3.5)
        nums('after_rite')
    # ------------------------------------------------------------------ 9. Featherfoot on the black mire
    if want('feather'):
        s2 = S(); mx, mz = s2['mire']; R = s2['mireR']; hx2, hz2 = s2['huts']
        a = math.atan2(hx2 - mx, hz2 - mz)
        put(mx - math.sin(a) * (R + 4), mz - math.cos(a) * (R + 4), a); ev('()=>{ const g=__G(); g.S.shot=null; g.S.camPitch=0.2; g.S.camDist=6.5; }'); time.sleep(2)
        walk(math.sin(a), math.cos(a), 5)
        d = ev("([x,z])=>{ const g=__G(), p=g.player.pos; return { inMire: Math.round(Math.hypot(p.x-x,p.z-z)), sunk: +(g.player._mire||0).toFixed(2) }; }", [mx, mz]); log('walked into the mire for 5 s', d)
        shot('mire_sucks_at_feet', 0.3)
        walk(math.sin(a), math.cos(a), 5)
        d1 = ev("([x,z])=>{ const g=__G(), p=g.player.pos; return Math.round(Math.hypot(p.x-x,p.z-z)*10)/10; }", [mx, mz])
        ev("()=>{ const g=__G(); g.S.spell='featherfoot'; g.riteKey(); }"); shot('featherfoot_cast', 1.2)
        walk(math.sin(a), math.cos(a), 5)
        d2 = ev("([x,z])=>{ const g=__G(), p=g.player.pos; return { fromMiddle: Math.round(Math.hypot(p.x-x,p.z-z)*10)/10, sunk: +(g.player._mire||0).toFixed(2) }; }", [mx, mz]); log('mire: before Featherfoot', d1, 'after 5 s with it', d2)
        shot('featherfoot_on_the_mire', 0.3)
        walk(math.sin(a), math.cos(a), 6); shot('the_peat_cutters_huts', 1)
    # ------------------------------------------------------------------ 10. a lesser altar raised, and a level built
    if want('altar'):
        ev("()=>{ const g=__G(); g.S.shot=null; const o=g.rests.byId('bogmire-lesser-1'); window.__la=o; for (const w of [g.player,g.ally]) { w.pos.set(o.x+Math.sin(o.rot)*2.6+(w===g.ally?1.6:0),0,o.z+Math.cos(o.rot)*2.6); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=o.rot+Math.PI; g.S.camPitch=0.3; g.S.camDist=6; }")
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
        ids = ev("()=>[...document.querySelector('#altar-workshop-host').shadowRoot.querySelectorAll('.th')].map(t=>t.dataset.id).slice(0,40)"); log('workshop pieces', ids)
        for pid, x, z in [('bottle', -0.12, 0.3), ('look_rushlight', 0.2, 0.26), ('look_toadskull', 0.0, 0.04), ('look_bogmyrtle', -0.2, 0.06)]:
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
    # ------------------------------------------------------------------ 11. leaving with Noi, back to Mirrormere
    if want('leave'):
        ev("""()=>{ const g=__G(), a=g.airship; g.S.shot=null; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); g.S.camPitch=0.2; g.S.camDist=7; return a.state; }"""); time.sleep(4)
        until("__G().airship.state==='landed'", 90)
        ev('()=>__G().airship.talk()'); shot('leaving_noi_talks', 2.5)
        nums('bogmire_before_leaving')
        ev("()=>{ const g=__G(), a=g.airship; g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); }")
        ev('()=>__G().airship.board()'); shot('leaving_boarding', 5); shot('leaving_lifting', 6)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        until("!!document.querySelector('.tv .region[data-id=\"mirrormere\"]')", 240, 1); time.sleep(3); shot('map_from_bogmire', 1)
        log('map from Bogmire', ev("()=>[...document.querySelectorAll('.tv .region')].slice(0,5).map(b=>[b.dataset.id, b.disabled, b.querySelector('small').textContent])"))
        ev("()=>document.querySelector('.tv .region[data-id=\"mirrormere\"]').click()"); time.sleep(3); ev("()=>document.querySelector('.tv .row .go').click()"); shot('map_flight_back', 4)
        until("location.href.includes('chapter-mirrormere')", 180); time.sleep(2)
        until("!!document.querySelector('[data-q=\"laptop\"]')", 120); ev("()=>document.querySelector('[data-q=\"laptop\"]').click()"); started()
        shot('mirrormere_arriving', 4)
        if not until('!__G().airship.busy', 400, 2): log('airship', ev('()=>{ const a=__G().airship; return [a.state, +a.t.toFixed(1), __G().S.t]; }'))
        shot('mirrormere_again', 3)
        nums('mirrormere_after')
    LOG['errors'] = errs
    json.dump(LOG, open(OUT + '/journey.json', 'w'), indent=1)
    log('ERRORS', len(errs)); [log(e) for e in errs[:30]]
    b.close()
