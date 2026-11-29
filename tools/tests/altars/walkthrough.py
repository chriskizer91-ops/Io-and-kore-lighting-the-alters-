# The altars walk-through on play/altars-test.html, recorded as pictures (and stitched into a video by video.sh):
# raise a lesser altar, earn a level during a fight (the line waits), the line, build the altar in the workshop's
# focused view, the growth numbers, rest and save, reload and still have it; then a second level at the great altar.
#   python3 tools/tests/altars/walkthrough.py [out folder] [--phone]
# Headless Chrome with SwiftShader: a few frames a second, so every wait watches the page, not the clock.
import sys, time, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
PAGE = 'file://' + ROOT + '/play/altars-test.html'
PHONE = '--phone' in sys.argv
OUT = ([a for a in sys.argv[1:] if not a.startswith('--')] or ['/home/claude/shots/walk' + ('_phone' if PHONE else '')])[0]
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT):
    if f.endswith('.png'): os.remove(os.path.join(OUT, f))
seq = []; T0 = time.time()
def log(*a): print(f'{time.time() - T0:7.1f}s', *a, flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if PHONE else b.new_context(viewport={'width': 1280, 'height': 800})
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    def shot(name, hold=2.0):
        path = f'{OUT}/{len(seq):02d}_{name}.png'; pg.screenshot(path=path); seq.append((path, hold)); log('shot', name)
    def cap(s): pg.evaluate('s => __T.cap(s)', s)
    def frames(n=3, timeout=120):  # let the test page draw n more frames
        f0 = pg.evaluate('__T.frames'); t = time.time()
        while pg.evaluate('__T.frames') < f0 + n and time.time() - t < timeout: time.sleep(0.2)
    def until(js, timeout=240):
        t = time.time()
        while not pg.evaluate(js):
            if time.time() - t > timeout: raise Exception('timed out waiting for ' + js)
            time.sleep(0.25)
    def tap(sel):
        if PHONE: pg.tap(sel)
        else: pg.click(sel)
    def menu(a): tap('#menuBtn'); time.sleep(0.3); tap(f'[data-a="{a}"]'); time.sleep(0.3)
    def tap_at(x, y):
        if PHONE: pg.touchscreen.tap(x, y)
        else: pg.mouse.move(x - 4, y - 4); time.sleep(0.15); pg.mouse.move(x, y); time.sleep(0.6); pg.mouse.click(x, y)
    def ws_open(): until("!!document.querySelector('#altar-workshop-host') && document.querySelector('#altar-workshop-host').style.display === '' && !!window.__W")
    def ws_thumbs(): until("(() => { const r = document.querySelector('#altar-workshop-host').shadowRoot; return r.querySelectorAll('.th').length > 0 && !r.querySelector('.pic.wait') && !r.querySelector('#loading'); })()", 300)
    def place(pid, x, y, z):
        tap(f'#altar-workshop-host .th[data-id="{pid}"]'); time.sleep(0.8)
        sx, sy = pg.evaluate('([x, y, z]) => __W.project(x, y, z)', [x, y, z]); tap_at(sx, sy); time.sleep(1.2)
        n = pg.evaluate('__W.items().length'); log('placed', pid, '->', n, 'pieces'); return n

    # ---- 1. a new game
    pg.goto(PAGE); pg.evaluate('() => localStorage.clear()'); pg.goto(PAGE + '#'); pg.reload()
    until('window.__ready', 300); frames(4)
    cap('A new game. The lesser altar sleeps in the ground: only its star stone shows.'); shot('start', 3)
    # ---- 2. walk to it and raise it
    pg.evaluate('__T.walkTo(0)'); until('!__T.walking'); frames(3)
    cap('Walk up to it: "Raise the altar".'); shot('at_the_stone', 2.5)
    tap('#act'); log('raising')
    for k in range(4): time.sleep(0.7); frames(1); cap('It rises in a moment.'); shot(f'rising_{k}', 0.6)
    until('__T.rest.list[0].rising == null'); frames(3); cap('Standing: a little table altar with its cloth, candles, the niche stone.'); shot('raised', 3)
    # ---- 3. earn a level during a fight: the line waits
    pg.evaluate('__T.fight = true'); menu('level'); frames(4)
    cap('A level is earned mid-fight (test button). No line, no chime: never mid-fight.'); shot('level_in_fight', 3)
    pg.evaluate('__T.fight = false'); frames(2); until("document.querySelector('#line').classList.contains('on')", 60); frames(2)
    cap('The fight ends: a chime, and the line. The star by the level glows.'); shot('the_line', 3.2)
    # ---- 4. build the altar
    until("!document.querySelector('#act').classList.contains('gone') && document.querySelector('#act').textContent === 'Build the altar'", 60)
    cap('At the altar: "Build the altar".'); shot('build_button', 2.2)
    tap('#act'); ws_open(); ws_thumbs(); time.sleep(2)
    cap("The workshop opens on this altar, with only what level 2's altar may hold."); shot('workshop_focused', 3.5)
    for pid, x, z in [('candle', -0.12, 0.3), ('bottle', 0.22, 0.24), ('crystal', 0.0, 0.02), ('herbbundle', 0.24, -0.06)]:
        place(pid, x, 0.73, z)
    time.sleep(1.5); cap('Four pieces set. The panel says what they give, before anything is built.'); shot('pieces_set', 3.5)
    tap('#altar-workshop-host #lvlp .go'); log('raise the altar'); time.sleep(1.0); cap('Raise the altar: the candles kindle.'); shot('ritual', 1.5)
    until("!!document.querySelector('#altar-workshop-host').shadowRoot.querySelector('#grew')", 120); time.sleep(1.2)
    cap('What grew, in numbers: one altar grows both witches.'); shot('growth_numbers', 4.5)
    tap('#altar-workshop-host #grew .done'); until("document.querySelector('#altar-workshop-host').style.display === 'none'"); frames(5)
    cap('Back in the clearing: the pieces stay on the altar.'); shot('dressed_altar', 3)
    lv = pg.evaluate('__T.RS.level'); log('level now', lv)
    # ---- 5. rest and save, reload
    menu('hit'); frames(3); cap('A hard fight: their light is low.'); shot('hurt', 2.5)
    until("document.querySelector('#act').textContent === 'Rest'", 60); tap('#act'); time.sleep(0.6); frames(2)
    cap('Rest: the star runs gold, light comes back, the game is saved.'); shot('rest_saved', 3)
    saved = pg.evaluate("() => ({ rules: JSON.parse(localStorage.getItem('altars-test.rules')).level, rests: JSON.parse(localStorage.getItem('altars-test.rests')) })"); log('saved', json.dumps(saved)[:300])
    pg.reload(); until('window.__ready', 300); frames(5)
    after = pg.evaluate("() => ({ level: __T.RS.level, altars: __T.RS.altars.length, raised: __T.rest.isRaised(__T.rest.list[0]), pieces: __T.rest.list[0].pieces ? __T.rest.list[0].pieces.children.length : 0, light: __T.RS.witches.io.light })"); log('after reload', after)
    cap(f"Reloaded: still level {after['level']}, the altar standing with its {after['pieces']} pieces, waking where they rested."); shot('after_reload', 3.5)
    # ---- 6. the great altar: dark until its rite lights it, a milestone that rests and saves by itself
    menu('hit'); pg.evaluate('__T.walkTo(2)'); until('!__T.walking'); frames(3)
    cap('The great altar stands dark until its rite is done. Their light is low.'); shot('great_dark', 3)
    menu('light'); log('lighting the great altar')
    for k in range(4): time.sleep(1.2); frames(2); cap('Its rite done, the great altar is lit: a milestone.'); shot(f'great_lighting_{k}', 0.8)
    frames(6); cap('Lit, it rests them and saves by itself. From now on it is a rest point too.'); shot('great_lit_saved', 3.2)
    lit = pg.evaluate("() => ({ lit: __T.rest.isLit(__T.rest.list[2]), last: __T.rest.state.last, light: [__T.RS.witches.io.light, __T.RS.witches.kore.light], saved: JSON.parse(localStorage.getItem('altars-test.rests')).lit })"); log('lit', lit)
    menu('level'); until("document.querySelector('#line').classList.contains('on')", 60); frames(3)
    cap('Level 3 earned, here at the great altar.'); shot('great_altar', 3)
    until("document.querySelector('#act').textContent === 'Build the altar'", 60); tap('#act'); ws_open(); ws_thumbs(); time.sleep(2)
    cap("The great altar's centre stone takes this level's five pieces."); shot('workshop_great', 3)
    for pid, x, z in [('candle', -0.45, 0.35), ('candle', 0.45, 0.35), ('crystal', 0.0, -0.1), ('bones', 0.3, -0.35), ('brasscrescent', -0.3, -0.35)]:
        place(pid, x, 1.67, z)
    time.sleep(1.5); shot('great_pieces', 3)
    tap('#altar-workshop-host #lvlp .go'); until("!!document.querySelector('#altar-workshop-host').shadowRoot.querySelector('#grew')", 120); time.sleep(1.2)
    cap('Level 3: what grew.'); shot('great_growth', 4)
    tap('#altar-workshop-host #grew .done'); until("document.querySelector('#altar-workshop-host').style.display === 'none'"); frames(5)
    cap('Built and saved. The pieces stay on the centre stone.'); shot('great_dressed', 3)
    pg.reload(); until('window.__ready', 300); frames(6)
    after2 = pg.evaluate("() => ({ level: __T.RS.level, greatLit: __T.rest.isLit(__T.rest.list[2]), last: __T.rest.state.last, greatPieces: __T.rest.list[2].pieces ? __T.rest.list[2].pieces.children.length : 0 })"); log('after second reload', after2)
    cap(f"Reloaded again: level {after2['level']}, the great altar still lit with its {after2['greatPieces']} pieces, waking at it."); shot('after_reload_great', 3.5)
    final = pg.evaluate("() => ({ level: __T.RS.level, altars: __T.RS.altars.map(a => ({ level: a.level, at: a.at, pieces: a.pieces.map(p => p.kind) })), light: [__T.RS.witches.io.light, __T.RS.witches.kore.light] })"); log('final', json.dumps(final))
    json.dump({ 'saved': saved, 'afterReload': after, 'greatLit': lit, 'afterReloadGreat': after2, 'final': final, 'errors': [e for e in errs if 'GL Driver' not in e], 'seconds': round(time.time() - T0) }, open(f'{OUT}/result.json', 'w'), indent=1)
    with open(f'{OUT}/sequence.txt', 'w') as f:
        for path, hold in seq: f.write(f"file '{path}'\nduration {hold}\n")
        f.write(f"file '{seq[-1][0]}'\n")
    log('errors:', [e for e in errs if 'GL Driver' not in e][:6]); b.close()
