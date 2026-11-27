import time, json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width':960,'height':540})
    logs=[]
    pg.on('pageerror', lambda e: logs.append('PAGEERR: '+str(e)))
    pg.on('console', lambda m: logs.append(m.type+': '+m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-phone')
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    # walk to a cursed creature and cast at it repeatedly
    r = pg.evaluate('''(()=>{const g=__G(); const c=g.creatures.list.find(c=>c.cursed && c.sp==='hound'); g.player.pos.set(c.x-8,0,c.z-8); g.player.pos.y=g.world.h(c.x-8,c.z-8); window._c=c; return [c.sp,c.curse,c.x,c.z]})()''')
    print('target', r)
    for i in range(40):
        pg.evaluate('''(()=>{const g=__G(); const c=window._c; g.S.camYaw=Math.atan2(c.x-g.player.pos.x,c.z-g.player.pos.z); g.cast(g.player);})()''')
        time.sleep(0.25)
    print(pg.evaluate('''(()=>{const c=window._c, g=__G(); return {state:c.state, curse:c.curse, cursed:c.cursed, freed:g.creatures.freedCount, light:g.player.light, allyLight:g.ally.light}})()'''))
    # spires
    print(pg.evaluate('''(()=>{const g=__G(); for(const s of g.spires.list){ while(!s.cleansed) g.spires.hit(s,50);} return g.spires.cleansedCount})()'''))
    time.sleep(3)
    pg.evaluate('__G().star.open()')
    time.sleep(2)
    print(pg.evaluate('''(()=>{const g=__G(); let r; for(let i=0;i<200 && r!=='unbound';i++) r=g.star.hit(20); return [r, g.star.phase]})()'''))
    time.sleep(20)
    print(pg.evaluate('''(()=>{const g=__G(); return {phase:g.star.phase, won:g.S.won, rift:g.U.uRift.value}})()'''))
    time.sleep(5)
    print(pg.evaluate('''(()=>{const g=__G(); return {freed:g.creatures.freedCount, cursedLeft:g.creatures.list.filter(c=>c.cursed).length, win:!document.querySelector('#win').classList.contains('gone')}})()'''))
    for l in logs[:10]: print(l[:300])
    b.close()
