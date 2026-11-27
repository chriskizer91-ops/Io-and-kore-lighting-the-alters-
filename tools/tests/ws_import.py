import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/out/Altar-Workshop.html'); pg.wait_for_function('window.__W',timeout=300000); time.sleep(2)
    pg.click('#more'); time.sleep(0.4); pg.set_input_files('#mImport','/home/claude/out/Moon-Chapel-example.altar.json'); time.sleep(12)
    print(pg.evaluate("document.querySelector('#count').textContent"), '|', pg.evaluate("document.querySelector('#slotName').textContent"), '| errors', errs[:3])
    pg.screenshot(path='/home/claude/shots/ws4/imported.png'); b.close()
