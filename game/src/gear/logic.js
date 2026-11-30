// The gear screens' thinking, with no page code: what each witch may wear, and what a change would do, in plain
// words and numbers, worked out on a copy of the rules' state before anything is changed. screens.js shows it;
// tools/tests/rules/gear.test.mjs checks it.
import { BLADES, bladeForGear } from '../blades/catalog.js';

export const SLOTS = ['blade', 'hat', 'robe', 'bangle', 'charm'];
export const SLOT_NAME = { blade: 'Blade', hat: 'Hat', robe: 'Robe', bangle: 'Bangle', charm: 'Charm' };
export const SLOT_HAT = { io: 'Hat', kore: 'Veil' };
export const NAME = { io: 'Io', kore: 'Kore' };

// The numbers a player cares about, in the order shown, with plain names.
export const STAT_WORDS = [
  ['light', 'Light'], ['magic', 'Magic'], ['strength', 'Blade strength'], ['guard', 'Guard (blows)'], ['ward', 'Ward (spells)'],
  ['resolve', 'Resolve'], ['flames', 'Flames for passives'], ['witching', 'Witching Hour fills faster', '%'], ['healing', 'Heals stronger', '%'],
];
const ELEMENT_WORDS = { weak: 'weak to', resist: 'resists', immune: 'immune to', absorb: 'drinks in', boost: 'strengthens her' };

// Who may wear a piece. The rules let anyone wear anything; the lore says Io carries knives and Kore sickles and
// scythes, and the hat slot is Io's hats and Kore's veils ('For' in docs/lore/4-things-to-find.md).
const ONLY = { wideBrim: 'io', owlHat: null, stargazerHat: null, mourningVeil: 'kore' };
export function wearer(R, id) {
  const g = R.D.gear[id]; if (!g) return null;
  if (g.slot === 'blade') { const b = BLADES[bladeForGear(id)]; return b ? b.who : null; }
  if (g.for) return g.for;
  return ONLY[id] ?? null; // null: both
}
export const canWear = (R, who, id) => { const w = wearer(R, id); return !w || w === who; };

// a copy of the rules' state to try things on (it is plain data)
const copy = st => JSON.parse(JSON.stringify(st));
const abilityName = (R, a) => (R.D.abilities[a] || {}).name || a;
// the rules' warning list ([{ witch, ability, name: 'Io: Emberleaf' }]) in short words: "Emberleaf (Io), Hearthheart (both)"
export function stillWords(R, warnings) {
  const by = new Map(); for (const w of warnings || []) { const k = w.ability; if (!by.has(k)) by.set(k, []); by.get(k).push(w.witch); }
  return [...by].map(([a, ws]) => `${abilityName(R, a)} (${ws.length > 1 ? 'both' : NAME[ws[0]]})`);
}

// Plain numbers that show what a piece changes in a fight: a small spell on a home beast and on a Blight Wraith, and
// a quick blade strike on each. Fixed dice (the middle roll), so before and after compare fairly.
const mid = () => 0.5;
export function fightNumbers(R, st, who) {
  const spell = who === 'io' ? 'starbolt' : 'jestSparks', out = {};
  for (const [k, foe] of [['beast', 'stag'], ['gnaw', 'wraith']]) {
    try { const s = R.spellHit(st, who, spell, foe, { rng: mid }); out[k + 'Spell'] = s.ok ? s.damage : 0; } catch (_) { out[k + 'Spell'] = 0; }
    try { const b = R.bladeHit(st, who, foe, { rng: mid }); out[k + 'Blade'] = b.ok ? b.damage : 0; } catch (_) { out[k + 'Blade'] = 0; }
  }
  return out;
}
export const FIGHT_WORDS = who => [
  ['beastSpell', `${who === 'io' ? 'Starbolt' : 'Jest Sparks'} on a Rot-Stag`], ['gnawSpell', `${who === 'io' ? 'Starbolt' : 'Jest Sparks'} on a Blight Wraith`],
  ['beastBlade', 'A blade strike on a Rot-Stag'], ['gnawBlade', 'A blade strike on a Blight Wraith'],
];

function elementLines(R, st, who) {
  const e = R.elementsOf(st, who), out = [];
  for (const k of Object.keys(ELEMENT_WORDS)) for (const el of [...new Set(e[k])]) out.push(`${ELEMENT_WORDS[k]} ${el}`);
  return out;
}

