// XP, levels, and levelling up by building an altar. One XP total per witch: it raises her level and, at the same
// time, teaches the abilities on the gear she is wearing.
import { D, WHO } from './data.js';
import { witch, wornAbilities, isLearned, abilityOf, passiveEffect, wornGear, piecesGive, stats } from './state.js';

export const xpFor = level => D.levels.xpStep * level * (level - 1);
export function altarAllows(level) {
  return { pieces: level + D.levels.piecesPlus, candles: 1 + Math.floor(level / 2), fine: level >= D.levels.fineFrom };
}
export function levelReady(st, who) {
  const w = witch(st, who); return w.level < D.levels.maxLevel && w.xp >= xpFor(w.level + 1);
}
export function nextLevel(st, who) {
  const w = witch(st, who), L = w.level + 1;
  return { level: L, xpNeeded: xpFor(L), xpToGo: Math.max(0, xpFor(L) - w.xp), ready: levelReady(st, who), altar: altarAllows(L) };
}

// Give XP. `deed` is a name from xp.json ('calmBeast', 'solveRite', ...) or a plain number.
// Returns what changed for each witch: abilities learned for good, and whether a level is ready.
export function award(st, deed, who = WHO) {
  const amount = typeof deed === 'number' ? deed : D.xp[deed];
  if (amount == null) throw new Error(`No deed called "${deed}"`);
  const out = {};
  for (const k of [].concat(who)) {
    const w = witch(st, k), mult = passiveEffect(st, k, 'masteryGain').reduce((m, v) => m * v, 1), learned = [];
    w.xp += amount;
    for (const a of wornAbilities(st, k)) {
      if (isLearned(st, k, a)) continue;
      const need = abilityOf(a).learn[k];
      w.progress[a] = Math.min(need, (w.progress[a] || 0) + amount * mult);
      if (w.progress[a] >= need) { w.learned.push(a); delete w.progress[a]; learned.push(a); }
    }
    out[k] = { xp: amount, learned, levelReady: levelReady(st, k) };
  }
  return out;
}

// How far along each ability on her worn gear is: [{ id, name, have, need, learned }]
export function learning(st, who) {
  const w = witch(st, who);
  return wornAbilities(st, who).map(id => {
    const need = abilityOf(id).learn[who], learned = isLearned(st, who, id);
    return { id, name: abilityOf(id).name, have: learned ? need : (w.progress[id] || 0), need, learned };
  });
}

// Check a planned altar without building it. Returns { ok, problems[], gives }.
export function checkAltar(st, who, pieces) {
  const w = witch(st, who), L = w.level + 1, allow = altarAllows(L), problems = [];
  if (!levelReady(st, who)) problems.push(`Not enough XP yet: ${w.xp} of ${xpFor(L)}.`);
  if (pieces.length > allow.pieces) problems.push(`This altar holds ${allow.pieces} pieces; ${pieces.length} were placed.`);
  let candles = 0;
  for (const p of pieces) {
    const k = D.pieces[p.kind];
    if (!k) { problems.push(`Unknown piece "${p.kind}".`); continue; }
    if (k.fine && !allow.fine) problems.push(`${k.name} is a finer piece; finer pieces come at level ${D.levels.fineFrom}.`);
    if (k.group === 'candles') candles++;
  }
  if (candles > allow.candles) problems.push(`This altar has ${allow.candles} candle holders; ${candles} candles were placed.`);
  return { ok: problems.length === 0, problems, gives: piecesGive(pieces) };
}

// Build the next level's altar. pieces: [{ kind, ...anything else, e.g. where it sits }].
// The pieces' kinds become the level's growth. Worn gear also leaves a small mark (gearGrowth).
export function buildAltar(st, who, pieces, extra = {}) {
  const c = checkAltar(st, who, pieces); if (!c.ok) return { ok: false, problems: c.problems };
  const w = witch(st, who);
  w.level += 1;
  w.altars.push({ ...extra, level: w.level, pieces: pieces.map(p => ({ ...p })) });
  for (const g of wornGear(st, who)) for (const k of ['strength', 'magic', 'resolve']) {
    const v = (g.stats || {})[k]; if (v) w.growth[k] = (w.growth[k] || 0) + v * D.levels.gearGrowth;
  }
  const s = stats(st, who); w.light = s.light; w.fainted = false;  // building an altar is a rest
  return { ok: true, level: w.level, gives: c.gives, stats: s };
}
