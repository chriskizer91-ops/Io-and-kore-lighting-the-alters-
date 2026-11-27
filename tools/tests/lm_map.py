import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':900}); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000); time.sleep(2)
    # visit the library so it appears on the map
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(-609,3.9,441); g.player.ground=true;})()"); time.sleep(4)
    print('toast:', pg.evaluate("document.querySelector('#toast').textContent"))
    pg.keyboard.press('KeyM'); time.sleep(3); pg.screenshot(path='/home/claude/shots/lm/map.png'); print(e[:3]); b.close()
