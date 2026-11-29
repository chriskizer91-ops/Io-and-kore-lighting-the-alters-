# The blades slip's hooks for the hub: applies every edit to main.js in one go (they are also listed in docs/slips/blades.md).
# Run from game/:  python3 src/blades/hooks.py src/main.js        (add --test for the test hook window.__B)
# Checked on November 29, 2026 against main.js at dcefcfc: the game builds and plays with them, no errors.
import sys
p = sys.argv[1]; s = open(p).read()
def rep(a, b):
    global s
    assert a in s, 'missing: ' + a[:70]; s = s.replace(a, b, 1)
# 1. imports
rep("import { runBench, countLoaded } from './bench.js';", "import { runBench, countLoaded } from './bench.js';\nimport { Blades } from './blades/attacks.js';\nimport { bindBladeInput } from './blades/ui.js';\nimport { WitchingHour } from './trance/trance.js';\nimport { CurtainCall } from './trance/curtain.js';")
# 2. globals
rep("let Q, renderer, scene, camera, composer, world, parts, bolts, creatures, spires, star, clock, altars, great, wraiths, bloom, mapUI, grim;", "let Q, renderer, scene, camera, composer, world, parts, bolts, creatures, spires, star, clock, altars, great, wraiths, bloom, mapUI, grim;\nlet blades, hour, curtain; // the blades slip")
# 3. start(): after both witches exist
rep("  player = W.io; ally = W.kore;\n", "  player = W.io; ally = W.kore;\n  blades = new Blades(scene, parts); hour = new WitchingHour(scene); curtain = new CurtainCall(scene, parts, great);\n  for (const w of [W.io, W.kore]) { blades.add(w, { level: 1 }); hour.add(w); }\n")
# 4. bindInput(): the C key and the phone's Blade button
rep("  $('#again').addEventListener('click', () => $('#win').classList.add('gone'));\n}", "  $('#again').addEventListener('click', () => $('#win').classList.add('gone'));\n  bindBladeInput({ press: () => { if (!S.paused && !S.building) blades.press(player); }, release: () => blades.release(player) });\n}")
# 5. swap(): let go of a held blade
rep("function swap() {\n  [player, ally] = [ally, player];", "function swap() {\n  blades.release(player);\n  [player, ally] = [ally, player];")
# 6. ultimate(): Curtain Call while Kore's Witching Hour runs
rep("  great.ritual(w, w.kind, tgt);\n  w.cd.ult = w.kind === 'io' ? 20 : 15;", "  if (w.kind === 'kore' && hour.active(w)) curtain.cast(w, tgt); else great.ritual(w, w.kind, tgt);\n  w.cd.ult = w.kind === 'io' ? 20 : 15;")
rep("if (w === player) toast(w.kind === 'io' ? 'Io prays… Lunara, answer us.' : 'Kore draws the seal… Sealed Fate.', 2200);", "if (w === player) toast(w.kind === 'io' ? 'Io prays… Lunara, answer us.' : hour.active(w) ? 'Kore takes the stage… Curtain Call.' : 'Kore draws the seal… Sealed Fate.', 2200);")
# 7. the loop: blades after both witches have moved; the Hour's look; Curtain Call after great.update
rep("  allyAI(dt);\n", "  allyAI(dt);\n  blades.update(dt, { targets: bladeTargets, hit: bladeHit, trance: w => hour.active(w), camera });\n  hour.update(dt, camera, innerHeight);\n")
rep("  wraiths.update(dt, S.t, {", "  curtain.update(dt, camera);\n  wraiths.update(dt, S.t, {")
# 8. what blades can hit, and what a hit does
rep("function taint(w, dmg, src) {", """// the blades slip: what a blade can hit (beasts, the Gnaw, hostile motes), and what a hit does
function bladeTargets() { return spellTargets().filter(t => !t.altar && !spires.list.includes(t) && t !== star); }
function bladeHit(t, amount, w, kind) {
  if (kind === 'entity') { if (wraiths.hit(t, amount, true) === 'banished') toast(`The ${t.name} is cut loose.`, 3000); }
  else if (kind === 'beast') onFree(creatures.hit(t, amount, w.target), t);
  else if (kind === 'mote') { t.mote.life = 0; parts.burst(t.mote.pos, COL.free, 14, 3, 0.3, 0.5); }
}
function taint(w, dmg, src) {""")
# 9. the ally uses her blade on anything close (optional)
rep("      else cast(a, t);\n", "      else if (Math.hypot(t.point().x - a.pos.x, t.point().z - a.pos.z) < (t.entity ? 5 : 2.6) && !t.mote) { blades.press(a); setTimeout(() => blades.release(a), 60); }\n      else cast(a, t);\n")
# 10. the controls line on the start screen
rep("click cast · right-click / E special", "click cast · C blade (hold for a heavy swing) · right-click / E special")
rep("buttons cast, spell, great spell, dash, jump", "buttons cast, blade (hold it for a heavy swing), spell, great spell, dash, jump")
# test hook only (--test): reach the new parts from a test script
if '--test' in sys.argv: s = s.replace("window.__ult = w => ultimate(w);", "window.__ult = w => ultimate(w); window.__B = () => ({ blades, hour, curtain, wraiths });")
open(p, 'w').write(s); print('hooks applied')
