import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    errs=[]
    for vp,name in [({'width':1100,'height':700},'desk'),({'width':412,'height':860},'phone')]:
        pg=b.new_page(viewport=vp); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file:///home/claude/unbinding/dist/index.html#auto-phone')
        pg.wait_for_function('window.__G && window.__G().S.started',timeout=240000)
        time.sleep(3); pg.screenshot(path=f'/tmp/mini_{name}.png')
        pg.keyboard.press('m'); time.sleep(1.5); pg.screenshot(path=f'/tmp/map_{name}.png')
        pg.keyboard.press('m'); pg.keyboard.press('g'); time.sleep(1); pg.click('#gNav button[data-ch="coven"]'); time.sleep(0.5); pg.screenshot(path=f'/tmp/grim_{name}.png')
        pg.close()
    print(errs[:4]); b.close()
