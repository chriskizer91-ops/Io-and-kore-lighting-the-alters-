// The rules' tables, loaded once. Everything the player grows by is data in ./data/*.json; this file only gathers
// it and checks it. Adding a hat, an ability or a recipe means editing a table, never the code.
import witches from './data/witches.json' with { type: 'json' };
import abilities from './data/abilities.json' with { type: 'json' };
import gear from './data/gear.json' with { type: 'json' };
import pieces from './data/altar-pieces.json' with { type: 'json' };
import levels from './data/levels.json' with { type: 'json' };
import xp from './data/xp.json' with { type: 'json' };
import recipes from './data/recipes.json' with { type: 'json' };
import foes from './data/foes.json' with { type: 'json' };
import tuning from './data/tuning.json' with { type: 'json' };

const strip = t => { const o = {}; for (const k in t) if (k[0] !== '_') o[k] = t[k]; return o; };

export const D = {
  witches: strip(witches), abilities: strip(abilities), gear: strip(gear), pieces: strip(pieces),
  levels, xp: strip(xp), recipes: strip(recipes), foes: strip(foes), tuning,
};
export const WHO = Object.keys(D.witches);

// Add or replace table entries at run time (mods, tests, later regions' loot). Same shape as the JSON.
export function addData(table, entries) { Object.assign(D[table], entries); }

// Check that every table points at things that exist. Returns a list of plain-words problems (empty = all good).
export function checkData() {
  const bad = [], els = new Set(D.tuning.elements), slots = new Set(D.tuning.slots);
  const elCheck = (where, e) => { if (e && !els.has(e)) bad.push(`${where}: unknown element "${e}"`); };
  for (const [id, a] of Object.entries(D.abilities)) {
    elCheck(`ability ${id}`, a.element);
    if (!a.innate && !a.learn) bad.push(`ability ${id}: no witch can learn it`);
    for (const w in a.learn || {}) if (!D.witches[w]) bad.push(`ability ${id}: unknown witch "${w}"`);
    if (a.kind === 'passive' && !(a.cost > 0)) bad.push(`ability ${id}: a passive needs a candle cost`);
  }
  for (const [id, g] of Object.entries(D.gear)) {
    if (!slots.has(g.slot)) bad.push(`gear ${id}: unknown slot "${g.slot}"`);
    if ((g.abilities || []).length > 3) bad.push(`gear ${id}: more than 3 abilities`);
    for (const a of g.abilities || []) if (!D.abilities[a]) bad.push(`gear ${id}: unknown ability "${a}"`);
    elCheck(`gear ${id}`, g.element);
    for (const list of Object.values(g.elements || {})) for (const e of list) elCheck(`gear ${id}`, e);
    if (g.sleeping && !D.tuning.statuses[g.sleeping.status]) bad.push(`gear ${id}: unknown sleeping effect "${g.sleeping.status}"`);
  }
  for (const [id, r] of Object.entries(D.recipes)) for (const k of ['a', 'b', 'makes']) if (!D.gear[r[k]]) bad.push(`recipe ${id}: unknown gear "${r[k]}"`);
  for (const [id, w] of Object.entries(D.witches)) for (const a of w.knows) if (!D.abilities[a]) bad.push(`witch ${id}: unknown spell "${a}"`);
  return bad;
}
