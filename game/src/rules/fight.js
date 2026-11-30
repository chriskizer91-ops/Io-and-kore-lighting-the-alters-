// Fighting and calming, in real time: the two-step damage math, elements, blades, heals, being hurt, Resolve,
// statuses, the Witching Hour and the two witches together. Anything the old spec said "per turn" is per second.
import { D, WHO } from './data.js';
import { witch, abilityOf, canUse, stats, elementsOf, hasPassiveEffect, passiveEffect, available, isDown } from './state.js';

// ---- dice: pass { rng } for a fixed roll (tests); defaults to Math.random
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const roll = (rng, max) => Math.floor((rng || Math.random)() * (max + 1));
const foeOf = f => { if (typeof f !== 'string') return f; const o = D.foes[f]; if (!o) throw new Error(`No foe called "${f}"`); return o; };
// How much harder she hits the Gnaw (entities): her 'vsGnaw' in witches.json, 'spells' (great rituals too) or 'blades'.
// Chris (Nov 29): both witches do far more damage to the entities, and Kore's power is seriously, extremely strong.
export function vsGnaw(who, foe, kind = 'spells') { const f = foeOf(foe); return f.kind === 'entity' ? (D.witches[who].vsGnaw?.[kind] ?? 1) : 1; }

// ---- elements: how much of a hit lands on someone with these affinities. boost = the attacker's gear boost.
export function elementMult(element, aff = {}, boosted = false) {
  if (!element) return 1;
  const M = D.tuning.elementMult, has = k => (aff[k] || []).includes(element);
  let m = 1;
  if (has('absorb')) m = M.absorb; else if (has('immune')) m = M.immune;
  else { if (has('weak')) m *= M.weak; if (has('resist')) m *= M.resist; }
  return boosted ? m * M.boost : m;
}

// ---- the two-step math. Base = power - defence (at least 1). Bonus = stat + a small roll that grows with level.
export function twoStep({ power, defence = 0, stat, level = 1, mult = 1, element, aff, boosted = false, rng }) {
  const base = Math.max(1, power - defence);
  const bonus = stat + roll(rng, Math.floor((level + stat) / 8));
  const em = elementMult(element, aff, boosted);
  return { damage: Math.floor(base * bonus * em * mult), base, bonus, elementMult: em };
}

// ---- Resolve: higher Resolve makes her own effects last longer, curses wear off sooner, the Witching Hour fill
// faster and drain slower. 'up' is 1.0 at the starting Resolve.
export function resolveScale(st, who) {
  const R = D.tuning.resolve, up = (R.pivot + stats(st, who).resolve) / (R.pivot + R.base);
  return { up, down: 1 / up };
}
// Seconds a status lasts. On her (onWho) bad statuses shrink with her Resolve; on a foe (byWho) it grows with hers.
export function statusSeconds(st, id, { onWho, byWho } = {}) {
  const s = D.tuning.statuses[id]; if (!s) throw new Error(`No status called "${id}"`);
  if (onWho) return s.bad ? s.seconds * resolveScale(st, onWho).down : s.seconds * resolveScale(st, onWho).up;
  if (byWho) return s.seconds * resolveScale(st, byWho).up;
  return s.seconds;
}
export function addStatus(st, who, id) {
  if (passiveEffect(st, who, 'immune').some(list => list.includes(id))) return { ok: false, immune: true };
  const secs = statusSeconds(st, id, { onWho: who }), w = witch(st, who);
  w.status[id] = Math.max(w.status[id] || 0, secs);
  return { ok: true, seconds: secs };
}
export const hasStatus = (st, who, id) => (witch(st, who).status[id] || 0) > 0;

// ---- the Witching Hour (gauge 0 to 100, started by the player)
function fill(st, who, amount) {
  const w = witch(st, who); if (w.witching.active || amount <= 0) return 0;
  const gain = amount * resolveScale(st, who).up * (1 + stats(st, who).witching / 100);
  const before = w.witching.gauge; w.witching.gauge = Math.min(100, before + gain); return w.witching.gauge - before;
}
// A beast calmed or a thread cut fills both witches' gauges (they fight together). Hits fill only the one hit.
export function witchingFrom(st, deed, who = WHO) {
  const W = D.tuning.witching, amt = deed === 'calm' ? W.calm : deed === 'thread' ? W.thread : 0;
  if (!amt) throw new Error(`The Witching Hour fills from 'calm' or 'thread' (hits fill it by themselves), not "${deed}"`);
  const out = {}; for (const k of [].concat(who)) out[k] = fill(st, k, amt); return out;
}
export function startWitching(st, who) {
  const w = witch(st, who);
  if (w.witching.active) return { ok: false, problems: ['The Witching Hour is already running.'] };
  if (w.witching.gauge < 100) return { ok: false, problems: [`The Witching Hour is ${Math.floor(w.witching.gauge)}% full.`] };
  w.witching.active = true; return { ok: true };
}
export function witchingNow(st, who) {
  const w = witch(st, who), def = D.witches[who].witching, on = w.witching.active;
  return { active: on, gauge: w.witching.gauge, spellPower: on ? D.tuning.witching.spellPower : 1, healsCalm: on && !!def.healsCalm, change: on ? def.change : {}, text: def.text };
}

