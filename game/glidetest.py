import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':800,'height':500}); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-phone')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
    pg.evaluate("__G().S.dtMax=0.1")
    def h(): return pg.evaluate("(()=>{const g=__G(); return [+(g.player.pos.y-g.world.h(g.player.pos.x,g.player.pos.z)).toFixed(1), +g.player.vy.toFixed(1), +g.S.t.toFixed(1)]})()")
    pg.keyboard.down('Space'); time.sleep(0.4); pg.keyboard.up('Space'); time.sleep(0.2); pg.keyboard.down('Space')
    for i in range(8): time.sleep(0.6); print('held', h())
    pg.keyboard.up('Space')
    for i in range(5): time.sleep(0.6); print('released', h())
    print(errs[:3]); b.close()
