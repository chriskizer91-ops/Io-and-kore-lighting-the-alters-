import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1100,'height':700}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
    pg.evaluate("(()=>{const g=__G(); g.S.dtMax=0.12; g.S.camPitch=0.2;})()")
    pg.keyboard.down('Space'); time.sleep(0.6); pg.keyboard.up('Space'); time.sleep(0.3)
    pg.keyboard.down('Space'); time.sleep(0.3); pg.keyboard.up('Space')
    pg.keyboard.down('w')
    hs=[]
    for i in range(10):
        time.sleep(0.8); hs.append(pg.evaluate("(()=>{const g=__G(); return [Math.round(g.player.pos.y-g.world.h(g.player.pos.x,g.player.pos.z)), !!g.player.soar, Math.round(g.ally.pos.y-g.world.h(g.ally.pos.x,g.ally.pos.z))]})()"))
        if i==3: pg.screenshot(path='/tmp/fly1.png')
    print(hs)
    pg.keyboard.up('w')
    pg.keyboard.press('Escape'); time.sleep(1.5); pg.screenshot(path='/tmp/pause.png')
    print(pg.evaluate("(()=>({paused:__G().S.paused}))()"), errs[:3]); b.close()
