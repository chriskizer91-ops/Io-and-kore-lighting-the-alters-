import time
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/bench/'
import os; os.makedirs(OUT,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':1000,'height':640})
    ctx.add_init_script("""if(!sessionStorage.getItem('bt')){sessionStorage.setItem('bt','1');localStorage.setItem('eleven-altars.bench',JSON.stringify({queue:['laptop','ultra'],results:[]}));}""")
    pg=ctx.new_page(); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file:///home/claude/io-and-kore-lighting-the-alters-/game/dist/index.html#bench-phone')
    t0=time.time(); shot=False
    while time.time()-t0<1500:
        time.sleep(10)
        try:
            txt=pg.evaluate("window.__benchText||''")
            if not shot and pg.evaluate("!!document.querySelector('#benchNow')"):
                pg.screenshot(path=OUT+'running.png'); shot=True
            if txt: break
        except Exception as ex: pass
    print(round(time.time()-t0),'s'); print(txt)
    pg.screenshot(path=OUT+'results.png')
    # the stats panel
    pg.evaluate("document.querySelector('#benchClose').click(); __G().toggleStats()"); time.sleep(4); pg.screenshot(path=OUT+'stats.png')
    print('errors',e[:4]); b.close()
