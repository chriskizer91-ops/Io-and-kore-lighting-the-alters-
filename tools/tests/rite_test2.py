import json,time,sys
from playwright.sync_api import sync_playwright
OUT='/home/claude/shots/'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text) if m.type=='error' else None)
    pg.add_init_script("localStorage.removeItem('eleven-altars.progress')")
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    # --- solve the Glasswater rite by clicking
    pg.evaluate("""(()=>{const g=__G(),a=g.altars.list.find(a=>a.kind==='basin'); const x=a.x+3,z=a.z+3; g.player.pos.set(x,g.world.h(x,z)+0.1,z); g.player.vy=0;})()""")
    time.sleep(2); pg.keyboard.press('KeyT'); time.sleep(1)
    for lab in ['Fill the ewer','Ewer → cup','Empty the cup','Ewer → cup','Fill the ewer','Ewer → cup']:
        pg.click(f"#rite button:text-is('{lab}')"); time.sleep(0.3)
    pg.screenshot(path=OUT+'basin_before.png')
    pg.click("#rite button:text-is('Ewer → basin')"); time.sleep(0.8)
    pg.screenshot(path=OUT+'basin_solved.png'); time.sleep(3)
    print('after solve:', pg.evaluate("(()=>{const g=__G(); return {learned:g.progress().learned, kindled:g.altars.list.filter(a=>a.kindled).map(a=>a.name), saved:localStorage.getItem('eleven-altars.progress'), paused:g.S.paused}})()"))
    pg.screenshot(path=OUT+'basin_after.png')
    # --- grant every rite and try each in the field
    pg.evaluate("(()=>{const g=__G(); for (const s of ['lantern','windcall','threadbridge','starfold','vinecall']) g.progress().learned.push(s); g.updateRiteBtn(true);})()")
    def cast(sp):
        pg.evaluate(f"(()=>{{const g=__G(); g.S.spell='{sp}'; g.field.cd={{}}; }})()"); pg.keyboard.press('KeyT')
    def st(): return pg.evaluate("(()=>{const p=__G().player; return {x:+p.pos.x.toFixed(1),y:+p.pos.y.toFixed(1),z:+p.pos.z.toFixed(1),ground:p.ground}})()")
    # windcall on open ground
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(40,g.world.h(40,-480)+0.1,-480); g.player.vy=0;})()"); time.sleep(1.5)
    s0=st(); cast('windcall'); time.sleep(1.2); pg.screenshot(path=OUT+'sp_wind_a.png'); time.sleep(3)
    ys=[]; 
    for k in range(6): ys.append(st()['y']); time.sleep(0.6)
    pg.screenshot(path=OUT+'sp_wind_b.png'); print('windcall start y',s0['y'],'then',ys)
    # vinecall
    time.sleep(6); pg.evaluate("(()=>{const g=__G(); g.player.pos.set(60,g.world.h(60,-480)+0.1,-480); g.player.vy=0; g.player.soar=false;})()"); time.sleep(1.5)
    s0=st(); cast('vinecall'); ys=[]
    for k in range(8): time.sleep(0.25); ys.append(st()['y'])
    pg.screenshot(path=OUT+'sp_vine.png'); print('vinecall start y',s0['y'],'then',ys)
    time.sleep(6)
    # starfold
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(80,g.world.h(80,-480)+0.1,-480); g.player.vy=0; g.S.camYaw=0;})()"); time.sleep(1.5)
    s0=st(); cast('starfold'); time.sleep(0.3); s1=st(); print('starfold from',s0,'to',s1, 'moved', round(((s1['x']-s0['x'])**2+(s1['z']-s0['z'])**2)**0.5,1))
    # lantern
    r=pg.evaluate("(()=>{const g=__G(); g.S.spell='lantern'; g.field.cd={}; g.riteKey(); return document.querySelector('#toast').textContent})()"); time.sleep(1.5)
    pg.screenshot(path=OUT+'sp_lantern.png'); print('lantern:',r)
    # threadbridge over the gorge edge / lake: stand at lake shore facing out over water
    print('bridge test');
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(80,g.world.h(80,-480)+0.1,-480); g.player.vy=0; g.S.camYaw=0;})()"); time.sleep(1)
    s0=st(); cast('threadbridge'); time.sleep(1.5)
    fl=pg.evaluate(f"(()=>{{const g=__G(); const out=[]; for (const d of [3,8,14,20,25,28]) out.push([d, g.solids.floor(g.player.pos.x+Math.sin(g.S.camYaw)*d, g.player.pos.y+2, g.player.pos.z+Math.cos(g.S.camYaw)*d, 0.5, 6)]); return out}})()")
    print('bridge floor probes (distance, floor y) vs start y', s0['y'], fl)
    pg.screenshot(path=OUT+'sp_bridge.png')
    # moonstep: put her on deep water
    pg.evaluate("(()=>{const g=__G(); g.player.pos.set(-262,2.1,170); g.player.vy=0;})()"); time.sleep(1.5); print('in lake before', st(), 'terrain', pg.evaluate("+__G().world.h(-262,170).toFixed(1)"))
    cast('moonstep'); time.sleep(2); print('moonstep', st()); pg.screenshot(path=OUT+'sp_moon.png')
    print('errors:',e[:6]); b.close()
