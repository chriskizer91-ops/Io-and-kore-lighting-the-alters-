// Writes the creature table for the report (markdown) from the catalog, the pack report and the viewer's numbers.
//   node table.mjs /tmp/c2/final1.log /tmp/c2/final2.log > /tmp/c2/table.md
import fs from 'fs';
import { CATALOG, REGIONS, BEAST_MOVES, MOVE_NAMES } from '../catalog.js';
const info = {};
for (const f of process.argv.slice(2)) for (const line of fs.readFileSync(f, 'utf8').split('\n')) { const m = line.match(/^(\w+) (\{.*\}) \[/); if (m) info[m[1]] = JSON.parse(m[2]); }
const pack = JSON.parse(fs.readFileSync('/tmp/c2/pack_report.json', 'utf8'));
const h = v => !v ? '' : v < 1 ? `${Math.round(v * 100)} cm` : `${v.toFixed(1)} m`;
const out = [];
for (const [r, title] of Object.entries(REGIONS)) {
  out.push(`\n**${title}**\n`, '| Creature | Size | Game model (triangles) | Baked from (triangles) | MB | Moves | How it is calmed or cut loose |', '| --- | --- | --- | --- | --- | --- | --- |');
  for (const e of CATALOG.filter(x => x.region === r)) {
    const i = info[e.key] || {}, moves = (e.moves || BEAST_MOVES).map(m => (e.names && e.names[m]) || MOVE_NAMES[m] || m).join(', ');
    const mb = e.needs ? 'n/a' : e.m7src === 'coven' ? ((i.kb || 0) / 1024).toFixed(2) + ' (copied from Coven)' : e.m7 && !e.antlers ? '0 (Chris\'s files)' : e.of ? `0 (the ${e.of}'s)` : e.key === 'falsemoon' ? '0 (code)' : ((i.kb || 0) / 1024).toFixed(2);
    const name = `${e.name}${e.great ? (e.kind === 'gnaw' ? ' (great Gnaw)' : ' (great beast)') : ''}`;
    out.push(`| ${name} | ${e.needs ? 'n/a' : typeof e.size === 'string' ? e.size : h(i.height)} | ${e.needs ? 'waiting for Coven' : Math.round(i.tris || 0).toLocaleString('en')} | ${e.needs ? 'n/a' : i.hiTris ? (i.hiTris / 1e6).toFixed(1) + ' million' : e.m7 ? 'Chris\'s M7 bake' : 'code (threads wear the baked fibre)'} | ${mb} | ${moves || 'n/a'} | ${(e.calm || '').replace(/\|/g, '/')} |`);
  }
}
console.log(out.join('\n'));
