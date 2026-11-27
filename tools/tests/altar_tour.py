import sys, json, time, os
from playwright.sync_api import sync_playwright
page=sys.argv[1]; out=sys.argv[2]; which=json.loads(sys.argv[3]) if len(sys.argv)>3 else None
dist=float(sys.argv[4]) if len(sys.argv)>4 else 7; pitch=float(sys.argv[5]) if len(sys.argv)>5 else 0.22; lit=int(sys.argv[6]) if len(sys.argv)>6 else 0
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file://'+page+'#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=500000)
    info=pg.evaluate("window.__A().map(a=>({name:a.name,kind:a.kind,tris:Math.round(a.tris),draws:a.draws,y:+a.y.toFixed(1)}))"); print(json.dumps(info))
    for i in (which if which is not None else range(len(info))):
        pg.evaluate("""([i,dist,pitch,lit])=>{const g=__G(),L=__A(),a=L[i];
          for(const id of ['#hud','#stats','#toast']){const e=document.querySelector(id); if(e) e.style.display='none';}
          a.kindled=!!lit; a.lit.value=lit;
          const fx=Math.sin(a.rot),fz=Math.cos(a.rot),px=a.x,pz=a.z;
          clearInterval(window._h); const hold=()=>{g.player.pos.set(px,g.world.h(px,pz),pz);g.player.vy=0;g.player.light=100;g.player.m.root.visible=false;g.ally.m.root.visible=false;g.ally.pos.set(px+60,g.world.h(px+60,pz),pz);
            for(const c of g.creatures.list) if(Math.hypot(c.x-a.x,c.z-a.z)<30){c.x+=60;}}; hold(); window._h=setInterval(hold,8); g.player.faint=999; g.ally.faint=999;
          g.S.camYaw=Math.atan2(-fx,-fz)+0.35; g.S.camPitch=pitch; g.S.camDist=dist;}""",[i,dist,pitch,lit])
        time.sleep(8); pg.screenshot(path=f"{out}/{i:02d}_{info[i]['kind']}.png"); print('shot',i,info[i]['name'],flush=True)
    print('errors:',errs[:8]); b.close()
