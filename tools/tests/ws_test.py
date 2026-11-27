import time, json, sys
from playwright.sync_api import sync_playwright
W,H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv)>2 else (1280,800)
out='/home/claude/shots/ws'
import os; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':W,'height':H}); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type in('error','warning') else None)
    t0=time.time(); pg.goto('file:///home/claude/moonwood/dist/workshop.html'); pg.wait_for_function('window.__W',timeout=300000); print('ready',round(time.time()-t0,1),flush=True)
    time.sleep(4); pg.screenshot(path=f'{out}/01_empty.png')
    def proj(x,y,z): return pg.evaluate('([x,y,z])=>__W.project(x,y,z)',[x,y,z])
    def cat(name): pg.click(f'#cats .cat:text-is("{name}")'); time.sleep(1.5)
    def thumb(pid): pg.click(f'.th[data-id="{pid}"]'); time.sleep(1.2)
    def place(x,y,z):
        sx,sy=proj(x,y,z); pg.mouse.move(sx,sy); time.sleep(0.25); pg.mouse.move(sx+1,sy); time.sleep(0.2); pg.mouse.click(sx+1,sy); time.sleep(0.6)
    thumb('dressed'); place(0,0,0); pg.keyboard.press('Escape'); time.sleep(0.5)
    cat('Backs & arches'); thumb('triptych'); place(0,0.95,-0.5); pg.keyboard.press('Escape')
    cat('Centrepieces'); thumb('skull'); place(0,0.95,-0.15); pg.keyboard.press('Escape')
    thumb('jar'); place(0.85,0.95,-0.05); pg.keyboard.press('Escape')
    cat('Candles'); thumb('candle')
    for x,z in [(-1.1,-0.4),(-0.9,-0.1),(-1.15,0.1),(-0.8,-0.5),(1.15,0.1),(1.1,-0.45),(-0.55,0.25),(0.55,0.27)]: place(x,0.95,z)
    pg.keyboard.press('Escape'); time.sleep(0.4)
    cat('Cloth & paintings'); thumb('runner'); place(0,0.95,0.1); pg.keyboard.press('Escape')
    cat('Plants'); thumb('cap')
    for x,z in [(-1.8,0.5),(1.8,0.4),(-1.6,1.0)]: place(x,0,z)
    pg.keyboard.press('Escape')
    time.sleep(3); pg.screenshot(path=f'{out}/02_built.png')
    print(json.dumps(pg.evaluate("__W.items().map(i=>[i.id, i.p.map(v=>+v.toFixed(2))])")))
    # select a candle by clicking it
    sx,sy=proj(1.15,1.12,0.1); pg.mouse.click(sx,sy); time.sleep(1.5); pg.screenshot(path=f'{out}/03_selected.png')
    print('selected panel visible:', pg.evaluate("!__W.shadow.querySelector('#sel').classList.contains('gone')"), pg.evaluate("__W.shadow.querySelector('#selName').textContent"))
    print('count:', pg.evaluate("__W.shadow.querySelector('#count').textContent"))
    print('errors:', errs[:10]); b.close()