// Everything the Gear screen shows about one witch right now.
export function sheet(R, st, who) {
  const w = st.witches[who], s = R.stats(st, who), worn = {}, learning = [];
  for (const slot of SLOTS) { const id = w.worn[slot]; worn[slot] = id ? { id, ...describe(R, id, who) } : null; }
  for (const a of R.wornAbilities(st, who)) {
    const need = R.D.abilities[a].learn?.[who] || 0, have = Math.min(need, w.progress[a] || 0), done = R.isLearned(st, who, a);
    learning.push({ id: a, name: abilityName(R, a), have: done ? need : Math.floor(have), need, done });
  }
  const c = R.candles(st, who), passives = [];
  for (const a of R.available(st, who)) {
    const ab = R.D.abilities[a]; if (ab.kind !== 'passive') continue;
    passives.push({ id: a, name: ab.name, cost: ab.cost, on: w.passives.includes(a), text: ab.text, learned: R.isLearned(st, who, a) });
  }
  passives.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const carried = Object.entries(st.bag).filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, ...describe(R, id, who), forHer: canWear(R, who, id) }));
  return { who, name: NAME[who], stats: s, light: Math.round(w.light), worn, learning, candles: c, passives, carried, elements: elementLines(R, st, who), fight: fightNumbers(R, st, who) };
}

// One piece in plain words: its name, slot, what it adds while worn, what it teaches (and to whom).
export function describe(R, id, who = null) {
  const g = R.D.gear[id]; if (!g) return { name: id, slot: '?', gives: '', teaches: [] };
  const bits = [];
  if (g.attack) bits.push(`Bite ${g.attack}`);
  if (g.element && g.slot === 'blade') bits.push(`${g.element} edge`);
  for (const [k, label, pct] of STAT_WORDS) if (g.stats?.[k]) bits.push(`${g.stats[k] > 0 ? '+' : ''}${g.stats[k]}${pct || ''} ${label.toLowerCase()}`);
  for (const [k, list] of Object.entries(g.elements || {})) for (const el of list) bits.push(`${ELEMENT_WORDS[k]} ${el}`);
  const teaches = (g.abilities || []).map(a => { const ab = R.D.abilities[a] || {}, l = ab.learn || {};
    return { id: a, name: ab.name || a, who: Object.keys(l), forHer: who ? l[who] != null : true, xp: who ? l[who] : null, text: ab.text || '' }; });
  const off = Object.entries(g.offering || {}).map(([k, v]) => { const w = STAT_WORDS.find(x => x[0] === k); return `+${v}${w?.[2] || ''} ${(w ? w[1] : k).toLowerCase()}`; }).join(', ');
  return { name: g.name, slot: g.slot, gives: bits.join(' · '), teaches, offering: off, wearer: wearer(R, id) };
}

// What putting a piece on would do: numbers before and after, abilities gained and lost. Changes nothing.
export function previewWear(R, st, who, id) {
  if (!canWear(R, who, id)) { const w = wearer(R, id); return { ok: false, problems: [`The ${R.D.gear[id].name} is ${NAME[w]}'s.`] }; }
  const t = copy(st), before = { stats: R.stats(t, who), fight: fightNumbers(R, t, who), avail: new Set(R.available(t, who)) };
  const slot = R.D.gear[id].slot, old = t.witches[who].worn[slot];
  const r = R.equip(t, who, id); if (!r.ok) return r;
  return compare(R, t, who, before, { id, old, slot });
}
// What taking a piece off would do (not the blade: a witch always carries one).
export function previewRemove(R, st, who, slot) {
  if (slot === 'blade') return { ok: false, problems: ['She always carries a blade: choose another to swap it.'] };
  const t = copy(st), old = t.witches[who].worn[slot]; if (!old) return { ok: false, problems: ['Nothing is worn there.'] };
  const before = { stats: R.stats(t, who), fight: fightNumbers(R, t, who), avail: new Set(R.available(t, who)) };
  const r = R.unequip(t, who, slot); if (!r.ok) return r;
  return compare(R, t, who, before, { id: null, old, slot });
}
function compare(R, t, who, before, what) {
  const after = { stats: R.stats(t, who), fight: fightNumbers(R, t, who), avail: new Set(R.available(t, who)) };
  const rows = [];
  for (const [k, label, pct] of STAT_WORDS) { const a = before.stats[k] || 0, b = after.stats[k] || 0; if (a !== b) rows.push({ key: k, label, before: a, after: b, unit: pct || '' }); }
  for (const [k, label] of FIGHT_WORDS(who)) { const a = before.fight[k], b = after.fight[k]; if (a !== b) rows.push({ key: k, label, before: a, after: b, unit: '', fight: true }); }
  const gained = [...after.avail].filter(a => !before.avail.has(a)).map(a => ({ id: a, name: abilityName(R, a), need: R.D.abilities[a].learn?.[who] || 0 }));
  const lost = [...before.avail].filter(a => !after.avail.has(a)).map(a => ({ id: a, name: abilityName(R, a) }));
  return { ok: true, ...what, rows, gained, lost, blade: what.slot === 'blade' ? bladeForGear(what.id) : null };
}

