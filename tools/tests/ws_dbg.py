import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':800,'height':600}); pg.goto('file:///home/claude/moonwood/dist/workshop.html'); pg.wait_for_function('window.__W',timeout=300000)
    for d in [('hexfloor',{},0,0,{}),('dressed',{},0,0,{})]: pg.evaluate('([id,o,x,z,e])=>__W.drop(id,o,x,z,e)',list(d))
    print(pg.evaluate("""()=>{const o=[...__W.objs.values()].find(o=>o.it.id==='dressed'); return {meta:o.G.meta, shift:o.G.shift||null, m:[...o.grp.matrix.elements].map(v=>+v.toFixed(2)), p:o.it.p}}"""))
    print(pg.evaluate("()=>__W.drop('runner',{},0,0.2,{})"))
    b.close()
