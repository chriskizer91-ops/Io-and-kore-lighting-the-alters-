// A beast, ready to use: model + moves + its two looks, plus the curse's threads on its skin while corrupted.
// The calmed move plays the whole change: it shudders, the threads pull out of it into a snarl that flees,
// its colour comes back, and it is free. Works for the baked beasts and for Chris's recoloured M7 creatures.
import * as THREE from 'three';
import { loadBaked, makeBaked, CLOCK } from './runtime.js';
import { Animator, env } from './anim.js';
import { skinThreads, makeSnarl } from './threads.js';

const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export async function makeBeast(e, o = {}) {
  const data = (await e.data()).default;
  const B = await loadBaked(data, o.small);
  return makeBeastNow(e, B, o, Math.round(JSON.stringify(data).length / 1024));
}
// once its data is loaded (loadBaked), a beast can be made at once, as many times as wanted
export function makeBeastNow(e, B, o = {}, kb = 0) {
  const inst = makeBaked(B, { glow: e.glowCol, bright: o.bright });
  return wrapBeast(inst, e, { height: B.meta.height * (e.scale || 1), tris: B.meta.tris, hiTris: B.meta.hiTris, kb });
}

// inst: { root (Group), mesh (SkinnedMesh), bones, U (uniforms: uCurse, uFree, uHit) }; subs: other models that follow its look
export function wrapBeast(inst, e, info, subs = []) {
  const root = new THREE.Group(); root.add(inst.root);
  const s = e.scale || 1; inst.root.scale.setScalar(s);
  const anim = new Animator(inst, e.plan, { ...e.P, rootMotion: true });
  inst.mesh.rotation.order = 'YXZ';
  const thr = skinThreads(inst, { count: e.threads ?? 7, seed: e.seed || 3, focus: e.focus, len: e.threadLen, r: e.threadR });
  inst.mesh.add(thr.mesh);
  const me = {
    root, inst, anim, thr, cursed: true, key: e.key, info,
    setLook(c) { me.cursed = c; inst.U.uCurse.value = c ? 1 : 0; thr.U.uFade.value = c ? 0 : 1; thr.mesh.visible = c; if (me.snarl) me.snarl.root.visible = false; },
    play(m) { if (m === 'calmed') me.setLook(true); if (m === 'thanks') me.setLook(false); anim.play(m, { restart: true }); },
    update(dt) {
      const ended = anim.update(dt);
      const t = anim.t, U = inst.U;
      if (anim.move === 'calmed') { // the change itself
        U.uCurse.value = 1 - sst(0.9, 2.2, t); thr.U.uFade.value = sst(0.7, 1.6, t); thr.mesh.visible = t < 1.7;
        U.uFree.value = env(t, 1.5, 2.0, 2.4, 3.4) * 1.2; U.uHit.value = env(t, 0, 0.05, 0.1, 0.4) * 0.6;
        if (t > 0.85 && !me.snarl) { me.snarl = makeSnarl({ seed: 5, size: 0.11 * Math.max(0.6, Math.min(4, info.height)) }); root.add(me.snarl.root); }
        if (me.snarl) { const k2 = sst(0.85, 2.6, t), from = thr.focusWorld(); me.snarl.root.visible = t < 2.8; me.snarl.root.position.set(from.x + k2 * 0.9 * s, from.y + Math.sin(k2 * Math.PI) * 0.5 * s, from.z - k2 * 0.6 * s); me.snarl.update(dt, 1 - sst(2.0, 2.8, t)); }
      } else if (me.snarl) { root.remove(me.snarl.root); me.snarl = null; }
      if (ended === 'calmed') { me.setLook(false); U.uFree.value = 0; }
      if (anim.move !== 'calmed') U.uFree.value = Math.max(0, U.uFree.value - dt);
      for (const sub of subs) { sub.U.uCurse.value = U.uCurse.value; sub.U.uFree.value = U.uFree.value; sub.U.uHit.value = U.uHit.value; }
      thr.update(dt);
    },
  };
  me.setLook(true);
  return me;
}
export { CLOCK, makeBaked, loadBaked };
