// The one door into the new creatures, for the game and the viewer:
//   import { make, CATALOG } from './creatures2/index.js';
//   const c = await make('heron');  scene.add(c.root);  c.play('walk');  c.setLook(false);  each frame: c.update(dt)
// Every creature, beast or Gnaw, answers the same calls: root, play(move), update(dt), setLook(cursed), info.
import { byKey, CATALOG } from './catalog.js';
import { makeBeast, makeBeastNow, loadBaked } from './common/beast.js';
import { makeM7Beast, makeM7BeastNow } from './common/m7re.js';
import { loadDeer, loadAntlers, makeDeer, makeDeerNow } from './common/deer.js';
import { loadM7 } from '../m7.js';
import { CLOCK } from './common/runtime.js';

export async function build(e, o = {}) {
  if (e.needs) return placeholder(e);
  if (e.kind === 'beast') return e.deer ? makeDeer(e, o) : e.m7 ? makeM7Beast(e, o) : makeBeast(e, o);
  if (e.build) return e.build(e, o);
  throw new Error('cannot build ' + e.key);
}
// a creature whose model lives in another repo this session could not open (Coven): an empty stand, with the note
async function placeholder(e) { const THREE = await import('three'); const root = new THREE.Group(); return { root, key: e.key, info: { height: 0, tris: 0, kb: 0 }, play() {}, update() {}, setLook() {}, missing: true }; }
export async function make(key, o = {}) { const e = byKey[key]; if (!e) throw new Error('no creature ' + key); return build(e, o); }
// For the game's own creature code (which builds creatures without waiting): load a region's beasts once,
// then makeNow(key) returns a new one at once. await preload(['heron', 'otter', 'elkcow']); const c = makeNow('heron');
const READY = new Map();
export async function preload(keys, o = {}) {
  for (const k of keys) {
    const e = byKey[k]; if (!e || e.kind !== 'beast' || e.needs || READY.has(k)) continue;
    if (e.deer) { READY.set(k, { B: await loadDeer(e.deer.coat, o.small), A: await loadAntlers(e, o.small) }); }
    else if (e.m7) { if (e.m7src === 'coven') await (await import('./common/m7x.js')).loadM7x(e.m7); else await loadM7(); const d = e.antlers ? (await e.antlers()).default : null; READY.set(k, { A: d ? await loadBaked(d, o.small) : null, kb: d ? Math.round(JSON.stringify(d).length / 1024) : 0 }); }
    else { const d = (await e.data()).default; READY.set(k, { B: await loadBaked(d, o.small), kb: Math.round(JSON.stringify(d).length / 1024) }); }
  }
}
export function makeNow(key, o = {}) {
  const e = byKey[key], r = READY.get(key); if (!r) throw new Error('preload ' + key + ' first');
  return e.deer ? makeDeerNow(e, r.B, r.A, o) : e.m7 ? makeM7BeastNow(e, r.A, o, r.kb) : makeBeastNow(e, r.B, o, r.kb);
}
// the game advances this once a frame (seconds) so every thread and vein moves in time: CLOCK.value += dt
export { CATALOG, byKey, CLOCK };