// ---- spells
// Which ability actually goes off (in the Witching Hour, Lunara becomes the full prayer, Sealed Fate Curtain Call).
export const castAs = (st, who, id) => witchingNow(st, who).change[id] || id;

export function spellHit(st, who, id, foe, { rng } = {}) {
  if (!canUse(st, who, id)) return { ok: false, problems: [`${D.witches[who].name} cannot cast ${abilityOf(id).name}.`] };
  if (isDown(st, who)) return { ok: false, problems: [`${D.witches[who].name} has fainted.`] };
  if (hasStatus(st, who, 'silenced')) return { ok: false, problems: [`${D.witches[who].name} is silenced.`] };
  const used = castAs(st, who, id), a = abilityOf(used), f = foeOf(foe), s = stats(st, who), w = witch(st, who);
  if (a.kind !== 'spell' && a.kind !== 'great') return { ok: false, problems: [`${a.name} is not a spell that hits.`] };
  let mult = witchingNow(st, who).spellPower * vsGnaw(who, f, 'spells');
  if (a.kind === 'spell' && f.smallSpells != null) mult *= f.smallSpells;
  const boosted = elementsOf(st, who).boost.includes(a.element), hits = [];
  for (let i = 0; i < (a.count || 1); i++)
    hits.push(twoStep({ power: a.power, defence: f.ward || 0, stat: s.magic, level: st.level, mult, element: a.element, aff: f.elements, boosted, rng }).damage);
  const out = { ok: true, ability: used, element: a.element || null, hits, damage: hits.reduce((x, y) => x + y, 0) };
  if (a.status) out.status = { id: a.status, seconds: statusSeconds(st, a.status, { byWho: who }) };
  return out;
}

export function heal(st, who, id, { rng } = {}) {
  if (!canUse(st, who, id)) return { ok: false, problems: [`${D.witches[who].name} cannot cast ${abilityOf(id).name}.`] };
  if (isDown(st, who) || hasStatus(st, who, 'silenced')) return { ok: false, problems: [`${D.witches[who].name} cannot cast now.`] };
  const a = abilityOf(id), s = stats(st, who), now = witchingNow(st, who);
  if (a.kind !== 'heal') return { ok: false, problems: [`${a.name} is not a heal.`] };
  const amount = Math.floor(a.power * (s.magic + roll(rng, Math.floor((st.level + s.magic) / 8))) * (1 + s.healing / 100) * now.spellPower);
  return { ok: true, amount, calms: now.healsCalm ? amount : 0 };
}
export function mend(st, who, amount) {
  const w = witch(st, who); if (w.fainted) return 0;
  const before = w.light; w.light = Math.min(stats(st, who).light, w.light + amount); return w.light - before;
}

// ---- blades: tap for a quick strike, hold for a heavy swing, or a learned blade art (Thorn Waltz)
export function bladeHit(st, who, foe, { move = 'quick', rng, element } = {}) {
  if (isDown(st, who)) return { ok: false, problems: [`${D.witches[who].name} has fainted.`] };
  const art = D.abilities[move]?.kind === 'blade' ? D.abilities[move] : null;
  if (art && !canUse(st, who, move)) return { ok: false, problems: [`${D.witches[who].name} cannot use ${art.name}.`] };
  const m = art || D.tuning.blade[move]; if (!m) return { ok: false, problems: [`No blade move called "${move}".`] };
  const w = witch(st, who), s = stats(st, who), f = foeOf(foe), bladeId = w.worn.blade, g = bladeId ? D.gear[bladeId] : null;
  const R = rng || Math.random;
  if (!D.witches[who].fate.neverMisses && R() < D.tuning.blade.missChance) return { ok: true, hit: false, damage: 0 };
  let strength = s.strength;
  if (w.light < s.light * 0.25) for (const v of passiveEffect(st, who, 'lowLightStrength')) strength = Math.floor(strength * (1 + v / 100));
  const el = element || g?.element || null;
  const r = twoStep({ power: g ? g.attack : D.tuning.blade.bareHands, defence: f.guard || 0, stat: strength, level: st.level, mult: m.mult * vsGnaw(who, f, 'blades'), element: el, aff: f.elements, boosted: elementsOf(st, who).boost.includes(el), rng });
  const out = { ok: true, hit: true, damage: r.damage, element: el };
  if (g?.sleeping && (m.wakes || hasPassiveEffect(st, who, 'wakeBlade')) && R() < g.sleeping.chance)
    out.status = { id: g.sleeping.status, seconds: statusSeconds(st, g.sleeping.status, { byWho: who }) };
  return out;
}

