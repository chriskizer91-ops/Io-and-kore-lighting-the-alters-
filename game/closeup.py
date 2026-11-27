import sys, time
from playwright.sync_api import sync_playwright
shots = [
 ('io_front', "g.player.yaw=0; g.ally.pos.set(-30,0,-560); g.S.camYaw=Math.PI; g.S.camPitch=0.02; g.S.camDist=2.6;"),
 ('io_back', "g.player.yaw=0; g.ally.pos.set(-30,0,-560); g.S.camYaw=0.4; g.S.camPitch=0.15; g.S.camDist=2.8;"),
 ('kore_front', "g.swap(); g.player.yaw=0; g.ally.pos.set(-30,0,-560); g.S.camYaw=Math.PI-0.3; g.S.camPitch=0.02; g.S.camDist=2.6;"),
]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':900,'height':900})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-phone')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    for name, js in shots:
        pg.evaluate("(()=>{const g=__G(); g.player.pos.set(12,0,-480); g.player.pos.y=g.world.h(12,-480); "+js+"})()")
        time.sleep(5)
        pg.screenshot(path=f'/tmp/{name}.png')
    print(errs[:5])
    b.close()
