# The gear slip's hooks for main.js, as one script: python3 src/gear/hooks.py src/main.js (run from game/). The hub applies these
# (by hand or with this); tested on a copy of main.js at ddce202 (the merged game, before chapter2's changes).
import sys
p = sys.argv[1]; s = open(p).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80]); s = s.replace(a, b)
# 1. imports
rep("import { Blades } from './blades/attacks.js';", "import { Blades, STANDIN } from './blades/attacks.js';\nimport { createGear } from './gear/screens.js';\nimport { WitchTrinkets } from './gear/fit.js';\nimport { bladeForGear } from './blades/catalog.js';")
# 2. the witches wear what the rules say; the Gear screen and the altar sheet
rep("  growthSetup(W);\n", """  growthSetup(W);
  for (const w of [W.io, W.kore]) { const worn = RS.witches[w.kind].worn; w.trinkets = new WitchTrinkets(w.m, w.kind); w.trinkets.setBangle(worn.bangle); w.trinkets.setCharm(worn.charm); const bl = bladeForGear(worn.blade); if (bl) blades.setBlade(w, bl); }
  gear = createGear(R, () => RS, { who: () => player.kind, onChange: saveRules,
    onWear: (k, slot, id, blade) => { const w = W[k]; if (slot === 'blade' && blade) blades.setBlade(w, blade); if (slot === 'bangle') w.trinkets.setBangle(id); if (slot === 'charm') w.trinkets.setCharm(id); },
    pause: () => { S.paused = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (_) { } input.keys = {}; input.x = input.y = 0; }, resume: () => { S.paused = false; } });
""")
rep("let blades, hour, curtain; // the blades slip", "let blades, hour, curtain; // the blades slip\nlet gear; // the gear slip")
# 3. resting at an altar opens the altar sheet (if the bag holds anything)
rep("  else rests.rest(o);\n  updateRiteBtn(true); return true;", "  else { rests.rest(o); gear.atAltar({ id: o.id, kind: o.kind, rested: true }); }\n  updateRiteBtn(true); return true;")
# 4. spells on the Gnaw use the rules' numbers (never below the game's)
rep("  if (!t || t.entity) { try { return fallback * R.witchingNow(RS, w.kind).spellPower; } catch (_) { return fallback; } }\n  try { const r = R.spellHit(RS, w.kind, id, foeKey(t)); if (!r.ok || !r.hits.length) return fallback; return Math.max(fallback, r.damage / r.hits.length); } catch (_) { return fallback; }",
    "  if (!t) { try { return fallback * R.witchingNow(RS, w.kind).spellPower; } catch (_) { return fallback; } }\n  return R.boltPower(RS, w.kind, id, t.entity ? 'wraith' : foeKey(t), fallback);")
# 5. great rituals and blades on the Gnaw
rep("great: (t, p) => { if (t === star) { if (star.hit(p) === 'unbound') toast('The Hollow Star… remembers it was a star.', 5000); } else if (t.entity) wraiths.hit(t, p, true); },",
    "great: (t, p, c) => { if (t === star) { if (star.hit(p) === 'unbound') toast('The Hollow Star… remembers it was a star.', 5000); } else if (t.entity) wraiths.hit(t, p * (c ? R.greatScale(RS, c.kind, 'wraith', c.kind === 'io' ? 450 : 270) : 1), true); },")
rep("  if (kind === 'entity') { R.witchingFrom(RS, 'thread');", "  if (kind === 'entity') { amount *= R.bladeScale(RS, w.kind, 'wraith', STANDIN[w.kind].light[0] * ((blades.get(w) && blades.get(w).b.info.power) || 1)); R.witchingFrom(RS, 'thread');")
# 6. each frame: the charms swing
rep("  R.tick(RS, dt);\n", "  R.tick(RS, dt);\n  for (const w of [player, ally]) if (w.trinkets) w.trinkets.update(dt, w.speed || 0);\n")
# the Gear screen is up: Escape and P belong to it
open(p, 'w').write(s); print('hooks applied')
