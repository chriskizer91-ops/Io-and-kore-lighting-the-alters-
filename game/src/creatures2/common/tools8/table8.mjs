// The numbers for this slip's report (markdown): every creature of Frostcrown, the Red Mesas and the Glass Desert, from the
// catalog and the viewer's own counts (shots8.py's logs), and each place's total file size.
//   node table8.mjs /tmp/c8/shots_*.log > /tmp/c8/table.md
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { CATALOG, REGIONS, BEAST_MOVES, MOVE_NAMES } from '../../catalog.js';
const here = path.dirname(fileURLToPath(import.meta.url)), C2 = path.resolve(here, '../..');
const info = {};
for (const f of process.argv.slice(2)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) { const m = line.match(/^(\w+) (\{.*\}) \[/); if (m) info[m[1]] = JSON.parse(m[2]); }
const h = v => !v ? '' : v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(1)} m`, n = x => Math.round(x || 0).toLocaleString('en');
const out = [];
for (const r of ['frostcrown', 'mesas', 'desert']) {
  const files = fs.readdirSync(path.join(C2, r)).filter(f => f.endsWith('.data.js')), bytes = files.reduce((s, f) => s + fs.statSync(path.join(C2, r, f)).size, 0);
  out.push(`\n**${REGIONS[r]}** (its file: ${(bytes / 1048576).toFixed(1)} MB, ${files.length} baked models)\n`, '| Creature | Size | Game model (triangles) | Source (triangles) | MB | Moves | How it is calmed or cut loose |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const e of CATALOG.filter(x => x.region === r)) {
    const i = info[e.key] || {}, moves = (e.moves || BEAST_MOVES).map(m => (e.names && e.names[m]) || MOVE_NAMES[m] || m).join(', ');
    const src = e.kind === 'spirit' ? 'the great beast\'s' : i.hiTris ? (i.hiTris / 1e6).toFixed(1) + ' million' : ['snowstoat', 'hoarmantle', 'forgespark'].includes(e.key) ? 'Chris\'s M7 bake' : 'code';
    const mb = e.kind === 'spirit' ? '0 (the great beast\'s)' : ((i.kb || 0) / 1024).toFixed(2);
    const name = `${e.name}${e.great ? (e.kind === 'gnaw' ? ' (great Gnaw)' : ' (great beast)') : ''}`;
    out.push(`| ${name} | ${typeof e.size === 'string' ? e.size : h(i.height)} | ${n(i.tris)} | ${src} | ${mb} | ${moves} | ${(e.calm || '').replace(/\|/g, '/')} |`);
  }
}
console.log(out.join('\n'));
