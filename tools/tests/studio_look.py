import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':800})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/astra/studio.html'); time.sleep(25)
    for k in range(1,8):
        pg.keyboard.press(str(k)); time.sleep(20)
        pg.screenshot(path=f'/home/claude/shots/s_{k}.png')
    print(errs[:3]); b.close()
