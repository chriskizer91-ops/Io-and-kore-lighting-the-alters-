import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1000,'height':600})
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-laptop')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    pg.evaluate("document.querySelector('#hud').style.display='none'")
    pg.evaluate("""(()=>{const g=__G(); const x=-60,z=-430; g.player.pos.set(x,0,z); g.player.pos.y=g.world.h(x,z);
      window._h=setInterval(()=>{ g.ally.pos.set(x+2.2,0,z+0.5); g.ally.pos.y=g.world.h(x+2.2,z+0.5); },5);
      g.S.camYaw=Math.PI*0.5; g.S.camPitch=0.32; g.S.camDist=4.5;})()""")
    time.sleep(7); pg.screenshot(path='/tmp/grass_both.png'); b.close()
