import json,time,sys
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    pg.evaluate("localStorage.removeItem('eleven-altars.progress')")
    alt=pg.evaluate("__G().altars.list.map(a=>({i:a.i,kind:a.kind,name:a.name,x:a.x,z:a.z,rot:a.rot||0}))")
    print([ (a['kind'],a['name']) for a in alt])
    for kind in sys.argv[1:]:
        a=[a for a in alt if a['kind']==kind][0]
        # stand in front of it
        pg.evaluate(f"""(()=>{{const g=__G(),a=g.altars.list[{a['i']}],r=a.rot||0; const x=a.x+Math.sin(r)*4,z=a.z+Math.cos(r)*4; g.player.pos.set(x,g.world.h(x,z)+0.1,z); g.player.vy=0; g.S.camYaw=Math.atan2(a.x-x,a.z-z)+Math.PI; }})()""")
        time.sleep(2.5); pg.evaluate("__G().updateRiteBtn(true)")
        pg.screenshot(path=OUT+f'rite_{kind}_near.png')
        pg.keyboard.press('KeyT'); time.sleep(1.5)
        pg.screenshot(path=OUT+f'rite_{kind}_panel.png')
    print('errors:',e[:6]); b.close()
