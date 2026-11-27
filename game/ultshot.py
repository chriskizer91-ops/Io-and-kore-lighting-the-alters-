import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1100,'height':700}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    # find a pack of cursed creatures, stand near them, have Kore cast Sealed Fate
    pg.evaluate("""(()=>{const g=__G(); const c=g.creatures.list.find(c=>c.cursed && c.sp==='hound'); window._c=c;
      const px=c.x-14, pz=c.z-6; g.player.pos.set(px,0,pz); g.player.pos.y=g.world.h(px,pz); g.ally.pos.set(px-2,0,pz-1);
      g.S.camYaw=Math.atan2(c.x-px,c.z-pz); g.S.camPitch=0.25; g.S.camDist=6; g.S.dtMax=0.25; g.ally.cd.ult=999; })()""")
    time.sleep(4)
    pg.evaluate("(()=>{const g=__G(); if(g.player.kind!=='kore') g.swap(); window.__ult(g.player);})()")
    time.sleep(5); pg.screenshot(path='/tmp/ult_fate.png'); time.sleep(8)
    print(pg.evaluate("(()=>{const c=window._c; return {cursed:c.cursed, curse:c.curse, freed:__G().creatures.freedCount}})()"))
    pg.evaluate("(()=>{const g=__G(); g.swap(); g.player.cd.ult=0; window.__ult(g.player); g.S.camPitch=0.05; g.S.camDist=9;})()")
    time.sleep(7); pg.screenshot(path='/tmp/ult_lunara.png')
    print(pg.evaluate("(()=>({freed:__G().creatures.freedCount}))()"))
    print(errs[:5]); b.close()
