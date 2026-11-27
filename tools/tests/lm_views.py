import json,time,os,sys,math
from playwright.sync_api import sync_playwright
out='/home/claude/shots/lm'; os.makedirs(out,exist_ok=True)
VIEWS=json.loads(sys.argv[1])   # [name, px, pz, py|null, tx, tz, pitch, dist, fall?]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text[:160]) if m.type=='error' else None)
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000); time.sleep(2)
    pg.evaluate("document.querySelector('#hud').style.opacity=0.3")
    for v in VIEWS:
        name,px,pz,py,tx,tz,pitch,dist=v[:8]; fall=len(v)>8 and v[8]
        if fall:   # stand on whatever solid floor is there (tower tops, islands)
            py=pg.evaluate("([x,z])=>__G().solids.floor(x,300,z,0,400)",[px,pz]); print(name,'floor at', py)
        yaw=math.atan2(tx-px,tz-pz)
        pg.evaluate("""([x,z,y,yaw,pitch,dist])=>{const g=__G(); clearInterval(window._h); const hold=()=>{const gy=y===null?Math.max(g.world.h(x,z),2.1):y; g.player.pos.set(x,gy,z); g.player.vy=0; g.player.ground=true; g.player.soar=false; g.player.light=100; g.S.camYaw=yaw; g.S.camPitch=pitch; g.S.camDist=dist;}; hold(); window._h=setInterval(hold,30);}""",[px,pz,py,yaw,pitch,dist])
        time.sleep(7); pg.screenshot(path=f'{out}/{name}.png'); print('shot',name,flush=True)
    print('errors:',e[:5]); b.close()
