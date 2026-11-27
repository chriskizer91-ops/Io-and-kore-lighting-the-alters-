import time, os
from playwright.sync_api import sync_playwright
out='/home/claude/shots/ws3'; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':412,'height':860}, device_scale_factor=2, has_touch=True, is_mobile=True); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('file:///home/claude/moonwood/dist/workshop.html'); pg.wait_for_function('window.__W',timeout=300000); time.sleep(4)
    pg.screenshot(path=f'{out}/01_phone_start.png')
    proj=lambda x,y,z: pg.evaluate('([x,y,z])=>__W.project(x,y,z)',[x,y,z])
    def tap(x,y,z): sx,sy=proj(x,y,z); pg.touchscreen.tap(sx,sy); time.sleep(0.8)
    pg.tap('.th[data-id="mushtable"]'); time.sleep(1.5); tap(0,0,0); time.sleep(1)
    print('placed by tap:', pg.evaluate("__W.items().map(i=>i.id)"), 'panel open:', pg.evaluate("!document.querySelector('#sel').classList.contains('gone')"))
    pg.screenshot(path=f'{out}/02_phone_selected.png')
    pg.tap('#selClose'); time.sleep(0.6)
    pg.tap('#cats .cat:text-is("Candles")'); time.sleep(1.5); pg.tap('.th[data-id="candle"]'); time.sleep(1.2)
    pg.screenshot(path=f'{out}/03_phone_carrying.png')
    for x,z in [(-0.6,0.2),(-0.4,-0.4),(0.5,0.3)]: tap(x,1.0,z)
    pg.tap('#cancelCarry'); time.sleep(1)
    print('pieces:', pg.evaluate("__W.items().map(i=>i.id)"))
    pg.screenshot(path=f'{out}/04_phone_candles.png')
    print('errors:', errs[:6]); b.close()