// Put it on (or take it off) for real. Returns { ok, problems, blade } where blade is the model to show (blades slip).
export function wear(R, st, who, id) {
  if (!canWear(R, who, id)) return { ok: false, problems: [`The ${R.D.gear[id].name} is ${NAME[wearer(R, id)]}'s.`] };
  const r = R.equip(st, who, id); if (!r.ok) return r;
  return { ...r, slot: R.D.gear[id].slot, blade: R.D.gear[id].slot === 'blade' ? bladeForGear(id) : null };
}
export function remove(R, st, who, slot) {
  if (slot === 'blade') return { ok: false, problems: ['She always carries a blade.'] };
  return { ...R.unequip(st, who, slot), slot };
}

// ---- at an altar: offering and weaving
// Every piece in the bag, and whether it can be laid down now (fully learned), with the bonus in words.
export function offerings(R, st) {
  return Object.entries(st.bag).filter(([, n]) => n > 0).map(([id, n]) => {
    const d = describe(R, id), warn = R.unlearnedOn(st, id);
    return { id, n, name: d.name, slot: d.slot, bonus: d.offering || 'nothing', ready: warn.length === 0, still: stillWords(R, warn), alsoWorn: wornBy(st, id) };
  }).sort((a, b) => (b.ready - a.ready) || a.name.localeCompare(b.name));
}
// What laying a piece on the altar for one witch would do (numbers before and after). Changes nothing.
export function previewOffer(R, st, who, id) {
  const t = copy(st), before = R.stats(t, who), r = R.offer(t, who, id);
  if (!r.ok) return { ...r, still: stillWords(R, r.warnings) };
  const after = R.stats(t, who), rows = [];
  for (const [k, label, pct] of STAT_WORDS) if ((before[k] || 0) !== (after[k] || 0)) rows.push({ key: k, label, before: before[k] || 0, after: after[k] || 0, unit: pct || '' });
  return { ok: true, rows, id };
}
export const offer = (R, st, who, id) => R.offer(st, who, id);

// which witch is wearing a piece (null if neither): a worn piece must come off before it can be laid down or woven
export const wornBy = (st, id) => Object.keys(st.witches).find(k => Object.values(st.witches[k].worn).includes(id)) || null;
// Every recipe the player has heard of: what goes in, what comes out (in words), and whether both are carried.
export function recipes(R, st) {
  return R.recipesFor(st).map(r => {
    const c = R.checkWeave(st, r.id), m = describe(R, r.makes);
    return { id: r.id, a: R.D.gear[r.a].name, b: R.D.gear[r.b].name, aId: r.a, bId: r.b, makes: r.makes, makesName: m.name, makesGives: m.gives, makesTeaches: m.teaches.map(t => t.name),
      have: r.have, haveA: (st.bag[r.a] || 0) > 0, haveB: (st.bag[r.b] || 0) > (r.a === r.b ? 1 : 0), still: stillWords(R, c.warnings), wearer: wearer(R, r.makes),
      wornA: wornBy(st, r.a), wornB: wornBy(st, r.b) };
  }).sort((x, y) => (y.have - x.have) || x.makesName.localeCompare(y.makesName));
}
// Weave for real. Without confirm and with abilities unlearned: { ok: false, needsConfirm, still }.
export function weave(R, st, id, confirm = false) {
  const r = R.weave(st, id, { confirm });
  return { ...r, still: stillWords(R, r.warnings), madeName: r.made ? R.D.gear[r.made].name : null };
}
// Is there anything to do at an altar? (the screen offers itself only then)
export const altarHasWork = (R, st) => Object.values(st.bag).some(n => n > 0);
