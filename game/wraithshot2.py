import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1100,'height':700}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    pg.evaluate("""(()=>{const g=__G(); g.S.dtMax=0.2; const sx=390, sz=-280; const px=sx-16, pz=sz-16; g.player.pos.set(px,0,pz); g.player.pos.y=g.world.h(px,pz); g.ally.pos.set(px-2,0,pz-1);
      g.player.light=1e9; g.ally.light=1e9; g.ally.cd.ult=999; g.S.camYaw=Math.atan2(sx-px,sz-pz); g.S.camPitch=0.05; g.S.camDist=8;
      for(const c of g.creatures.list) if(Math.hypot(c.x-px,c.z-pz)<90) c.x+=300; window._hold=setInterval(()=>{ const G=__G(); G.player.light=1e9; G.ally.light=1e9; G.ally.cd.ult=999;},50); })()""")
    time.sleep(14); pg.screenshot(path='/tmp/w2_wraith.png')
    pg.evaluate("""(()=>{let g=__G(); if(g.player.kind!=='kore') g.swap(); g=__G(); g.player.cd.ult=0; window.__ult(g.player); })()""")
    time.sleep(3.5); pg.screenshot(path='/tmp/w2_kore_ritual.png')
    time.sleep(5); pg.screenshot(path='/tmp/w2_fate.png')
    pg.evaluate("""(()=>{let g=__G(); g.swap(); g=__G(); g.player.cd.ult=0; window.__ult(g.player); })()""")
    time.sleep(3.5); pg.screenshot(path='/tmp/w2_io_ritual.png')
    time.sleep(5); pg.screenshot(path='/tmp/w2_lunara.png')
    print(pg.evaluate("(()=>{const w=window.__G().S; return [document.querySelector('#bossFill').style.width]})()"), errs[:4]); b.close()
