// The gear screens' thinking (game/src/gear/logic.js): who may wear what, before-and-after previews that change
// nothing, wearing, offering and weaving as the screens do them, and a model for every bangle and charm in the rules.
import * as R from '../../../game/src/rules/index.js';
import * as G from '../../../game/src/gear/logic.js';
import { GEAR_TRINKET, MODELS } from '../../../game/src/gear/trinkets.js';
import { bladeForGear } from '../../../game/src/blades/catalog.js';

export const tests = [], numbers = [];
const test = (name, fn) => tests.push([name, fn]);
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const snap = st => JSON.stringify(st);

test('gear screen: Io carries knives, Kore sickles and scythes; hats are Io\'s, veils Kore\'s; bangles and charms are both\'s', () => {
  ok(G.canWear(R, 'io', 'moonsilverKnife') && !G.canWear(R, 'kore', 'moonsilverKnife'), 'the Moonsilver Knife is Io\'s');
  ok(G.canWear(R, 'kore', 'briarSickle') && !G.canWear(R, 'io', 'briarSickle'), 'the Briar Sickle is Kore\'s');
  ok(!G.canWear(R, 'kore', 'wideBrim') && !G.canWear(R, 'io', 'mourningVeil'), 'hat and veil');
  ok(G.canWear(R, 'io', 'emberBangle') && G.canWear(R, 'kore', 'emberBangle') && G.canWear(R, 'kore', 'moonLocket'), 'bangles and charms');
  for (const [id, g] of Object.entries(R.D.gear)) if (g.slot === 'blade') ok(G.wearer(R, id), `${g.name} belongs to one witch`);
});

test('gear screen: a preview shows the numbers before and after, and changes nothing', () => {
  const st = R.newGame(); R.addGear(st, 'moonsilverKnife'); R.addGear(st, 'boneBangle');
  const before = snap(st), pv = G.previewWear(R, st, 'io', 'moonsilverKnife');
  eq(snap(st), before, 'the state is untouched');
  ok(pv.ok && pv.old === 'crescentKnife' && pv.blade === 'moonsilver', 'swaps the herb knife for the Moonsilver Knife, which shows as its blade model');
  const g = pv.rows.find(r => r.key === 'gnawBlade'); ok(g && g.after > g.before, 'a blade strike on a Blight Wraith goes up');
  eq(pv.gained.map(a => a.id).sort(), ['tidewhisper', 'wakenBlade'], 'what she can use at once');
  eq(pv.lost.map(a => a.id), ['emberleaf'], 'Emberleaf, not learned yet, would go');
  const pb = G.previewWear(R, st, 'kore', 'boneBangle'), res = pb.rows.find(r => r.key === 'resolve');
  ok(res && res.before === 5 && res.after === 7, 'the Bone Bangle: Resolve 5 -> 7');
  ok(!G.previewWear(R, st, 'kore', 'moonsilverKnife').ok, 'Kore cannot be shown wearing Io\'s knife');
  ok(!G.previewRemove(R, st, 'io', 'blade').ok, 'a witch always carries a blade');
  numbers.push(`Gear screen, Moonsilver Knife for Io: ${pv.rows.map(r => `${r.label} ${r.before} -> ${r.after}`).join('; ')}`);
});

test('gear screen: wearing does what the preview said', () => {
  const st = R.newGame(); R.addGear(st, 'moonsilverKnife');
  const pv = G.previewWear(R, st, 'io', 'moonsilverKnife'), r = G.wear(R, st, 'io', 'moonsilverKnife');
  ok(r.ok && r.blade === 'moonsilver' && r.slot === 'blade', 'worn, and the blade to show is named');
  for (const row of pv.rows) eq(row.fight ? G.fightNumbers(R, st, 'io')[row.key] : R.stats(st, 'io')[row.key], row.after, row.label);
  eq(st.bag, { crescentKnife: 1 }, 'the herb knife waits in the bag');
  ok(!G.wear(R, st, 'kore', 'crescentKnife').ok, 'and Kore cannot take it');
});

test('altar: only fully learned pieces can be laid down; the bonus goes to the witch chosen', () => {
  const st = R.newGame(); R.addGear(st, 'rabbitTooth'); R.addGear(st, 'emberBangle');
  let list = G.offerings(R, st);
  ok(!list.find(o => o.id === 'rabbitTooth').ready, 'the Rabbit\'s Tooth is not ready');
  eq(list.find(o => o.id === 'emberBangle').still, ['Hearthheart (both)'], 'what is still to learn, in short words');
  for (const k of ['io', 'kore']) st.witches[k].learned.push('longReach');
  list = G.offerings(R, st); ok(list[0].id === 'rabbitTooth' && list[0].ready, 'ready pieces come first');
  const before = snap(st), pv = G.previewOffer(R, st, 'kore', 'rabbitTooth'); eq(snap(st), before, 'the preview changes nothing');
  eq(pv.rows, [{ key: 'strength', label: 'Blade strength', before: 4, after: 5, unit: '' }], 'Kore: blade strength 4 -> 5');
  ok(G.offer(R, st, 'kore', 'rabbitTooth').ok && R.stats(st, 'kore').strength === 5 && !st.bag.rabbitTooth, 'laid down: Kore keeps +1 for good, the piece is used up');
});

test('altar: weaving shows what is missing or worn, asks before losing anything, then weaves', () => {
  const st = R.newGame(); R.addGear(st, 'emberBangle');
  let r = G.recipes(R, st).find(x => x.id === 'cinder');
  ok(!r.have && r.wornA === 'io', 'Io is wearing the herb knife, so it cannot be woven yet');
  R.addGear(st, 'moonsilverKnife'); G.wear(R, st, 'io', 'moonsilverKnife');
  r = G.recipes(R, st).find(x => x.id === 'cinder'); ok(r.have && r.wearer === 'io' && r.makesName === 'Cinder Crescent', 'now ready; it makes Io\'s Cinder Crescent');
  const w = G.weave(R, st, 'cinder'); ok(!w.ok && w.needsConfirm && w.still.length === 2, 'asks first: Emberleaf (Io), Hearthheart (both)');
  const y = G.weave(R, st, 'cinder', true); ok(y.ok && y.madeName === 'Cinder Crescent' && st.bag.cinderCrescent === 1, 'woven');
  ok(G.wear(R, st, 'io', 'cinderCrescent').blade === 'cinder', 'and worn, it shows as the Cinder Crescent');
});

test('every bangle and charm in the rules has a model to show, and every blade a blade', () => {
  for (const [id, g] of Object.entries(R.D.gear)) {
    if (g.slot === 'bangle' || g.slot === 'charm') ok(MODELS[GEAR_TRINKET[id]] && GEAR_TRINKET[id].startsWith(g.slot + ':'), `${g.name} has a ${g.slot} model`);
    if (g.slot === 'blade') ok(bladeForGear(id), `${g.name} has a blade model`);
  }
  eq(Object.keys(MODELS).filter(k => k.startsWith('bangle:')).length, 12, 'twelve bangle looks');
  eq(Object.keys(MODELS).filter(k => k.startsWith('charm:')).length, 12, 'twelve charms');
});
