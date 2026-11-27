import json,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text) if m.type=='error' else None)
    t0=time.time(); pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    print('loaded in',round(time.time()-t0),'s')
    print(pg.evaluate("(()=>{const g=__G(); return {world:Math.round(g.world.stats.world), h_spawn:+g.world.h(0,-525).toFixed(1), h_moonstair:+g.world.h(118,-418).toFixed(1), h_needle:+g.world.h(-255,-112).toFixed(1), h_grotto:+g.world.h(-609.5,441.7).toFixed(1), h_plateau:+g.world.h(-640,470).toFixed(1), h_gorge:+g.world.h(-480,335).toFixed(1), h_mesa:+g.world.h(575,-95).toFixed(1), h_islet:+g.world.h(-262,196).toFixed(1)}})()"))
    print('errors:',e[:6]); b.close()
