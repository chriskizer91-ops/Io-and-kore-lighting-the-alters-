import json,time
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/dec/'
import os; os.makedirs(OUT,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text) if m.type=='error' else None)
    t0=time.time(); pg.goto('file:///home/claude/io-and-kore-lighting-the-alters-/game/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    print('loaded in', round(time.time()-t0), 's', flush=True)
    d=pg.evaluate("""(()=>{const w=__G().world, n=401, out=[]; for(let j=0;j<n;j++){for(let i=0;i<n;i++){const x=-1000+i*5, z=-1000+j*5; out.push(Math.round(w.h(x,z)*10)/10);}} return out;})()""")
    json.dump(d,open('/home/claude/mapread/valley_h2.json','w')); print('heights', min(d), max(d), flush=True)
    pg.keyboard.press('KeyM'); time.sleep(3); pg.screenshot(path=OUT+'minimap.png', clip={'x':130,'y':40,'width':560,'height':480}); pg.keyboard.press('KeyM'); time.sleep(1)
    # high over the valley looking across
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(0, 420, -200); g.player.vy=0; g.player.soar=true; g.S.camYaw=Math.PI; g.S.camPitch=0.75; })()")
    time.sleep(3); pg.screenshot(path=OUT+'high.png')
    # standing on the north-west rim looking in
    pg.evaluate("(()=>{const g=__G(); const x=-600,z=600; g.player.pos.set(x,g.world.h(x,z)+0.2,z); g.player.vy=0; g.S.camYaw=Math.atan2(x,z); g.S.camPitch=0.25;})()")
    time.sleep(3); pg.screenshot(path=OUT+'rim.png')
    print('errors', e[:5]); b.close()
