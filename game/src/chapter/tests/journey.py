# The whole of Chapter II, played in the test browser, with a picture at every step (docs/slips/chapter2.md, Done means):
# the home valley -> Noi -> the map -> Mirrormere by airship (arriving, the title card) -> a beast cursed and calmed ->
# Stillwater -> the False Moon, cut loose -> the great altar lit -> the rite of the standing stones -> Reedbreath under
# the water -> a lesser altar raised and a level built -> leaving with Noi -> the map -> home again.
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
          return { place: g.PLACE, level: RS.level, xp: Math.round(RS.xp), rites: pr.learned||[], chapterRites: (chs.mirrormere||{}).learned||[], reached: tv.reached||[], lit: tv.lit||[], freed: g.creatures.freedCount }; }""")
        LOG['numbers'][tag] = r; log('numbers', tag, json.dumps(r))
    # place the witches, and the camera by hand: cam = [px, up, pz, lx, lup, lz] (heights over the ground or the water)
    def put(x, z, yaw=None):
        ev("""([x,z,yaw])=>{ const g=__G(), W=g.world; for (const w of [g.player, g.ally]) { w.pos.set(x+(w===g.ally?-1.8:0),0,z+(w===g.ally?-1.2:0)); w.pos.y=Math.max(W.h(w.pos.x,w.pos.z),(W.WL??3)-0.9); w.vy=0; w.ground=true; w.soar=false; } if (yaw!==null) g.S.camYaw=yaw; }""", [x, z, yaw])
    def cam(c):
        if c is None: ev('()=>{__G().S.shot=null}'); return
        ev("""(c)=>{ const g=__G(), W=g.world, H=(x,z)=>Math.max(W.h(x,z),(W.WL??3)); g.S.shot={ p:[c[0],H(c[0],c[2])+c[1],c[2]], l:[c[3],H(c[3],c[5])+c[4],c[5]] }; }""", c)

    # ------------------------------------------------------------------ 1. the home valley: Noi lands, they board
    if want('home'):
        pg.goto('file://' + SITE + '/play/eleven-altars.html#auto-laptop'); pg.evaluate('()=>localStorage.clear()'); pg.reload()
        started(); time.sleep(4)
        # a little progress to carry: three rites learned, some XP
        ev("""()=>{ const g=__G(); localStorage.setItem('eleven-altars.progress', JSON.stringify({learned:['lantern','windcall','moonstep'], kindled:[0,2,5]})); for (let i=0;i<12;i++) g.R.award(g.RS,'cutEntity'); localStorage.setItem('eleven-altars.rules', JSON.stringify(g.R.save(g.RS))); }""")
        pg.reload(); started(); time.sleep(3); nums('home_before')
        ev('()=>{ const a=__G().airship; a.arrive({ far: 30, time: 2 }); }'); time.sleep(6)
        ev("""()=>{ const g=__G(), a=g.airship; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); }"""); time.sleep(3)
        ev('()=>__G().airship.talk()'); shot('home_noi_talks', 2.5)
        ev('()=>__G().airship.board()'); shot('home_boarding', 5); shot('home_lifting', 6)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        until("!!document.querySelector('.tv .region[data-id=\"mirrormere\"]')", 240, 1); time.sleep(3)
        shot('map_where_to', 1)
        ev("()=>document.querySelector('.tv .region[data-id=\"mirrormere\"]').click()"); time.sleep(3); shot('map_mirrormere_chosen', 1)
        ev("()=>document.querySelector('.tv .row .go').click()"); shot('map_flight', 4)
        until("location.href.includes('chapter-mirrormere')", 180); time.sleep(2)
    # ------------------------------------------------------------------ 2. Mirrormere: arriving by airship
    if want('arrive'):
        if 'chapter-mirrormere' not in pg.url: pg.goto('file://' + SITE + '/play/chapter-mirrormere.html')
        log('at', pg.url[:160])
        until("!!document.querySelector('[data-q=\"laptop\"]')", 120); shot('mirrormere_start_plate', 1)
        ev("()=>document.querySelector('[data-q=\"laptop\"]').click()"); started()
        shot('arriving_by_airship_1', 3); shot('arriving_by_airship_2', 4); shot('arriving_stepping_off', 4)
        until('!__G().airship.busy', 90); shot('arrived_title_card', 2.0); shot('arrived_lines', 5.5)
        nums('mirrormere_after_arriving')
        ev('()=>{__G().S.bench=true}')    # pictures: the witches take no harm (the fights still play)
    # ------------------------------------------------------------------ 3. a beast, cursed, then calmed
    if want('beast'):
        c = ev("""()=>{ const g=__G(), S=g.ch.S, sp=S.spawn; let best=null, bd=1e9; for (const c of g.creatures.list) if (c.cursed && !c.great && (c.sp==='heron'||c.sp==='elkbull'||c.sp==='elkcow') ) { const d=Math.hypot(c.x-sp.x,c.z-sp.z); if (d<bd) { bd=d; best=c; } } window.__b=best; return best && [best.sp, Math.round(best.x), Math.round(best.z)]; }""")
        log('beast', c)
        ev("""()=>{ const g=__G(), c=window.__b; c.state='peace'; c.home={x:c.x,z:c.z}; for (const w of [g.player,g.ally]) { w.pos.set(c.x-8+(w===g.ally?-2:0),0,c.z-6); w.pos.y=Math.max(g.world.h(w.pos.x,w.pos.z),2.1); } g.S.camYaw=Math.atan2(c.x-g.player.pos.x, c.z-g.player.pos.z); }"""); time.sleep(1.5)
        # the camera keeps to the beast as it moves (it wanders, and the lake's pull drags it)
        ev("""()=>{ const g=__G(); clearInterval(window.__trk); window.__trk=setInterval(()=>{ const c=window.__b, y=Math.max(c.y,g.world.h(c.x,c.z)); g.S.shot={p:[c.x+2.9,y+1.5,c.z+2.3], l:[c.x-0.6,y+0.8,c.z-0.5]}; }, 80); window.__b.state='wander'; }""")
        shot('beast_cursed', 4)
        for k in range(60):
            if not ev('()=>window.__b.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, window.__b); }'); time.sleep(0.4)
        shot('beast_calming', 1.2); shot('beast_calmed_thanks', 3.5); shot('beast_wild_again', 4)
        ev('()=>{ clearInterval(window.__trk); __G().S.shot=null; }')
    # ------------------------------------------------------------------ 4. Stillwater, the Heron Queen
    if want('queen'):
        ev("""()=>{ const g=__G(), q=g.ch.queen; q.state='wander'; const a=Math.atan2(g.ch.S.nest.x-q.x, g.ch.S.nest.z-q.z); for (const w of [g.player,g.ally]) { w.pos.set(q.x+Math.sin(a)*14+(w===g.ally?2:0),0,q.z+Math.cos(a)*14); w.pos.y=Math.max(g.world.h(w.pos.x,w.pos.z),2.1); } }"""); time.sleep(2)
        ev("""()=>{ const g=__G(), q=g.ch.queen, H=(x,z)=>Math.max(g.world.h(x,z),3), a=Math.atan2(g.ch.S.nest.x-q.x, g.ch.S.nest.z-q.z)+0.5; g.S.shot={p:[q.x+Math.sin(a)*22,H(q.x,q.z)+5,q.z+Math.cos(a)*22], l:[q.x,H(q.x,q.z)+4.5,q.z]}; }""")
        shot('stillwater_cursed', 5)
        ev("()=>{ const g=__G(), q=g.ch.queen; while (q.curse > 50) g.creatures.hit(q, 40, g.player.target); }")
        ev("""()=>{ const g=__G(), q=g.ch.queen, H=(x,z)=>Math.max(g.world.h(x,z),3); g.S.shot={p:[g.S.shot.p[0],g.S.shot.p[1],g.S.shot.p[2]], l:[q.x,H(q.x,q.z)+4.5,q.z]}; }""")
        for k in range(40):
            if not ev('()=>__G().ch.queen.cursed'): break
            ev('()=>{ const g=__G(); g.cast(g.player, g.ch.queen); g.cast(g.ally, g.ch.queen); }'); time.sleep(0.45)
        shot('stillwater_calming', 1.5); shot('stillwater_bows', 3.5)
    # ------------------------------------------------------------------ 5. the False Moon
    if want('moon'):
        put(*ev("()=>{ const S=__G().ch.S, a=S.island.face; return [S.island.x+Math.sin(a)*2, S.island.z+Math.cos(a)*2, a+Math.PI]; }"))
        ev("""()=>{ const g=__G(), S=g.ch.S, m=g.ch.moon, a=S.island.face; window.__mc=()=>{ const H=3; g.S.shot={p:[S.island.x+Math.sin(a)*14+Math.cos(a)*6, H+6, S.island.z+Math.cos(a)*14-Math.sin(a)*6], l:[m.pos.x, H+5, m.pos.z]}; }; window.__mc(); }""")
        shot('drowned_altar_dark', 4)
        until("__G().ch.moon.state==='rising'||__G().ch.moon.state==='fight'", 20); shot('false_moon_rises', 1.5); shot('false_moon_risen', 3)
        until("__G().ch.moon.state==='fight'", 20)
        for k in range(10): ev('()=>{ const g=__G(); g.blades.press(g.player); setTimeout(()=>g.blades.release(g.player), 80); }'); time.sleep(0.5); ev('()=>window.__mc()')
        shot('false_moon_rim_blades', 0.5)
        ev("()=>{ const m=__G().ch.moon; while (m.phase===0) m.hit(60, true, 'blade'); }"); shot('false_moon_spokes', 2.5)
        for k in range(8): ev('()=>{ const g=__G(); g.cast(g.player, g.ch.moon); g.cast(g.ally, g.ch.moon); }'); time.sleep(0.45); ev('()=>window.__mc()')
        shot('false_moon_spells', 0.3)
        ev("()=>{ const m=__G().ch.moon; while (m.phase===1) m.hit(60, false); }"); shot('false_moon_heart', 2.5)
        ev('()=>{ const g=__G(); g.player.cd.ult=0; window.__ult(g.player); }'); shot('false_moon_great_ritual', 2.5)
        ev("()=>{ const m=__G().ch.moon; let r=null; while (m.phase===2 && r!=='banished') r=m.hit(80, true, 'great'); }")
        shot('false_moon_cut_loose_1', 1.2); shot('false_moon_cut_loose_2', 2.2)
        ev("""()=>{ const g=__G(), S=g.ch.S, a=S.island.face; g.S.shot={p:[S.island.x+Math.sin(a)*16+Math.cos(a)*7, 3+5, S.island.z+Math.cos(a)*16-Math.sin(a)*7], l:[S.island.x, 3+2.5, S.island.z]}; }""")
        until("__G().rests.isLit(__G().rests.byId('great-mirrormere'))", 30); shot('great_altar_lighting', 2); shot('great_altar_lit', 6)
        nums('after_false_moon')
    # ------------------------------------------------------------------ 6. the rite of the standing stones
    if want('rite'):
        put(*ev("()=>{ const S=__G().ch.S, a=S.stones.yaw; return [S.stones.x+Math.sin(a)*3.5, S.stones.z+Math.cos(a)*3.5, a+Math.PI]; }"))
        ev("""()=>{ const g=__G(), S=g.ch.S, a=S.stones.yaw, H=(x,z)=>Math.max(g.world.h(x,z),3); const px=S.stones.x+Math.sin(a)*8.5+Math.cos(a)*2.5, pz=S.stones.z+Math.cos(a)*8.5-Math.sin(a)*2.5; g.S.shot={p:[px,H(px,pz)+2.6,pz], l:[S.stones.x,H(S.stones.x,S.stones.z)+1.6,S.stones.z]}; }""")
        shot('standing_stones', 4)
        ev('()=>__G().riteKey()'); shot('rite_panel', 2)
        for i in range(3):
            for k in range(2): pg.click(f'#chRite .board > div:nth-child({i + 1}) button'); time.sleep(0.9)
            if i == 0: shot('rite_first_stone_turned', 0.5)
        shot('rite_solved', 0.8); shot('rite_stones_glow', 3.5)
        nums('after_rite')
    # ------------------------------------------------------------------ 7. Reedbreath: under the water
    if want('dive'):
        put(*ev("()=>{ const S=__G().ch.S; return [S.village.x, S.village.z, 0]; }"))
        ev("()=>{ const g=__G(); g.S.shot=null; g.S.spell='reedbreath'; g.S.camPitch=0.15; g.S.camDist=6; }"); time.sleep(1)
        r = ev('()=>{ const g=__G(); g.riteKey(); return g.ch.store.s.learned; }'); log('reedbreath cast', r)
        shot('reedbreath_cast', 1.5); shot('reedbreath_sinking', 4); shot('under_the_mirror', 6)
    # ------------------------------------------------------------------ 8. a lesser altar raised, and a level built
    if want('altar'):
        ev("()=>{ const g=__G(); g.S.shot=null; const o=g.rests.byId('mirrormere-lesser-1'); window.__la=o; for (const w of [g.player,g.ally]) { w.pos.set(o.x+Math.sin(o.rot)*2.6+(w===g.ally?1.6:0),0,o.z+Math.cos(o.rot)*2.6); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=o.rot+Math.PI; g.S.camPitch=0.3; g.S.camDist=6; }")
        ev("""()=>{ const g=__G(), o=window.__la, y=g.world.h(o.x,o.z); g.S.shot={p:[o.x+Math.sin(o.rot+0.6)*5, y+2.2, o.z+Math.cos(o.rot+0.6)*5], l:[o.x,y+0.6,o.z]}; }""")
        shot('lesser_altar_asleep', 3)
        ev('()=>__G().riteKey()'); shot('lesser_altar_rising', 0.8); shot('lesser_altar_raised', 2.5)
        ev("()=>{ const g=__G(); let n=0; while (!g.levelUp.ready() && n++ < 40) g.R.award(g.RS, 'cutEntity'); }")
        until("__G().altarLabel()==='Build the altar'", 60); shot('build_the_altar_button', 1.5)
        ev('()=>{__G().S.shot=null}')
        ev('()=>__G().riteKey()')
        until("!!document.querySelector('#altar-workshop-host') && document.querySelector('#altar-workshop-host').style.display === '' && !!window.__W", 120)
        until("(() => { const r = document.querySelector('#altar-workshop-host').shadowRoot; return r.querySelectorAll('.th').length > 0 && !r.querySelector('.pic.wait') && !r.querySelector('#loading'); })()", 200)
        time.sleep(2); shot('workshop_level_up', 1)
        # at Mirrormere the jar and the crystal show as its own looks (the props slip's lily-pad jar and pearls)
        for pid, x, z in [('candle', -0.12, 0.3), ('look_lilypadjar', 0.22, 0.24), ('look_pearls', 0.0, 0.02), ('candle', 0.1, 0.32)]:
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
    # ------------------------------------------------------------------ 9. leaving with Noi
    if want('leave'):
        ev("""()=>{ const g=__G(), a=g.airship; g.S.shot=null; for (const w of [g.player,g.ally]) { w.pos.set(a.noiSpot.x+2.4+(w===g.ally?1.5:0), 0, a.noiSpot.z+1.2); w.pos.y=g.world.h(w.pos.x,w.pos.z); } g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); g.S.camPitch=0.2; g.S.camDist=7; return a.state; }"""); time.sleep(4)
        until("__G().airship.state==='landed'", 60)
        ev('()=>__G().airship.talk()'); shot('leaving_noi_talks', 2.5)
        nums('mirrormere_before_leaving')
        ev("()=>{ const g=__G(), a=g.airship; g.S.camYaw=Math.atan2(a.noiSpot.x-g.player.pos.x, a.noiSpot.z-g.player.pos.z); }")
        ev('()=>__G().airship.board()'); shot('leaving_boarding', 5); shot('leaving_lifting', 6)
        until("location.href.includes('aethermoor-map')", 120); time.sleep(2)
        until("!!document.querySelector('.tv .region[data-id=\"home\"]')", 240, 1); time.sleep(3); shot('map_from_mirrormere', 1)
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
