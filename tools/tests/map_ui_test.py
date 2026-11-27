import time
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/mapui/'
import os; os.makedirs(OUT,exist_ok=True)
SRC='file:///home/claude/out/map/Aethermoor-with-Io-and-Kore-valley.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1000,'height':640}); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto(SRC+'?test&detail=laptop'); pg.wait_for_function('window.__ready',timeout=400000)
    pg.evaluate("document.getElementById('move').click()"); time.sleep(3); pg.screenshot(path=OUT+'sheet.png',timeout=240000)
    pg.evaluate("document.querySelector(\"button.region[data-id='heartisle']\").click()"); time.sleep(14); pg.screenshot(path=OUT+'heartisle.png',timeout=240000)
    print('errors',e[:4])
    ph=b.new_page(viewport={'width':390,'height':780},is_mobile=True,has_touch=True); e2=[]; ph.on('pageerror',lambda x:e2.append(str(x)))
    ph.goto(SRC+'?test&detail=phone'); ph.wait_for_function('window.__ready',timeout=400000)
    ph.evaluate("__fly('home',1600)"); time.sleep(14); ph.screenshot(path=OUT+'phone.png',timeout=240000)
    print('phone errors',e2[:4]); b.close()
