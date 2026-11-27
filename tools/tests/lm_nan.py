import json,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':960,'height':600}); e=[]; pg.on('pageerror',lambda x:e.append(str(x))); pg.on('console',lambda m: e.append(m.text[:200]) if m.type=='error' else None)
    pg.goto('file:///home/claude/moonwood/dist/index.html#auto-laptop'); pg.wait_for_function('window.__G && window.__G().S.started',timeout=560000); time.sleep(2)
    print(pg.evaluate("""(()=>{const out=[]; __G().scene.traverse(o=>{ if(!o.geometry) return; const a=o.geometry.attributes.position; if(!a) return; let bad=0; for(let i=0;i<a.array.length;i++) if(!isFinite(a.array[i])){bad++;} if(bad){ let p=o; while(p.parent && p.parent.type!=='Scene') p=p.parent; out.push({bad, n:a.count, mat:o.material.type, at:[p.position.x,p.position.y,p.position.z].map(v=>Math.round(v))}); } }); return out;})()"""))
    print('errors:',e[:4]); b.close()
