// Io & Kore: Eleven Altars — the growth rules. Plain logic, no 3D and no page code.
// Use from main.js:   import * as R from './rules/index.js';   const st = R.load(stored).st;
// Every function takes the one state object first and returns a plain result ({ ok, problems, ... }).
export { D, WHO, addData, checkData } from './data.js';
export { newGame, stats, available, canUse, isLearned, wornAbilities, activePassives, elementsOf, piecesGive, isDown } from './state.js';
export { award, learning, levelReady, nextLevel, xpFor, altarAllows, checkAltar, buildAltar } from './growth.js';
export { addGear, equip, unequip, candles, setPassive, unlearnedOn, fullyLearned, offer, recipesFor, checkWeave, weave } from './gear.js';
export {
  seeded, elementMult, twoStep, resolveScale, statusSeconds, addStatus, hasStatus,
  witchingFrom, startWitching, witchingNow, castAs, spellHit, heal, mend, bladeHit,
  comboOptions, comboStrike, hurt, revive, foesPrefer, tick, vsGnaw, boltPower, greatScale, bladeScale,
} from './fight.js';
export { save, load } from './save.js';
