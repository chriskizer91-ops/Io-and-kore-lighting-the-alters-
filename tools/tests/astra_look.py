import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/probe/hw_probe.html')
    pg.wait_for_function('document.body.dataset.ready==="true"', timeout=400000)
    pg.screenshot(path='/home/claude/shots/a_menu.png')
    pg.evaluate('__W.resume(false)')
    time.sleep(5); pg.screenshot(path='/home/claude/shots/a_start.png')
    ids = pg.evaluate('__W.world.altars.map(a=>a.id)')
    print(ids)
    for i,id in enumerate(ids):
        pg.evaluate('''(id)=>{const g=__W,a=g.world.altars.find(s=>s.id===id),p=g.state.p; g.setMode("play"); p.x=a.x; p.z=a.z+4; p.y=g.world.floor(p.x,p.z); g.openInspect();}''', id)
        time.sleep(5); pg.screenshot(path=f'/home/claude/shots/a_altar_{id}.png')
        pg.evaluate('''()=>{const l=__W.look; if(l){l.zoom=l.zoom*2.3; l.pitch=l.pitch+.12;}}''')
        time.sleep(4); pg.screenshot(path=f'/home/claude/shots/a_altar_{id}_wide.png')
    print('errors:', errs[:5])
    b.close()
