import time, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1100,'height':700}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
    pg.evaluate("""(()=>{const g=__G(); g.S.dtMax=0.2; const sx=390, sz=-280; const px=sx-40, pz=sz-30; g.player.pos.set(px,0,pz); g.player.pos.y=g.world.h(px,pz); g.ally.pos.set(px-2,0,pz-2);
      g.player.light=1e9; g.ally.light=1e9; window._sp={sx,sz}; g.S.camYaw=Math.atan2(sx-px,sz-pz); g.S.camPitch=0.12; g.S.camDist=7;
      for(const c of g.creatures.list) if(Math.hypot(c.x-px,c.z-pz)<90) c.x+=300; })()""")
    time.sleep(12); pg.screenshot(path='/tmp/w_rise.png')
    print(pg.evaluate("(()=>{const g=__G(); return document.querySelector('#bossName').textContent+' / '+document.querySelector('#obj').textContent })()"))
    # aim at the wraith and cast Kore's ritual
    pg.evaluate("""(()=>{const g=__G(); if(g.player.kind!=='kore') g.swap(); g.ally.cd.ult=999; g.player.cd.ult=0; window.__ult(g.player); g.S.camYaw+=0.6; g.S.camPitch=0.2; g.S.camDist=5;})()""")
    time.sleep(3); pg.screenshot(path='/tmp/w_ritual_kore.png')
    time.sleep(5); pg.screenshot(path='/tmp/w_fate.png')
    pg.evaluate("""(()=>{const g=__G(); g.swap(); g.player.cd.ult=0; window.__ult(g.player); g.S.camPitch=0.25; g.S.camDist=6;})()""")
    time.sleep(3); pg.screenshot(path='/tmp/w_ritual_io.png')
    time.sleep(6); pg.evaluate("(()=>{const g=__G(); g.S.camPitch=-0.25; g.S.camDist=9;})()"); time.sleep(2); pg.screenshot(path='/tmp/w_lunara.png')
    print(pg.evaluate("(()=>{const W=window.__G; return document.querySelector('#bossFill').style.width})()"))
    print(errs[:6]); b.close()