// ---- the two witches together: while Io stands and is not silenced, Kore's blade can carry an element Io knows
export function comboOptions(st) {
  if (isDown(st, 'io') || isDown(st, 'kore') || hasStatus(st, 'io', 'silenced')) return [];
  return available(st, 'io').map(id => ({ id, ...abilityOf(id) })).filter(a => a.kind === 'spell' && a.element)
    .map(a => ({ ability: a.id, name: `${a.name} edge`, element: a.element, power: a.power }));
}
export function comboStrike(st, ioSpell, foe, { move = 'quick', rng } = {}) {
  const opt = comboOptions(st).find(o => o.ability === ioSpell);
  if (!opt) return { ok: false, problems: ['Io cannot lend that element right now.'] };
  const w = witch(st, 'kore'), s = stats(st, 'kore'), f = foeOf(foe), g = w.worn.blade ? D.gear[w.worn.blade] : null, m = D.tuning.blade[move];
  const r = twoStep({ power: (g ? g.attack : D.tuning.blade.bareHands) + opt.power, defence: f.guard || 0, stat: s.strength, level: st.level, mult: m.mult * vsGnaw('kore', f, 'blades'), element: opt.element, aff: f.elements, boosted: elementsOf(st, 'kore').boost.includes(opt.element), rng });
  return { ok: true, hit: true, damage: r.damage, element: opt.element };
}

// ---- being hurt, fainting, and who the foes go for
export function hurt(st, who, dmg, { element } = {}) {
  const w = witch(st, who); if (isDown(st, who)) return { taken: 0, healed: 0, fainted: true };
  const s = stats(st, who), em = elementMult(element, elementsOf(st, who));
  if (em < 0) return { taken: 0, healed: mend(st, who, Math.round(dmg * -em)), fainted: false };
  const soft = D.tuning.hurt.guardSoftness, taken = Math.min(w.light, Math.round(dmg * em * soft / (soft + s.guard)));
  w.light -= taken; fill(st, who, taken / s.light * D.tuning.witching.hitScale);
  const out = { taken, healed: 0, fainted: false };
  if (w.light <= 0) { w.light = 0; w.fainted = out.fainted = true; w.status = {}; out.kindred = kindred(st, who); }
  return out;
}
// Kindred (passive): when one witch faints, the other's Witching Hour fills by 'kindredHour' points (50 = by half).
// Returns { other: points added } for each witch it woke, or undefined.
function kindred(st, fallen) {
  let out;
  for (const k of WHO) {
    if (k === fallen || isDown(st, k)) continue;
    const w = witch(st, k); if (w.witching.active) continue;
    const pts = passiveEffect(st, k, 'kindredHour').reduce((a, b) => Math.max(a, b), 0); if (!pts) continue;
    const before = w.witching.gauge; w.witching.gauge = Math.min(100, before + pts);
    (out = out || {})[k] = w.witching.gauge - before;
  }
  return out;
}
export function revive(st, who, share = 0.6) {
  const w = witch(st, who); w.fainted = false; w.light = Math.max(1, Math.round(stats(st, who).light * share)); return w.light;
}
export function foesPrefer(st) {
  const up = WHO.filter(k => !isDown(st, k)); if (!up.length) return null;
  return up.find(k => D.witches[k].fate.drawsFoes) || up[0];
}

// ---- time passes: statuses wear off, the Witching Hour drains, Evergreen mends. dt in seconds.
export function tick(st, dt) {
  for (const k of WHO) {
    const w = witch(st, k);
    for (const id in w.status) { w.status[id] -= dt; if (w.status[id] <= 0) delete w.status[id]; }
    if (w.witching.active) {
      w.witching.gauge -= dt * 100 / D.tuning.witching.seconds * resolveScale(st, k).down;
      if (w.witching.gauge <= 0) { w.witching.gauge = 0; w.witching.active = false; }
    }
    if (!isDown(st, k)) for (const v of passiveEffect(st, k, 'regen')) mend(st, k, v * dt);
  }
}

// ---- for the game (main.js): the rules' numbers, never below the game's own
// One bolt of a small spell (Starbolt, one of Jest Sparks' three) on a foe, never below the game's own number.
export function boltPower(st, who, id, foe, gameNumber) {
  try { const r = spellHit(st, who, id, foe); if (!r.ok || !r.hits.length) return gameNumber; return Math.max(gameNumber, r.damage / r.hits.length); }
  catch (_) { return gameNumber; }
}
// The game's great rituals deal their damage over time (Sealed Fate 58 a second, Lunara 30 a beam). This is how much
// to scale those numbers so the whole ritual deals the rules' number (castAs: Curtain Call in the Witching Hour).
// gameTotal: about what one ritual dealt before (Lunara 450, Sealed Fate 270). Never below 1.
export function greatScale(st, who, foe, gameTotal) {
  try { const id = who === 'io' ? 'lunara' : 'sealedFate', r = spellHit(st, who, id, foe, { rng: () => 0.5 }); return r.ok ? Math.max(1, r.damage / gameTotal) : 1; }
  catch (_) { return 1; }
}
// A blade hit's scale on a foe (rules' quick strike over the game's stand-in quick strike), never below 1.
export function bladeScale(st, who, foe, gameQuick) {
  try { const r = bladeHit(st, who, foe, { rng: () => 0.5 }); return r.ok && r.hit ? Math.max(1, r.damage / gameQuick) : 1; }
  catch (_) { return 1; }
}
