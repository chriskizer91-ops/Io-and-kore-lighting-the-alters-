// Runs the growth-rule tests and prints each one with PASS or FAIL.   node tools/tests/rules/run.mjs
import { tests, numbers } from './rules.test.mjs';

let pass = 0, fail = 0;
for (const [name, fn] of tests) {
  try { fn(); pass++; console.log(`PASS  ${name}`); }
  catch (e) { fail++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
console.log('');
for (const line of numbers) console.log(line);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
