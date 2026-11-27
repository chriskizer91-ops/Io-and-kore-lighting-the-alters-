import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-phone')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    for cursed in [True, False]:
        pg.evaluate("""(cursed)=>{ const g=__G(); const C=g.creatures; const want=['stag','hound','stoat','cap','moth'];
          const px=-150, pz=-400; g.player.pos.set(px,0,pz-5); g.player.pos.y=g.world.h(px,pz-5); g.player.faint=999; g.ally.faint=999; g.ally.pos.set(px-60,0,pz-60);
          g.S.camYaw=0; g.S.camPitch=0.05; g.S.camDist=2.2; g.S.camPitch=0.0;
          const picked=want.map((sp,i)=>{ const c=C.list.find(c=>c.sp===sp && !c._used && (c.cursed||!cursed)) ; c._used=true; if(!cursed) C.setFree(c,true); return c;});
          clearInterval(window._hold);
          window._hold=setInterval(()=>{ picked.forEach((c,i)=>{ c.x=px-5.5+i*2.8; c.z=pz+ (c.sp==='stag'?1.5:0); c.y=g.world.h(c.x,c.z)+(c.sp==='moth'?1.3:0); c.yaw=Math.PI/2+0.5; c.state='peace'; c.speed=0; c.tgt=null; c.wt=null; c.t=99; c.d=5; }); g.player.m.root.visible=false; g.ally.m.root.visible=false; }, 5);
          for (const c of C.list) if(!picked.includes(c)) { c.x=900; c.z=900; }
        }""", cursed)
        time.sleep(7)
        pg.screenshot(path='/tmp/creatures_%s.png' % ('cursed' if cursed else 'free'))
    print(errs[:5])
    b.close()
