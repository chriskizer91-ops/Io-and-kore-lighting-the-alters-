import json,time,os,sys
from playwright.sync_api import sync_playwright
out='/home/claude/shots/lm'; os.makedirs(out,exist_ok=True)
# name: player position (x,z, y or None for ground), camera yaw, pitch, dist
VIEWS=json.loads(sys.argv[1])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text[:160]) if m.type=='error' else None)
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000); time.sleep(2)
    pg.evaluate("document.querySelector('#hud') && (document.querySelector('#hud').style.opacity=0.35)")
    for v in VIEWS:
        name,x,z,y,yaw,pitch,dist=v
        pg.evaluate("""([x,z,y,yaw,pitch,dist])=>{const g=__G(); clearInterval(window._h); const hold=()=>{const gy=y===null?Math.max(g.world.h(x,z),3-0.9):y; g.player.pos.set(x,gy,z); g.player.vy=0; g.player.ground=true; g.player.soar=false; g.player.light=100; g.S.camYaw=yaw; g.S.camPitch=pitch; g.S.camDist=dist;}; hold(); window._h=setInterval(hold,30);}""",[x,z,y,yaw,pitch,dist])
        time.sleep(7); pg.screenshot(path=f'{out}/{name}.png'); print('shot',name,flush=True)
    print('errors:',e[:5]); b.close()
