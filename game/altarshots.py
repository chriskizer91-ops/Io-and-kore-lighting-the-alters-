# In-game pictures of the altars. usage: python3 altarshots.py <out dir> '<json list of shots>' [page] [preset] [w h]
#   shot: { "name": "moon_lit", "i": 0, "lit": 1, "dist": 7, "pitch": 0.2, "yaw": 0, "fwd": 0, "side": 0, "hud": 0, "witches": 0, "wait": 7 }
#   The camera orbits a point fwd metres in front of the altar (side metres to its right), dist metres away;
#   yaw 0 looks at the altar from straight in front. page defaults to the private preview (node altarbuild.mjs).
import sys, json, time, os
from playwright.sync_api import sync_playwright
out = sys.argv[1]; shots = json.loads(sys.argv[2]); page = sys.argv[3] if len(sys.argv) > 3 else 'helper/game_preview.html'; preset = sys.argv[4] if len(sys.argv) > 4 else 'laptop'
W = int(sys.argv[5]) if len(sys.argv) > 5 else 1280; H = int(sys.argv[6]) if len(sys.argv) > 6 else 800
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': W, 'height': H})
    errs = []; pg.on('pageerror', lambda e: errs.append('PAGEERR: ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    t0 = time.time(); pg.goto('file:///home/claude/unbinding/' + page + '#auto-' + preset)
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=400000); print('started s', round(time.time() - t0, 1), flush=True)
    print(json.dumps(pg.evaluate("window.__A().map(a => ({ name: a.name, kind: a.kind, tris: Math.round(a.tris), draws: a.draws, meshes: a.grp.children.filter(c => c.isMesh).length }))")), flush=True)
    for s in shots:
        r = pg.evaluate("""(s)=>{ const g=__G(), L=window.__A(), a=L[s.i];
          document.querySelector('#hud').style.display = s.hud ? '' : 'none'; const st=document.querySelector('#stats'); if(st) st.style.display = s.hud ? '' : 'none'; const to=document.querySelector('#toast'); if(to) to.style.display = s.hud ? '' : 'none';
          for (const b of L) { if (b === a) { if (s.lit) { b.kindled = true; b.lit.value = 1; } else { b.kindled = false; b.lit.value = 0; } } }
          const fx=Math.sin(a.rot), fz=Math.cos(a.rot), rx=Math.cos(a.rot), rz=-Math.sin(a.rot), px=a.x+fx*(s.fwd||0)+rx*(s.side||0), pz=a.z+fz*(s.fwd||0)+rz*(s.side||0);
          clearInterval(window._h); const hold=()=>{ g.player.pos.set(px, g.world.h(px,pz) + (s.up||0), pz); g.player.vy = 0; g.player.light = 100; if (!s.witches) { g.player.m.root.visible=false; g.ally.m.root.visible=false; g.ally.pos.set(px+60, g.world.h(px+60,pz), pz); }
            for(const c of g.creatures.list) if(Math.hypot(c.x-a.x,c.z-a.z)<30){c.x+=60;} };
          hold(); window._h=setInterval(hold, 8); if (!s.witches) { g.player.faint=999; g.ally.faint=999; } else { g.player.faint=0; g.ally.faint=0; }
          g.S.camYaw=Math.atan2(-fx,-fz)+(s.yaw||0); g.S.camPitch=s.pitch??0.25; g.S.camDist=s.dist||7;
          return { name:a.name, ground:g.world.h(a.x,a.z), lit:a.kindled }; }""", s)
        time.sleep(s.get('wait', 7)); pg.screenshot(path=f"{out}/{s['name']}.png"); print(s['name'], json.dumps(r), round(time.time() - t0, 1), flush=True)
    print('errors:', errs[:8]); b.close()
