import json,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':640,'height':400})
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000)
    d=pg.evaluate("""(()=>{const w=__G().world, n=321, out=[]; for(let j=0;j<n;j++){for(let i=0;i<n;i++){const x=-800+i*5, z=-800+j*5; out.push(Math.round(w.h(x,z)*10)/10);}} return out;})()""")
    json.dump(d,open('/home/claude/mapread/valley_h.json','w'))
    print(len(d), min(d), max(d))
    # which way is north on the valley's own map?
    print(pg.evaluate("(()=>{const s=document.querySelector('#mapCanvas, canvas.map, #map canvas'); return s? s.id: 'none'})()"))
    b.close()
