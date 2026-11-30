# The Heartwood on an upright phone screen (390 x 844, touch): the play screen, a story line, the Rite of the Rings'
# panel and Rootway's chooser, each a picture.   python3 phone.py <page.html> <out dir>
import sys, os, time
from playwright.sync_api import sync_playwright
page, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + page + '#auto-phone'); pg.evaluate('()=>localStorage.clear()'); pg.reload()
    pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
    pg.evaluate('()=>{ __G().S.bench = true; }'); time.sleep(9)
    pg.screenshot(path=f'{OUT}/phone_play.jpg', quality=82, type='jpeg')
    pg.evaluate("()=>__G().ch.lines.now('Far off under the trees, a bell is ringing by itself. With every stroke the corruption spreads a little further.', 6000)"); time.sleep(1.5)
    pg.screenshot(path=f'{OUT}/phone_story_line.jpg', quality=82, type='jpeg')
    # the cut trunk and its panel
    pg.evaluate("""()=>{ const g=__G(), S=g.ch.S; for (const w of [g.player,g.ally]) { w.pos.set(S.rings.x-Math.sin(S.rings.yaw)*3,0,S.rings.z-Math.cos(S.rings.yaw)*3); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.camYaw=S.rings.yaw; }"""); time.sleep(3)
    pg.evaluate('()=>__G().riteKey()'); time.sleep(2)
    pg.screenshot(path=f'{OUT}/phone_rite_panel.jpg', quality=82, type='jpeg')
    pg.evaluate("()=>{ const b=document.querySelector('#chRite .leave'); b && b.click(); }"); time.sleep(1)
    # Rootway's chooser at the green lake's tree (learned for the picture)
    pg.evaluate("""()=>{ const g=__G(), c=g.ch, t=c.S.trees[0]; if (!c.store.s.learned.includes('rootway')) c.store.s.learned.push('rootway'); c.marks.setRootGlow(1);
      for (const w of [g.player,g.ally]) { w.pos.set(t.exit.x,0,t.exit.z); w.pos.y=g.world.h(w.pos.x,w.pos.z); w.ringLast=null; } g.S.spell='rootway'; }"""); time.sleep(3)
    pg.evaluate('()=>__G().riteKey()'); time.sleep(1.5)
    pg.screenshot(path=f'{OUT}/phone_rootway.jpg', quality=82, type='jpeg')
    print('errors', errs[:5]); b.close()
