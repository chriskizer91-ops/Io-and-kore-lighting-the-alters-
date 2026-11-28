// Saving: everything the rules hold is one plain object. save() gives a copy safe to JSON.stringify; load() takes
// what was stored and fills in anything missing (an older save, or gear that no longer exists).
import { D, WHO } from './data.js';
import { newGame, stats } from './state.js';

export function save(st) { return JSON.parse(JSON.stringify(st)); }

export function load(obj) {
  const st = newGame(), problems = [];
  if (!obj || typeof obj !== 'object') return { st, problems: ['Nothing to load; a new game was started.'] };
  for (const [id, n] of Object.entries(obj.bag || {})) { if (D.gear[id]) st.bag[id] = n; else problems.push(`Dropped unknown gear "${id}".`); }
  for (const k of WHO) {
    const src = obj.witches?.[k]; if (!src) continue;
    const w = st.witches[k];
    for (const key of Object.keys(w)) if (src[key] !== undefined) w[key] = JSON.parse(JSON.stringify(src[key]));
    for (const s of D.tuning.slots) if (w.worn[s] && !D.gear[w.worn[s]]) { problems.push(`Dropped unknown gear "${w.worn[s]}".`); w.worn[s] = null; }
    w.learned = w.learned.filter(a => D.abilities[a]); w.passives = w.passives.filter(a => D.abilities[a]);
    if (src.light === undefined) w.light = stats(st, k).light;
  }
  return { st, problems };
}
