import time
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True,device_scale_factor=1)
    ctx.add_init_script("localStorage.removeItem('eleven-altars.progress')")
    pg=ctx.new_page(); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-phone'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    for kind in ['bell','loom','graft']:
        pg.evaluate(f"""(()=>{{const g=__G(),a=g.altars.list.find(a=>a.kind==='{kind}'); const x=a.x+3,z=a.z+3; g.player.pos.set(x,g.world.h(x,z)+0.1,z); g.player.vy=0; g.S.camYaw=Math.atan2(a.x-x,a.z-z);}})()""")
        time.sleep(2.5); pg.evaluate("__G().updateRiteBtn(true)")
        if kind=='bell': pg.screenshot(path=OUT+'phone_near.png')
        pg.tap('#bRite'); time.sleep(4 if kind=='bell' else 1.2)
        pg.screenshot(path=OUT+f'phone_{kind}.png')
        pg.tap('#rite .leave'); time.sleep(0.6)
    # after learning two rites: the cast button and the cycle button
    pg.evaluate("(()=>{const g=__G(); g.progress().learned.push('vinecall','starfold'); g.S.spell='vinecall'; g.player.pos.set(40,g.world.h(40,-480)+0.1,-480); g.updateRiteBtn(true);})()"); time.sleep(2)
    pg.screenshot(path=OUT+'phone_learned.png')
    pg.tap('#bRite'); time.sleep(1.2); pg.screenshot(path=OUT+'phone_vine.png')
    print('errors',e[:5]); b.close()
