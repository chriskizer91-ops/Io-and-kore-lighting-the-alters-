# The airship in the home valley: Noi flies in, lands, greets, the witches board, she lifts away.
# Screenshots at each step; numbers: what the saves hold before leaving. Game time, not real time (the test browser is slow).
import time, json, os, sys
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/io-and-kore-lighting-the-alters-'; OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/shots/air/valley'
os.makedirs(OUT, exist_ok=True)
SEED = {'eleven-altars.progress': json.dumps({'learned': ['lantern', 'windcall', 'moonstep'], 'kindled': [5, 6, 7]}),
        'eleven-altars.rules': json.dumps({'v': 2, 'xp': 185, 'level': 2, 'altars': [{'level': 2, 'pieces': [{'kind': 'candle'}, {'kind': 'jar'}]}], 'bag': {}, 'witches': {}})}
def shot(pg, path):   # hold the airship's clock still while the slow test browser takes the picture
    pg.evaluate('__AIR.freeze=true'); time.sleep(1.5); pg.screenshot(path=path, timeout=300000); pg.evaluate('__AIR.freeze=false')
def closeup(pg, path, cam, look):   # a picture from a chosen camera, drawn by the airship with the game's look
    pg.evaluate('([c,l])=>{ __AIR.freeze=true; __G().S.building=true; const C=__G().camera; C.position.set(...c); C.lookAt(...l); C.updateMatrixWorld(); __AIR.draw(); }', [cam, look])
    time.sleep(1.5); pg.screenshot(path=path, timeout=300000); pg.evaluate('()=>{ __G().S.building=false; __AIR.freeze=false; }')
def wait_game(pg, secs, every=0.5):
    t0 = pg.evaluate('__AIR.t')
    while pg.evaluate('__AIR.t') - t0 < secs: time.sleep(every)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 680}); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto('file://' + ROOT + '/play/airship-test.html')
    pg.evaluate('(s)=>{ localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }', SEED)
    pg.goto('file://' + ROOT + '/play/airship-test.html?auto=laptop&stay=1'); pg.wait_for_function('window.__airReady', timeout=600000)
    pg.evaluate("()=>{ const g=__G(); g.S.dtMax=0.2; const s=__AIR.spot; g.player.pos.set(s.x-14, 0, s.z+6); g.player.pos.y=g.world.h(s.x-14,s.z+6); g.player.yaw=1.9; g.S.camYaw=1.9; g.S.camPitch=0.2; g.S.camDist=9; }")
    time.sleep(3)
    before = pg.evaluate("()=>({ progress: __G().progress(), rules: JSON.parse(localStorage.getItem('eleven-altars.rules')) })")
    print('before', json.dumps(before))
    pg.evaluate('__AIR.arrive()')
    pg.evaluate("()=>{ const g=__G(), s=__AIR.ship.root.position, p=g.player.pos; g.S.camYaw=Math.atan2(s.x-p.x, s.z-p.z); g.S.camPitch=0.05; g.S.camDist=7; }"); time.sleep(3)
    pg.wait_for_function("__AIR.t > __AIR.st.fly * 0.74 && (__AIR.freeze = true)", timeout=900000)
    sp = pg.evaluate('__AIR.ship.root.position.toArray()'); pl = pg.evaluate('__G().player.pos.toArray()')
    import math; dx, dz = pl[0] - sp[0], pl[2] - sp[2]; L = math.hypot(dx, dz) or 1
    closeup(pg, f'{OUT}/01-airship-coming-in.png', [sp[0] + dx / L * 26 + 8, sp[1] - 6, sp[2] + dz / L * 26], [sp[0], sp[1] + 1, sp[2]]); print('shot 1, state', pg.evaluate('__AIR.state'), 'ship at', [round(v) for v in sp])
    pg.wait_for_function("__AIR.state==='docking' && __AIR.t > 0.9 && (__AIR.freeze = true)", timeout=900000)
    f = pg.evaluate('__AIR.foot.toArray()'); s0 = pg.evaluate('[__AIR.spot.x, __AIR.hoverY, __AIR.spot.z]')
    closeup(pg, f'{OUT}/01b-landing-plank-down.png', [f[0] - 9, f[1] + 3.0, f[2] + 6], [(f[0] + s0[0]) / 2, f[1] + 1.6, (f[2] + s0[2]) / 2]); print('shot 1b')
    pg.wait_for_function("__AIR.state==='landed'", timeout=900000); time.sleep(2)
    pg.screenshot(path=f'{OUT}/02-landed-noi-waits.png'); print('shot 2')
    # walk up to Noi
    pg.evaluate("()=>{ const g=__G(), n=__AIR.noiSpot; g.player.pos.set(n.x-3.2, 0, n.z+0.6); g.player.pos.y=g.world.h(n.x-3.2,n.z+0.6); g.player.yaw=Math.PI/2; g.S.camYaw=Math.PI/2-0.45; g.S.camPitch=0.06; g.S.camDist=4.2; }")
    wait_game(pg, 2.5); pg.screenshot(path=f'{OUT}/03-near-noi-talk-button.png'); print('shot 3, talk button shown:', pg.evaluate("!document.querySelector('#air-talk').classList.contains('air-gone')"))
    pg.click('#air-talk'); wait_game(pg, 1.6); pg.screenshot(path=f'{OUT}/04-noi-greets.png'); print('shot 4:', pg.evaluate("document.querySelector('#air-say').innerText"))
    n = pg.evaluate('__AIR.noiSpot.toArray()'); pl = pg.evaluate('__G().player.pos.toArray()')
    closeup(pg, f'{OUT}/04b-noi-greets-close.png', [n[0] - 1.4, n[1] + 1.6, n[2] - 3.4], [(n[0] + pl[0]) / 2, n[1] + 1.25, (n[2] + pl[2]) / 2])
    pg.click('#air-say button.go'); wait_game(pg, 3); shot(pg, f'{OUT}/05-boarding.png'); print('shot 5')
    wait_game(pg, 4); shot(pg, f'{OUT}/06-up-the-plank.png'); print('shot 6')
    pg.wait_for_function("__AIR.st.upT", timeout=900000); print('at lift-off, on deck:', pg.evaluate("()=>[__AIR.c.witches.io.pos, __AIR.c.witches.kore.pos, __AIR.noi.root.position].map(v=>v.toArray().map(x=>+x.toFixed(1)))"), 'ship', pg.evaluate('__AIR.ship.root.position.toArray()')); wait_game(pg, 3.5); shot(pg, f'{OUT}/07-lifting-away.png'); print('shot 7')
    pg.wait_for_function("window.__LEFT", timeout=900000)
    left = pg.evaluate('window.__LEFT'); t = pg.evaluate('({bytes: __AIR.lastTicket.bytes, link: __AIR.lastTicket.linkBytes, keys: Object.keys(__AIR.lastTicket.ticket.saves)})')
    print('left for', left[:300]); print('ticket', json.dumps(t))
    open(f'{OUT}/left.txt', 'w').write(left)
    print('errors', [e for e in errs if 'ReadPixels' not in e and 'GPU stall' not in e][:6]); b.close()
