import time, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1100,'height':760})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    pg.evaluate("(()=>{ const L=window.__A(); L.forEach((a,i)=>{  }); })()")
    time.sleep(8)
    info = pg.evaluate("""(()=>{ const g=__G(); window.A=g.altars||null; return null })()""")
    for i in range(5):
        r = pg.evaluate("""(i)=>{ const g=__G(); const a=window.__A()[i];
          const fx=Math.sin(a.rot), fz=Math.cos(a.rot); const px=a.x+fx*1.5, pz=a.z+fz*1.5;
          g.player.pos.set(px,0,pz); g.player.pos.y=g.world.h(px,pz); g.player.faint=999; g.ally.faint=999;
          clearInterval(window._h); window._h=setInterval(()=>{g.player.m.root.visible=false; g.ally.m.root.visible=false; for(const c of g.creatures.list) if(Math.hypot(c.x-a.x,c.z-a.z)<25){c.x+=40;}},10);
          g.S.camYaw=Math.atan2(a.x-px,a.z-pz); g.S.camPitch=0.42; g.S.camDist=2.0;
          
          return {name:a.name, y:a.y, water:g.world.h(a.x,a.z), curse:g.world.curse(a.x,a.z), tris:a.tris}; }""", i)
        print(json.dumps(r))
        time.sleep(7)
        pg.screenshot(path=f'/tmp/altar{i}.png')
    print(errs[:6]); b.close()
