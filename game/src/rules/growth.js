// XP, levels, and levelling up by building an altar. Chris (Nov 28): the two witches build each altar together,
// because it is the one player controlling both. So there is one XP total, one level and one altar per level, and
// the altar's pieces grow both witches. The same XP also teaches the abilities on the gear each witch is wearing.
import { D, WHO } from './data.js';
import { witch, wornAbilities, isLearned, abilityOf, passiveEffect, wornGear, piecesGive, stats } from './state.js';

export const xpFor = level => D.levels.xpStep * level * (level - 1);
export function altarAllows(level) {
  return { pieces: level + D.levels.piecesPlus, candles: 1 + Math.floor(level / 2), fine: level >= D.levels.fineFrom };
}
export const levelReady = st => st.level < D.levels.maxLevel && st.xp >= xpFor(st.level + 1);
export function nextLevel(st) {
  const L = st.level + 1;
  return { level: L, xpNeeded: xpFor(L), xpToGo: Math.max(0, xpFor(L) - st.xp), ready: levelReady(st), altar: altarAllows(L) };
}

// Give XP. `deed` is a name from xp.json ('calmBeast', 'solveRite', ...) or a plain number. The XP goes once into
// the shared total; `who` says whose worn gear it teaches (both, unless one has fainted, say).
// Returns { xp, levelReady, learned: { io: [...], kore: [...] } } — abilities learned for good just now.
export function award(st, deed, who = WHO) {
  const amount = typeof deed === 'number' ? deed : D.xp[deed];
  if (amount == null) throw new Error(`No deed called "${deed}"`);
  st.xp += amount;
  const learned = {};
  for (const k of [].concat(who)) {
    const w = witch(st, k), mult = passiveEffect(st, k, 'masteryGain').reduce((m, v) => m * v, 1);
    learned[k] = [];
    for (const a of wornAbilities(st, k)) {
      if (isLearned(st, k, a)) continue;
      const need = abilityOf(a).learn[k];
      w.progress[a] = Math.min(need, (w.progress[a] || 0) + amount * mult);
      if (w.progress[a] >= need) { w.learned.push(a); delete w.progress[a]; learned[k].push(a); }
    }
  }
  return { xp: amount, levelReady: levelReady(st), learned };
}

// How far along each ability on her worn gear is: [{ id, name, have, need, learned }]
export function learning(st, who) {
  const w = witch(st, who);
  return wornAbilities(st, who).map(id => {
    const need = abilityOf(id).learn[who], learned = isLearned(st, who, id);
    return { id, name: abilityOf(id).name, have: learned ? need : (w.progress[id] || 0), need, learned };
  });
}

// Check a planned altar without building it. Returns { ok, problems[], gives } (gives: what each witch gains).
export function checkAltar(st, pieces) {
  const L = st.level + 1, allow = altarAllows(L), problems = [];
  if (!levelReady(st)) problems.push(`Not enough XP yet: ${st.xp} of ${xpFor(L)}.`);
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
// The pieces' kinds become the level's growth, for both witches. Each witch's worn gear also leaves a small mark on
// her own growth (gearGrowth).
export function buildAltar(st, pieces, extra = {}) {
  const c = checkAltar(st, pieces); if (!c.ok) return { ok: false, problems: c.problems };
  st.level += 1;
  st.altars.push({ ...extra, level: st.level, pieces: pieces.map(p => ({ ...p })) });
  const now = {};
  for (const k of WHO) {
    const w = witch(st, k);
    for (const g of wornGear(st, k)) for (const s of ['strength', 'magic', 'resolve']) {
      const v = (g.stats || {})[s]; if (v) w.growth[s] = (w.growth[s] || 0) + v * D.levels.gearGrowth;
    }
    now[k] = stats(st, k); w.light = now[k].light; w.fainted = false;  // building an altar is a rest
  }
  return { ok: true, level: st.level, gives: c.gives, stats: now };
}
