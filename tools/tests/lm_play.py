import json,time,os,math
from playwright.sync_api import sync_playwright
out='/home/claude/shots/lm'; os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1280,'height':800}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text[:160]) if m.type=='error' else None)
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000); time.sleep(2)
    st=lambda: pg.evaluate("(()=>{const p=__G().player; return [+p.pos.x.toFixed(1),+p.pos.y.toFixed(2),+p.pos.z.toFixed(1),p.ground,!!p.soar]})()")
    # 1. climb the Moonstair: start on the first step, steer along the spiral while holding W
    pg.evaluate("""(()=>{const g=__G(), cx=118, cz=-418, a0=Math.atan2(-525+418,-118)+0.05; const x=cx+Math.cos(a0)*5, z=cz+Math.sin(a0)*5; g.player.pos.set(x,g.world.h(x,z),z); g.player.vy=0; g.player.ground=true;
      window._steer=setInterval(()=>{const p=g.player.pos, a=Math.atan2(p.z-cz,p.x-cx), r=Math.hypot(p.x-cx,p.z-cz); g.S.camYaw=-a+ (r-5.0)*0.35; g.S.camPitch=0.3; g.S.camDist=7; g.input.keys.KeyW=true;},16);})()""")
    for i in range(10): time.sleep(4); print('climbing', st(), flush=True)
    pg.screenshot(path=f'{out}/p1_stair.png')
    pg.evaluate("clearInterval(window._steer); __G().input.keys.KeyW=false")
    # 2. the updraft by the Moonstair: step in and ride it
    pg.evaluate("""(()=>{const g=__G(); g.player.pos.set(109,g.world.h(109,-412),-412); g.player.vy=0; g.player.ground=true; g.player.soar=false; g.S.camYaw=0.3; g.S.camPitch=0.15; g.S.camDist=8;})()""")
    for i in range(6): time.sleep(1.5); print('updraft', st(), flush=True)
    pg.screenshot(path=f'{out}/p2_updraft.png')
    # glide to the first island: hold jump and push toward it
    pg.evaluate("""(()=>{const g=__G(); window._glide=setInterval(()=>{const p=g.player.pos; g.S.camYaw=Math.atan2(132-p.x,-372-p.z); g.input.keys.Space=true; g.input.keys.KeyW=true;},16);})()""")
    for i in range(8): time.sleep(1.5); print('gliding', st(), flush=True)
    pg.evaluate("clearInterval(window._glide); const k=__G().input.keys; k.Space=false; k.KeyW=false;"); time.sleep(2); print('landed', st())
    pg.screenshot(path=f'{out}/p3_island.png')
    # 3. walk into the Hidden Library behind the falls
    pg.evaluate("""(()=>{const g=__G(); g.player.pos.set(-588,4,424); g.player.vy=0; g.player.ground=true; g.player.soar=false; window._walk=setInterval(()=>{const p=g.player.pos; g.S.camYaw=Math.atan2(-609.5-p.x,441.7-p.z); g.S.camPitch=0.2; g.S.camDist=6; g.input.keys.KeyW=Math.hypot(p.x+609.5,p.z-441.7)>3;},16);})()""")
    for i in range(6): time.sleep(2); print('walking in', st(), flush=True)
    pg.evaluate("clearInterval(window._walk); __G().input.keys.KeyW=false"); time.sleep(1)
    print('toast:', pg.evaluate("document.querySelector('#toast').textContent"))
    pg.evaluate("""(()=>{const g=__G(); g.S.camYaw=Math.atan2(-609.5+600,441.7-440)+Math.PI; })()"""); time.sleep(3); pg.screenshot(path=f'{out}/p4_library.png')
    print('errors:',e[:5]); b.close()
