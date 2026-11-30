# Pictures of the Heartwood's places, from cameras set from the chapter's own sites (game/src/chapter/heartwood/sites.js).
#   python3 tour.py <page.html> <out dir> [preset] [names]
import sys, time, os, json
from playwright.sync_api import sync_playwright
page, OUT = sys.argv[1], sys.argv[2]; preset = sys.argv[3] if len(sys.argv) > 3 else 'laptop'; ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None
os.makedirs(OUT, exist_ok=True)
# each view: the witches stand at `at`; the camera sits `cam` from it (metres: along the view, up, sideways) looking at `look`
VIEWS = {
  'arch_outside': "{at: S.arch.foot, from: [S.arch.foot.x+Math.cos(S.arch.a)*26, 9, S.arch.foot.z+Math.sin(S.arch.a)*26], to: [S.arch.x, 10, S.arch.z]}",
  'ring_from_above': "{at: S.arch.foot, from: [S.ring.x+Math.cos(S.arch.a)*140, 120, S.ring.z+Math.sin(S.arch.a)*140], to: [S.ring.x, 10, S.ring.z]}",
  'clearing_inside': "{at: S.arch.inner, from: [S.arch.inner.x+Math.cos(S.arch.a)*4, 6, S.arch.inner.z+Math.sin(S.arch.a)*4], to: [S.knell.x, 4, S.knell.z]}",
  'knell_close': "{at: S.hart, from: [S.knell.x+Math.cos(S.arch.a)*16+5, 6, S.knell.z+Math.sin(S.arch.a)*16], to: [S.knell.x, 3, S.knell.z]}",
  'belfry_stump': "{at: S.arch.inner, from: [S.tower.x+14, 7, S.tower.z+10], to: [S.tower.x, 3, S.tower.z]}",
  'altar_oak': "{at: S.great, from: [S.great.x+(S.great.z-S.oak.z)*1.0+(S.great.x-S.oak.x)*0.3, 7, S.great.z-(S.great.x-S.oak.x)*1.0+(S.great.z-S.oak.z)*0.3], to: [S.oak.x, 5, S.oak.z]}",
  'rite_trunk': "{at: S.rings, from: [S.rings.x+3.5, 2.6, S.rings.z+3.5], to: [S.rings.x, 0.6, S.rings.z]}",
  'chapel': "{at: S.chapel, from: [S.chapel.x+22, 9, S.chapel.z-18], to: [S.chapel.x, 3, S.chapel.z]}",
  'gate': "{at: S.gate, from: [S.gate.x+S.gate.out.x*13, 5, S.gate.z+S.gate.out.z*13], to: [S.gate.x, 4, S.gate.z]}",
  'hollow_giant': "{at: S.hollow, from: [S.hollow.x+Math.cos(Math.atan2(-S.hollow.z,-S.hollow.x))*22, 6, S.hollow.z+Math.sin(Math.atan2(-S.hollow.z,-S.hollow.x))*22], to: [S.hollow.x, 10, S.hollow.z]}",
  'bridge': "{at: S.bridge.a, from: [S.bridge.mid.x+(S.bridge.b.z-S.bridge.a.z)*0.55, 14, S.bridge.mid.z-(S.bridge.b.x-S.bridge.a.x)*0.55], to: [S.bridge.mid.x, 2, S.bridge.mid.z]}",
  'landing': "{at: S.spawn, from: [S.spawn.x+S.landing.out.x*22, 8, S.spawn.z+S.landing.out.z*22], to: [S.landing.x, 2, S.landing.z]}",
  'town': "{at: S.town, from: [S.town.x+60, 30, S.town.z-50], to: [S.town.x, 2, S.town.z]}",
}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    ctx = b.new_context(viewport={'width': 1000, 'height': 640}); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto('file://' + page + '#auto-' + preset); pg.wait_for_function('window.__G && window.__G().S.started', timeout=900000)
    pg.evaluate('()=>{ __G().S.bench = true; }')
    for name, js in VIEWS.items():
        if ONLY and name not in ONLY: continue
        pg.evaluate("""(js)=>{ const g=__G(), S=g.ch.S, W=g.world, v=eval('('+js+')'), H=(x,z)=>Math.max(W.h(x,z), W.wlAt(x,z));
          for (const w of [g.player, g.ally]) { w.pos.set(v.at.x+(w===g.ally?-1.8:0), 0, v.at.z+(w===g.ally?-1.2:0)); w.pos.y=H(w.pos.x,w.pos.z); w.vy=0; w.ground=true; w.soar=false; w.ringLast=null; }
          g.S.shot={ p:[v.from[0], H(v.from[0], v.from[2])+v.from[1], v.from[2]], l:[v.to[0], H(v.to[0], v.to[2])+v.to[1], v.to[2]] }; }""", js)
        time.sleep(7)
        pg.screenshot(path=f'{OUT}/{name}.jpg', quality=82, type='jpeg')
        print(name, pg.evaluate('__G().renderer.info.render.triangles'))
    print('ERRORS', len(errs), errs[:5]); b.close()
