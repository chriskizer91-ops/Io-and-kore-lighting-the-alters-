import sys,time,json
from playwright.sync_api import sync_playwright
src=sys.argv[1]; out=sys.argv[2]; views=json.loads(sys.argv[3])  # [name, x, y, dist, yaw, tilt]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':1000,'height':640}); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file://'+src+'?test&detail=laptop'); pg.wait_for_function('window.__ready',timeout=400000)
    print('ready', flush=True)
    for v in views:
        name,x,y,dist,yaw,tilt=v
        pg.evaluate(f"__map.flyTo({x},{y},{dist},1,{yaw},{tilt})"); time.sleep(12)
        pg.screenshot(path=f'{out}/{name}.png',timeout=240000); print('shot',name,flush=True)
    print('errors',e[:4]); b.close()
