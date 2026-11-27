import time, sys
from playwright.sync_api import sync_playwright
src=sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://'+src+'#auto-phone')
    time.sleep(4); pg.screenshot(path='/home/claude/shots/0_menu.png')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=300000)
    time.sleep(6); pg.screenshot(path='/home/claude/shots/1_start.png')
    pg.evaluate('''(()=>{const g=__G(); const c=g.creatures.list.find(c=>c.cursed); g.player.pos.set(c.x-6,0,c.z-6); g.player.pos.y=g.world.h(c.x-6,c.z-6); g.S.camYaw=Math.atan2(c.x-g.player.pos.x,c.z-g.player.pos.z); window._c=c;})()''')
    time.sleep(5); pg.screenshot(path='/home/claude/shots/2_creature.png')
    for i in range(6):
        pg.evaluate('''(()=>{const g=__G(),c=window._c; g.S.camYaw=Math.atan2(c.x-g.player.pos.x,c.z-g.player.pos.z); g.cast(g.player);})()'''); time.sleep(0.3)
    pg.screenshot(path='/home/claude/shots/3_cast.png')
    print('errors:', errs[:5])
    b.close()
