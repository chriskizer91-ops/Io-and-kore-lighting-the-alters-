// Runs the growth-rule tests and the gear screens' tests (gear.test.mjs) and prints each one with PASS or FAIL.   node tools/tests/rules/run.mjs
import { tests as T1, numbers as N1 } from './rules.test.mjs';
import { tests as T2, numbers as N2 } from './gear.test.mjs';
const tests = [...T1, ...T2];

let pass = 0, fail = 0;
for (const [name, fn] of tests) {
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (e) { fail++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
console.log('');
for (const line of [...N1, ...N2]) console.log(line);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
