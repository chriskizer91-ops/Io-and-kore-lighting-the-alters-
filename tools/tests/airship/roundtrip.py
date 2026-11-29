# On a phone screen: the stand-in page (Noi waiting), talking to him, boarding, the map's choices (now three places
# open), and flying home: the witches arrive back in the home valley by airship with their saves.
import time, json, os, sys
from playwright.sync_api import sync_playwright
ROOT = '/home/claude/io-and-kore-lighting-the-alters-'; OUT = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] != 'nohome' else '/home/claude/shots/air/round'
os.makedirs(OUT, exist_ok=True)
SEED = {'eleven-altars.progress': json.dumps({'learned': ['lantern', 'windcall', 'moonstep', 'threadbridge'], 'kindled': [5, 6, 7, 8]}),
        'eleven-altars.rules': json.dumps({'v': 2, 'xp': 260, 'level': 3, 'altars': [], 'bag': {}, 'witches': {}}),
        'eleven-altars.travel': json.dumps({'at': 'mirrormere', 'reached': ['home', 'mirrormere'], 'lit': [], 'visits': {'mirrormere': 1}, 'metNoi': True})}
PHONE = dict(viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True, device_scale_factor=2)
def freeze_shot(pg, path): pg.evaluate('__AIR.freeze=true'); time.sleep(1.2); pg.screenshot(path=path, timeout=300000); pg.evaluate('__AIR.freeze=false')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    errs = []
    ctx = b.new_context(**PHONE); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('file://' + ROOT + '/play/airship-standin.html'); pg.evaluate('(s)=>{ localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }', SEED)
    pg.goto('file://' + ROOT + '/play/airship-standin.html?stay=1'); pg.wait_for_function("window.__ready && __AIR.state==='landed'", timeout=600000)
    pg.evaluate("()=>{ window.__dtMax=0.2; const n=__AIR.noiSpot, io=__AIR.c.witches.io; io.pos.set(n.x-0.5, 0, n.z+3.2); }"); time.sleep(2); pg.evaluate("()=>{ const n=__AIR.noiSpot, io=__AIR.c.witches.io; __S.yaw=Math.atan2(n.x-io.pos.x, n.z-io.pos.z)+0.35; __S.pitch=0.12; __S.dist=5; }"); time.sleep(2)
    pg.screenshot(path=f'{OUT}/p1-phone-near-noi.png'); print('talk button:', pg.evaluate("!document.querySelector('#air-talk').classList.contains('air-gone')"))
    pg.tap('#air-talk'); time.sleep(3); pg.screenshot(path=f'{OUT}/p2-phone-noi-talks.png'); print('says:', pg.evaluate("document.querySelector('#air-say p').innerText"))
    pg.tap('#air-say button.go'); pg.wait_for_function('window.__LEFT', timeout=900000); left = pg.evaluate('window.__LEFT'); print('map link open=', left.split('open=')[1].split('&')[0])
    pg.close()
    pm = ctx.new_page(); pm.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pm.goto(left.replace('?travel=1', '?travel=1&stay=1')); pm.wait_for_function("window.__travel && document.getElementById('load').hidden", timeout=900000); time.sleep(8)
    pm.screenshot(path=f'{OUT}/p3-phone-map-where-to.png', timeout=300000); print('open on the map:', pm.evaluate('__travel.open'))
    pm.evaluate("__travel.pick('home')"); time.sleep(6); pm.evaluate('__travel.fly()'); pm.wait_for_function('window.__flight && __flight.done', timeout=600000)
    home = pm.evaluate('__flight.url'); print('to', home[:160]); b.close()
    if 'nohome' in sys.argv: sys.exit(0)
    # arriving home, in a laptop-sized window (a fresh browser: the link alone carries the saves)
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1100, 'height': 680}); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(home); pg.wait_for_function('window.__airReady', timeout=600000); pg.evaluate('__G().S.dtMax=0.2')
    print('ticket came by', pg.evaluate('window.__TICKET && __TICKET.came'))
    pg.wait_for_function('__AIR.st.down', timeout=900000); t0 = pg.evaluate('__AIR.t')
    while pg.evaluate('__AIR.t') - t0 < 3.5: time.sleep(0.5)
    freeze_shot(pg, f'{OUT}/p4-home-again-stepping-off.png')
    pg.wait_for_function("__AIR.state==='landed'", timeout=900000); time.sleep(3); pg.screenshot(path=f'{OUT}/p5-home-again-play.png')
    print('home again:', json.dumps(pg.evaluate("()=>({ progress: __G().progress(), rules: JSON.parse(localStorage.getItem('eleven-altars.rules')), travel: JSON.parse(localStorage.getItem('eleven-altars.travel')), player: __G().player.pos.toArray().map(v=>+v.toFixed(1)) })")))
    print('errors', errs[:6]); b.close()
