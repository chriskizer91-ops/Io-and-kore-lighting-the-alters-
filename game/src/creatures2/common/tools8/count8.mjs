// Counts the triangles of creature source and game models without baking (quick checks while modelling).
//   node count8.mjs key [key...]
import { buildCreature } from '../model.js';
import { DEFS } from '../../defs.js';
for (const key of process.argv.slice(2)) {
  const def = DEFS[key].make(); def.key = key; const M = buildCreature(def);
  const big = M.parts.map(q => [q.part.name, q.lo.tris]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  console.log(key, 'game', M.loTris, 'source', (M.hiTris / 1e6).toFixed(2) + 'M', 'parts', M.parts.length, JSON.stringify(big));
}
