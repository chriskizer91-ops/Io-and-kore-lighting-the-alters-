// The Gear screen and the altar sheet on a test state, over the two witches wearing their gear (play/gear-test.html).
// window.__T: { R, st, gear, reset, pause, altar } for the screenshot scripts.
import * as R from '../rules/index.js';
import { createGear } from './screens.js';

const KEY = 'eleven-altars.gear-test';
// A state partway through the home valley: level 2, an altar with two candles, a few pieces found.
export function testState() {
  const st = R.newGame();
  st.xp = 130; st.level = 2; st.altars.push({ level: 2, pieces: [{ kind: 'candle' }, { kind: 'candle' }, { kind: 'jar' }, { kind: 'crystal' }] });
  for (const id of ['moonsilverKnife', 'emberBangle', 'boneBangle', 'moonLocket', 'rabbitTooth', 'owlHat', 'briarSickle', 'mothRobe']) R.addGear(st, id);
  R.equip(st, 'io', 'boneBangle'); R.equip(st, 'kore', 'moonLocket');
  // learned on the way: the herb knife's and the ember bangle's gifts, the rabbit's tooth's (worn earlier)
  for (const k of ['io', 'kore']) st.witches[k].learned.push('hearthheart', 'longReach');
  st.witches.io.learned.push('emberleaf');
  st.witches.io.progress = { rootsnare: 22, lastLaugh: 0, greenHands: 31, hushWard: 0 };
  st.witches.kore.progress = { galeKnot: 34, moonTithe: 12, hushWard: 18 };
  for (const k of ['io', 'kore']) st.witches[k].light = R.stats(st, k).light;
  return st;
}
export function startScreens(o = {}) {
  let st = testState();
  document.getElementById('tbar').classList.remove('gone');
  const say = t => console.log('[gear]', t);
  const worn = [];
  const gear = createGear(R, () => st, {
    who: () => 'io',
    onWear: (who, slot, id, blade) => { worn.push({ who, slot, id, blade }); if (o.onWear) o.onWear(who, slot, id, blade); say(`${who} ${slot} -> ${id} (blade model ${blade})`); },
    onChange: () => { try { localStorage.setItem(KEY, JSON.stringify(R.save(st))); } catch (_) { } },
    pause: () => say('paused'), resume: () => say('resumed'), toast: say,
  });
  const pause = document.getElementById('pause');
  const T = window.__T = {
    R, gear, worn, get st() { return st; },
    pause: () => pause.classList.remove('gone'),
    unpause: () => pause.classList.add('gone'),
    altar: () => gear.atAltar({ id: 'lesser-3', kind: 'lesser', rested: true }),
    reset: () => { st = testState(); gear.close(); worn.length = 0; },
  };
  document.getElementById('tPause').onclick = T.pause; document.getElementById('resume').onclick = T.unpause;
  document.getElementById('tAltar').onclick = T.altar; document.getElementById('tReset').onclick = T.reset;
  // the backdrop: both witches wearing their gear, if the viewer is there
  import('./viewer.js').then(m => m.startFit && m.startFit({ backdrop: true, onWear: f => { o.onWear = f; } })).catch(e => console.warn('no backdrop', e));
  return T;
}
