// Gear: wearing it, the abilities it teaches, passives and their candles, and laying gear on an altar (offering and
// weaving). The gear pool (the bag) is shared by both witches.
import { D, WHO } from './data.js';
import { witch, gearOf, abilityOf, canLearn, isLearned, available, canUse, stats, flamesUsed } from './state.js';

export function addGear(st, id, n = 1) { gearOf(id); st.bag[id] = (st.bag[id] || 0) + n; }
const takeGear = (st, id) => { if (!(st.bag[id] > 0)) return false; if (--st.bag[id] === 0) delete st.bag[id]; return true; };

// Switch off passives she can no longer use (gear taken off before they were learned).
function tidyPassives(st, who) { const w = witch(st, who); w.passives = w.passives.filter(p => canUse(st, who, p)); }

export function equip(st, who, id) {
  const g = gearOf(id), w = witch(st, who), before = new Set(available(st, who));
  if (!takeGear(st, id)) return { ok: false, problems: [`${g.name} is not in the bag.`] };
  if (w.worn[g.slot]) addGear(st, w.worn[g.slot]);
  w.worn[g.slot] = id; tidyPassives(st, who);
  return { ok: true, gained: available(st, who).filter(a => !before.has(a)) };
}
export function unequip(st, who, slot) {
  const w = witch(st, who), id = w.worn[slot]; if (!id) return { ok: false, problems: [`Nothing worn as ${slot}.`] };
  const before = available(st, who);
  w.worn[slot] = null; addGear(st, id); tidyPassives(st, who);
  const now = new Set(available(st, who));
  return { ok: true, lost: before.filter(a => !now.has(a)) };
}

// ---- passives: switched on by hand, paid for in flames (the candles on her altars)
export function candles(st, who) { const have = stats(st, who).flames, used = flamesUsed(st, who); return { have, used, free: have - used }; }
export function setPassive(st, who, id, on = true) {
  const a = abilityOf(id), w = witch(st, who);
  if (a.kind !== 'passive') return { ok: false, problems: [`${a.name} is not a passive.`] };
  if (!on) { w.passives = w.passives.filter(p => p !== id); return { ok: true, candles: candles(st, who) }; }
  if (w.passives.includes(id)) return { ok: true, candles: candles(st, who) };
  if (!canUse(st, who, id)) return { ok: false, problems: [`${D.witches[who].name} does not have ${a.name}.`] };
  const c = candles(st, who);
  if (a.cost > c.free) return { ok: false, problems: [`${a.name} needs ${a.cost} flames; only ${c.free} are free.`] };
  w.passives.push(id); return { ok: true, candles: candles(st, who) };
}

// ---- laying gear on an altar
// Abilities on a piece that some witch could still learn from it: [{ gear, witch, ability, name }]
export function unlearnedOn(st, id) {
  const out = [];
  for (const a of gearOf(id).abilities || []) for (const k of WHO)
    if (canLearn(k, a) && !isLearned(st, k, a)) out.push({ gear: id, witch: k, ability: a, name: `${D.witches[k].name}: ${abilityOf(a).name}` });
  return out;
}
export const fullyLearned = (st, id) => unlearnedOn(st, id).length === 0;

// Lay one fully learned piece on her altar for its small lasting bonus. The piece is used up.
export function offer(st, who, id) {
  const g = gearOf(id), warn = unlearnedOn(st, id);
  if (!(st.bag[id] > 0)) return { ok: false, problems: [`${g.name} is not in the bag (take it off first).`] };
  if (warn.length) return { ok: false, problems: [`${g.name} still has abilities to learn.`], warnings: warn };
  takeGear(st, id); witch(st, who).offerings.push({ gear: id, bonus: { ...(g.offering || {}) } });
  return { ok: true, bonus: g.offering || {} };
}

// Two pieces laid together weave into a new one. Without confirm, any unlearned abilities come back as warnings
// and nothing is used up; with { confirm: true } it weaves anyway.
export function recipesFor(st) {
  return Object.entries(D.recipes).map(([id, r]) => ({ id, ...r, have: (st.bag[r.a] || 0) > 0 && (st.bag[r.b] || 0) > (r.a === r.b ? 1 : 0) }));
}
export function checkWeave(st, recipeId) {
  const r = D.recipes[recipeId]; if (!r) return { ok: false, problems: [`No recipe called "${recipeId}".`], warnings: [] };
  const problems = [];
  if (!recipesFor(st).find(x => x.id === recipeId).have) problems.push(`Both ${gearOf(r.a).name} and ${gearOf(r.b).name} must be in the bag.`);
  return { ok: problems.length === 0, problems, warnings: [...unlearnedOn(st, r.a), ...unlearnedOn(st, r.b)], makes: r.makes };
}
export function weave(st, recipeId, { confirm = false } = {}) {
  const c = checkWeave(st, recipeId); if (!c.ok) return c;
  if (c.warnings.length && !confirm) return { ok: false, needsConfirm: true, problems: ['Some abilities are not learned yet.'], warnings: c.warnings };
  const r = D.recipes[recipeId]; takeGear(st, r.a); takeGear(st, r.b); addGear(st, r.makes);
  return { ok: true, made: r.makes, warnings: c.warnings };
}
