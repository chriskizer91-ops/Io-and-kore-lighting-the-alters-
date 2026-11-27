import sys, time, json
from playwright.sync_api import sync_playwright
preset = sys.argv[1]; out = sys.argv[2]; script = sys.argv[3] if len(sys.argv)>3 else ''
wait = float(sys.argv[4]) if len(sys.argv)>4 else 4
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'])
    pg = b.new_page(viewport={'width':1280,'height':720})
    logs=[]
    pg.on('console', lambda m: logs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
    pg.on('pageerror', lambda e: logs.append('PAGEERR: '+str(e)))
    pg.goto('file:///home/claude/unbinding/dist/index.html#auto-'+preset)
    t0=time.time()
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=240000)
    print('load s', round(time.time()-t0,1))
    if script: pg.evaluate(script)
    time.sleep(wait)
    info = pg.evaluate('''(()=>{const g=__G(); g.S.showStats=true; g.hud(); const w=g.world; return {view:w.viewGrass+w.viewProps+w.terrainTris, grass:w.viewGrass, props:w.viewProps, world:w.stats.world, stats:w.stats, gpu:g.renderer.info.render.triangles, calls:g.renderer.info.render.calls, fps:g.fps, creatures:g.creatures.activeCount}})()''')
    print(json.dumps(info))
    pg.screenshot(path=out)
    for l in logs[:15]: print(l[:300])
    b.close()
