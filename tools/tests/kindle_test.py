import json,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); errs=[]
    pg.on('pageerror',lambda e: errs.append('PAGEERR '+str(e)))
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-phone'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=500000)
    out=[]
    for i in range(5,11):
        pg.evaluate("""(i)=>{const g=__G(),a=__A()[i]; const px=a.x+Math.sin(a.rot)*6, pz=a.z+Math.cos(a.rot)*6; g.player.pos.set(px,g.world.h(px,pz),pz); g.S.camYaw=Math.atan2(a.x-px,a.z-pz); window._a=a;}""",i)
        time.sleep(1.5)
        for k in range(14):
            pg.evaluate("""()=>{const g=__G(),a=window._a; g.S.camYaw=Math.atan2(a.x-g.player.pos.x,a.z-g.player.pos.z); g.cast(g.player);}"""); time.sleep(0.3)
        time.sleep(2)
        r=pg.evaluate("""()=>{const a=window._a; return {name:a.name,kindled:a.kindled,lit:+a.lit.value.toFixed(2),spin:a.spins.map(s=>+s.m.rotation[s.axis].toFixed(3))}}"""); time.sleep(1)
        r['spin_later']=pg.evaluate("()=>window._a.spins.map(s=>+s.m.rotation[s.axis].toFixed(3))"); out.append(r); print(json.dumps(r),flush=True)
    print('map labels:',pg.evaluate("__A().length"),'errors:',errs[:5]); b.close()
