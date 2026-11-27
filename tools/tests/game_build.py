import time, os, json
from playwright.sync_api import sync_playwright
out='/home/claude/shots/gb'; os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    t0=time.time(); pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=500000); print('game up', round(time.time()-t0))
    pg.evaluate("""()=>{const g=__G(); g.player.pos.set(40,0,-500); g.player.pos.y=g.world.h(40,-500); g.S.camYaw=0;}"""); time.sleep(3)
    pg.click('#bBuild'); time.sleep(1); pg.screenshot(path=f'{out}/01_chooser.png')
    pg.click('#pickList button >> nth=0'); 
    pg.wait_for_function("window.__W && document.querySelector('#altar-workshop-host').style.display===''",timeout=300000); time.sleep(4)
    print('workshop open in', round(time.time()-t0), 's; game resting:', pg.evaluate("__G().S.building"))
    pg.screenshot(path=f'{out}/02_workshop_in_game.png')
    for d in [('dressed',{'stone':'slate','emblem':'bell'},0,0,{}),('triptych',{},0,-0.5,{}),('skull',{},0,-0.2,{}),('pot',{},0.9,-0.1,{}),('runner',{'color':'oxblood'},0,0.2,{}),
              ('candle',{'height':'tall','smoke':'on'},-1.1,-0.35,{}),('candle',{},-0.9,-0.05,{}),('candle',{'height':'short','dish':'brass'},-1.15,0.2,{}),('candle',{'height':'tall'},1.15,-0.4,{}),('candle',{'height':'short'},1.1,0.2,{}),
              ('cap',{'size':'large','color':'violet'},-1.9,0.5,{}),('cap',{'size':'medium','color':'teal'},1.9,0.6,{}),('banner',{'color':'plum'},-2.3,-0.3,{'turn':20}),('staff',{},2.2,-0.6,{})]:
        if pg.evaluate('([id,o,x,z,e])=>__W.drop(id,o,x,z,e)',list(d)) is None: print('could not place',d[0])
    time.sleep(2); pg.screenshot(path=f'{out}/03_built.png')
    pg.click('#exitBtn'); time.sleep(4)
    print('back in the valley:', not pg.evaluate("__G().S.building"), 'paused:', pg.evaluate("__G().S.paused"))
    pg.evaluate("""()=>{const g=__G(); g.player.pos.set(40,0,-501); g.player.pos.y=g.world.h(40,-501); g.S.camYaw=0; g.S.camPitch=0.22; g.S.camDist=5.5;}"""); time.sleep(5)
    pg.screenshot(path=f'{out}/04_in_world.png')
    pg.keyboard.press('KeyM'); time.sleep(2); pg.screenshot(path=f'{out}/05_map.png'); pg.keyboard.press('KeyM'); time.sleep(1)
    # near the altar, B opens it straight away
    pg.keyboard.press('KeyB'); pg.wait_for_function("document.querySelector('#altar-workshop-host').style.display===''",timeout=200000); time.sleep(3)
    print('reopened slot pieces:', pg.evaluate("__W.items().length"))
    pg.click('#exitBtn'); time.sleep(2)
    pg.evaluate("""()=>{const g=__G(); g.player.pos.set(-200,0,-300); g.player.pos.y=g.world.h(-200,-300); g.S.camYaw=1.2;}"""); time.sleep(2)
    pg.click('#bBuild'); time.sleep(1); print('chooser far away:', pg.evaluate("[...document.querySelectorAll('#pickList button')].map(b=>b.innerText.replace(/\\n/g,' '))"))
    pg.click('#pickList button >> nth=0'); pg.wait_for_function("document.querySelector('#altar-workshop-host').style.display===''",timeout=200000); time.sleep(3)
    print('moved altar still has pieces:', pg.evaluate("__W.items().length")); pg.click('#exitBtn'); time.sleep(3)
    pg.evaluate("""()=>{const g=__G(); g.S.camPitch=0.2; g.S.camDist=6;}"""); time.sleep(4); pg.screenshot(path=f'{out}/06_moved.png')
    print('saved:', pg.evaluate("JSON.parse(localStorage.getItem('altar-workshop.v1')).slots.map(s=>[s.name,(s.items||[]).length,s.site])"))
    print('errors:', [e for e in errs if 'ReadPixels' not in e][:8]); b.close()
