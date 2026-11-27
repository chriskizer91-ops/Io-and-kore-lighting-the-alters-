import json,sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':640,'height':400}); e=[]; pg.on('pageerror',lambda x:e.append(str(x)))
    pg.goto('file://'+sys.argv[1]+'#auto-phone'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=500000)
    print(json.dumps(pg.evaluate("__A().map(a=>[a.kind,Math.round(a.tris)])")), e[:3]); b.close()
