import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pass
    pg=b.new_page(viewport={'width':1280,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e))); pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=500000); time.sleep(3)
    pg.keyboard.press('KeyM'); time.sleep(3); pg.screenshot(path='/home/claude/shots/new_map.png'); print(errs[:5]); b.close()
