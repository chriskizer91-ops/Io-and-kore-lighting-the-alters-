// Checks that the rules can weave the three woven blades (run from game/: node src/blades/weave-check.mjs).
// For each recipe: weaving asks first while the gifts are unlearned, then weaves once both witches have learned them,
// the two pieces become one, and the woven blade can be worn. Also prints the rules' data check (empty = all good).
import * as R from '../rules/index.js';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
for (const [rid, a, b, makes, who] of [['tide', 'heronBillKnife', 'pearlShellBangle', 'tideCrescent', 'io'], ['antler', 'wolfToothScythe', 'antlerBangle', 'antlerScythe', 'kore'], ['noon', 'sunBronzeKnife', 'glassKnife', 'noonCrescent', 'io']]) {
  const st = R.newGame(); R.addGear(st, a); R.addGear(st, b);
  const w = R.weave(st, rid); ok(!w.ok && w.needsConfirm, rid + ': asks first while gifts are unlearned');
  for (const k of ['io', 'kore']) for (const g of [a, b]) for (const ab of R.D.gear[g].abilities) if (R.D.abilities[ab].learn?.[k]) st.witches[k].learned.push(ab);
  const y = R.weave(st, rid); ok(y.ok && y.made === makes, rid + ': weaves once everything is learned');
  ok(st.bag[makes] === 1 && !st.bag[a] && !st.bag[b], rid + ': the two pieces became one');
  const e = R.equip(st, who, makes); ok(e && e.ok !== false, rid + ': can be worn');
  console.log(`${R.D.gear[a].name} + ${R.D.gear[b].name} -> ${R.D.gear[makes].name} (attack ${R.D.gear[makes].attack}; teaches ${R.D.gear[makes].abilities.map(x => R.D.abilities[x].name).join(', ')})`);
}
const bad = R.checkData(); ok(bad.length === 0, 'data problems: ' + bad.join('; '));
console.log(`${pass} passed, ${fail} failed`);
