import json,sys
from playwright.sync_api import sync_playwright
cands=json.loads(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':640,'height':360})
    pg.goto('file://'+sys.argv[1]+'#auto-phone')
    pg.wait_for_function('window.__G && window.__G().S.started',timeout=400000)
    r=pg.evaluate('''(c)=>{const g=__G(),W=g.world;return c.map(([x,z])=>{const h=W.h(x,z);let mx=0;for(let a=0;a<12;a++)for(const d of [3,6]){mx=Math.max(mx,Math.abs(W.h(x+Math.cos(a)*d,z+Math.sin(a)*d)-h));}return {x,z,h:+h.toFixed(1),slope6m:+mx.toFixed(2)}})}''',cands)
    for x in r: print(x)
    b.close()
