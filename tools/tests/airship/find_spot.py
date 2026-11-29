# Finds a landing spot near the Moon Circle: flat under the ship and the plank, no trees, rocks or stones in the way.
import time, json
from playwright.sync_api import sync_playwright
PAGE = '/home/claude/io-and-kore-lighting-the-alters-/play/airship-test.html'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 800, 'height': 500}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + PAGE + '?auto=laptop'); pg.wait_for_function('window.__airReady', timeout=600000)
    r = pg.evaluate('''()=>{ const g=__G(), W=g.world, out=[];
      const clear=(x,z,r)=>{ const p={x,z}; W.collide(p,r); return Math.hypot(p.x-x,p.z-z)<1e-3 && (g.solids.floor? g.solids.floor(x, W.h(x,z)+3, z, 0.5, 6)===null : true); };
      for (let R=24; R<=60; R+=4) for (let a=0;a<360;a+=10) { const cx=Math.sin(a*Math.PI/180)*R, cz=-470+Math.cos(a*Math.PI/180)*R; 
        let lo=1e9,hi=-1e9, ok=true; for (let dx=-9; dx<=9; dx+=1.5) for (let dz=-9; dz<=9; dz+=1.5) { const h=W.h(cx+dx,cz+dz); lo=Math.min(lo,h); hi=Math.max(hi,h); if (Math.hypot(dx,dz)<9 && !clear(cx+dx,cz+dz,0.6)) ok=false; }
        if (ok) out.push([+(hi-lo).toFixed(2), R, a, +cx.toFixed(1), +cz.toFixed(1), +W.h(cx,cz).toFixed(1)]); }
      out.sort((a,b)=>a[0]-b[0]); return {spots: out.slice(0,12), circle: W.h(0,-470), spawn: W.h(0,-525)}; }''')
    print(json.dumps(r)); print(errs[:3]); b.close()
