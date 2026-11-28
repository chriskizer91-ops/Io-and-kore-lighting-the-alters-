// The one plain object that holds everything the witches have grown, and what is worked out from it.
// It is plain data (no classes), so saving is JSON and loading is filling in defaults.
import { D, WHO } from './data.js';

const STARTER = { io: { blade: 'crescentKnife', hat: 'wideBrim' }, kore: { blade: 'sickle', hat: 'mourningVeil' } };
const STAT_KEYS = ['light', 'magic', 'strength', 'guard', 'ward', 'resolve', 'flames', 'witching', 'healing'];

function newWitch(who) {
  const worn = {}; for (const s of D.tuning.slots) worn[s] = (STARTER[who] || {})[s] || null;
  return {
    worn, progress: {}, learned: [], passives: [], growth: {}, offerings: [],
    light: 0, fainted: false, status: {}, witching: { gauge: 0, active: false },
  };
}

export function newGame() {
  // xp, level and altars belong to both witches: the player builds one altar per level, and it grows them both.
  const st = { v: 2, xp: 0, level: 1, altars: [], bag: {}, witches: {} };
  for (const w of WHO) st.witches[w] = newWitch(w);
  for (const w of WHO) st.witches[w].light = stats(st, w).light;
  return st;
}

export const witch = (st, who) => { const w = st.witches[who]; if (!w) throw new Error(`No witch called "${who}"`); return w; };
export const gearOf = id => { const g = D.gear[id]; if (!g) throw new Error(`No gear called "${id}"`); return g; };
export const abilityOf = id => { const a = D.abilities[id]; if (!a) throw new Error(`No ability called "${id}"`); return a; };
export const wornGear = (st, who) => Object.values(witch(st, who).worn).filter(Boolean).map(gearOf);

// ---- abilities: what she can use right now
export const canLearn = (who, id) => abilityOf(id).learn?.[who] != null;
export const isLearned = (st, who, id) => !!abilityOf(id).innate && D.witches[who].knows.includes(id) || witch(st, who).learned.includes(id);
export function wornAbilities(st, who) {
  const out = new Set(); for (const g of wornGear(st, who)) for (const a of g.abilities || []) if (canLearn(who, a)) out.add(a);
  return [...out];
}
export function available(st, who) {
  const w = witch(st, who), out = new Set(D.witches[who].knows.filter(a => !abilityOf(a).witchingOnly));
  for (const a of w.learned) out.add(a); for (const a of wornAbilities(st, who)) out.add(a);
  return [...out];
}
export const canUse = (st, who, id) => available(st, who).includes(id);
export const activePassives = (st, who) => witch(st, who).passives.filter(p => canUse(st, who, p));
export function passiveEffect(st, who, key) {
  const out = []; for (const p of activePassives(st, who)) { const e = abilityOf(p).effect || {}; if (e[key] != null) out.push(e[key]); }
  return out;
}
export const hasPassiveEffect = (st, who, key) => passiveEffect(st, who, key).length > 0;

// ---- elements she is weak to / resists / absorbs / boosts, from worn gear and passives
export function elementsOf(st, who) {
  const out = { weak: [], resist: [], immune: [], absorb: [], boost: [] };
  for (const g of wornGear(st, who)) for (const k in g.elements || {}) out[k].push(...g.elements[k]);
  for (const b of passiveEffect(st, who, 'boost')) out.boost.push(...b);
  return out;
}

// ---- growth from altar pieces: what a list of pieces gives (where they sit does not matter)
export function piecesGive(pieces) {
  const out = {}; for (const p of pieces) { const k = D.pieces[p.kind]; if (!k) continue; for (const s in k.gives) out[s] = (out[s] || 0) + k.gives[s]; }
  return out;
}

// ---- her full numbers right now
export function stats(st, who) {
  const w = witch(st, who), base = D.witches[who];
  const s = {}; for (const k of STAT_KEYS) s[k] = 0;
  const addAll = o => { for (const k in o || {}) s[k] = (s[k] || 0) + o[k]; };
  addAll(base.stats); s.flames += base.flames;
  for (const a of st.altars) addAll(piecesGive(a.pieces));
  for (const g of wornGear(st, who)) addAll(g.stats);
  for (const o of w.offerings) addAll(o.bonus);
  for (const k in w.growth) s[k] += Math.floor(w.growth[k] + 1e-9);
  for (const v of passiveEffect(st, who, 'healing')) s.healing += v;
  for (const v of passiveEffect(st, who, 'witchingRate')) s.witching += v;
  return s;
}
export const flamesUsed = (st, who) => witch(st, who).passives.reduce((n, p) => n + abilityOf(p).cost, 0);
export const isDown = (st, who) => { const w = witch(st, who); return w.fainted || w.light <= 0; };
