import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':860}); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file:///mnt/user-data/uploads/ff9ceeba-envoi-map-3d-land.html'); time.sleep(40)
    pg.screenshot(path='/home/claude/mapread/page1.png'); print('errors',e[:3])
    print(pg.evaluate("Object.keys(window).filter(k=>/map|Map|World/.test(k))"))
    b.close()
