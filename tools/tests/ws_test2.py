import time, json, sys, os
from playwright.sync_api import sync_playwright
out='/home/claude/shots/ws2'; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':1280,'height':800}); pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('file:///home/claude/moonwood/dist/workshop.html'); pg.wait_for_function('window.__W',timeout=300000); time.sleep(3)
    proj=lambda x,y,z: pg.evaluate('([x,y,z])=>__W.project(x,y,z)',[x,y,z])
    def cat(n): pg.click(f'#cats .cat:text-is("{n}")'); time.sleep(1.2)
    def thumb(i): pg.click(f'.th[data-id="{i}"]'); time.sleep(1.0)
    def click(x,y,z): sx,sy=proj(x,y,z); pg.mouse.move(sx,sy); time.sleep(0.2); pg.mouse.move(sx+1,sy); time.sleep(0.2); pg.mouse.click(sx+1,sy); time.sleep(0.6)
    thumb('dressed'); click(0,0,0); pg.keyboard.press('Escape')
    cat('Backs & arches'); thumb('triptych'); click(0,0.95,-0.5); pg.keyboard.press('Escape')
    cat('Centrepieces'); thumb('skull'); click(0,0.95,-0.15); pg.keyboard.press('Escape')
    cat('Candles'); thumb('candle')
    for x,z in [(-1.1,-0.4),(-0.9,-0.1),(-1.15,0.1),(1.15,0.1),(1.1,-0.45)]: click(x,0.95,z)
    pg.keyboard.press('Escape')
    # 1. a roundel on the table's front face (wall mount)
    cat('Crystals & charms'); thumb('roundel'); click(-0.9,0.5,0.52); pg.keyboard.press('Escape')
    it=pg.evaluate("__W.items().filter(i=>i.id==='roundel').map(i=>({p:i.p.map(v=>+v.toFixed(2)),n:i.n.map(v=>+v.toFixed(2))}))"); print('roundel', it)
    # 2. select the skull, change its size option, drag it sideways, then undo the drag
    click(0,1.25,-0.2); time.sleep(0.8); print('selected:', pg.evaluate("__W.shadow.querySelector('#selName').textContent"))
    pg.click('#opts .chip:text-is("large")'); time.sleep(1.2)
    before=pg.evaluate("__W.items().find(i=>i.id==='skull').p.map(v=>+v.toFixed(2))")
    sx,sy=proj(0,1.25,-0.2); tx,ty=proj(-0.45,0.95,-0.2); pg.mouse.move(sx,sy); pg.mouse.down(); 
    for k in range(1,9): pg.mouse.move(sx+(tx-sx)*k/8, sy+(ty-sy)*k/8); time.sleep(0.1)
    pg.mouse.up(); time.sleep(0.8)
    after=pg.evaluate("__W.items().find(i=>i.id==='skull')"); print('skull size opt', after['opts'], 'moved', before, '->', [round(v,2) for v in after['p']])
    pg.screenshot(path=f'{out}/01_skull_large_moved.png')
    pg.keyboard.press('Control+z'); time.sleep(1); print('after undo', [round(v,2) for v in pg.evaluate("__W.items().find(i=>i.id==='skull').p")])
    pg.keyboard.press('Escape')
    # 3. kindle off, then photo mode
    pg.click('#kindle'); time.sleep(2.5); pg.screenshot(path=f'{out}/02_dark.png'); pg.click('#kindle'); time.sleep(2.5)
    pg.click('#photo'); time.sleep(3); pg.screenshot(path=f'{out}/03_photo.png'); pg.mouse.click(640,300); time.sleep(0.6)
    print('photo off again:', pg.evaluate("!document.body.classList.contains('photo')"))
    # 4. slots: switch to Altar II (empty), place a whole altar, switch back
    pg.click('#slotBtn'); time.sleep(0.4); pg.screenshot(path=f'{out}/04_slots.png'); pg.click('#slotMenu .slot >> nth=1'); time.sleep(1.5)
    print('slot II pieces', pg.evaluate("__W.items().length"))
    cat('Whole altars'); time.sleep(6); pg.screenshot(path=f'{out}/05_whole_thumbs.png'); thumb('whole_bell'); time.sleep(2); click(0,0,0); time.sleep(2); pg.keyboard.press('Escape'); time.sleep(2)
    pg.screenshot(path=f'{out}/06_slot2_bell.png')
    pg.click('#slotBtn'); time.sleep(0.4); pg.click('#slotMenu .slot >> nth=0'); time.sleep(3); print('slot I pieces again', pg.evaluate("__W.items().length"))
    # 5. reload the page: everything should come back
    pg.reload(); pg.wait_for_function('window.__W',timeout=300000); time.sleep(3); print('after reload', pg.evaluate("__W.items().length"), pg.evaluate("__W.DB().slots.map(s=>s.items.length)"))
    print('errors:', errs[:8]); b.close()
