// The Gnaw of regions 2 to 4: knots of violet and magenta threads round things stolen from this world.
// Every one answers the same calls as a beast: root, play(move), update(dt), setLook(gnaw?), info.
// The "freed" look of a Gnaw is cut loose: its threads gone, its stolen thing lying there, ordinary again.
//   snarls (two per region, each with its stolen thing), mirrorling (Mirrormere), pole-walker (Bogmire Fen),
//   the False Moon (Mirrormere), the Lantern Choir (Bogmire Fen), the Knell (the Heartwood)
import * as THREE from 'three';
import { loadBaked, makeBaked, CLOCK } from './runtime.js';
import { threadMaterial, tubes, rng } from './threads.js';
import { makeBeast } from './beast.js';
import { makeM7Beast } from './m7re.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const env = (t, a, b, c, d) => sst(a, b, t) * (1 - sst(c, d, t));
const { sin, cos, PI, abs, max, min } = Math;
export const ONE = { attack: 1.2, flinch: 0.7, cutloose: 3.4, rise: 3.0, toll: 2.8, pull: 3.2, hum: 2.6, free: 2.4 };

const PROPS = {
  float: () => import('../mirrormere/float.data.js'), lure: () => import('../mirrormere/lure.data.js'),
  lamp: () => import('../bogmire/lamp.data.js'), hook: () => import('../bogmire/hook.data.js'), pole: () => import('../bogmire/pole.data.js'),
  handbell: () => import('../heartwood/handbell.data.js'), candlestick: () => import('../heartwood/candlestick.data.js'), bell: () => import('../heartwood/bell.data.js'), timbers: () => import('../heartwood/timbers.data.js'),
};
async function prop(key, o = {}) { const data = (await PROPS[key]()).default, B = await loadBaked(data, o.small); const p = makeBaked(B, { glow: o.glow || '#ffd27a' }); p.kb = Math.round(JSON.stringify(data).length / 1024); p.B = B; return p; }

// a pale moth: the light a Gnaw had gnawed, rising toward the moon when it is cut loose
function paleMoth(size = 0.15) {
  size *= 0.4;
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d0').multiplyScalar(1.1), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const wing = new THREE.CircleGeometry(size, 12, -PI / 2, PI); wing.scale(1, 0.6, 1); wing.translate(size * 0.05, 0, 0);
  const L = new THREE.Mesh(wing, m), R = new THREE.Mesh(wing, m); R.scale.x = -1; g.add(L, R);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(size * 0.25, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe8b0').multiplyScalar(1.6), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(glow);
  g.visible = false;
  return { g, set(t, from) { g.visible = t > 0 && t < 1; const k = sst(0, 1, t); g.position.set(from.x + sin(t * 9) * size * 4, from.y + k * size * 90, from.z + cos(t * 7) * size * 4); const f = sin(t * 60) * 0.9; L.rotation.y = f; R.rotation.y = -f; m.opacity = 1 - sst(0.7, 1, t); glow.material.opacity = 0.6 * (1 - sst(0.7, 1, t)); } };
}
// an expanding ring on the ground (a toll, a splash, the moment a Gnaw lets go)
function ringFx(color = '#c040ff') {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), m); r.rotation.x = -PI / 2; r.visible = false;
  return { mesh: r, mat: m, set(t, R, y = 0.02) { r.visible = t > 0 && t < 1; r.scale.setScalar(0.05 + t * R); r.position.y = y; m.opacity = (1 - t) * 0.9; } };
}
// a knot of loops round a centre (a, b: the spread); returns lines for tubes()
function knot(R, n, r, seed, squash = [1, 1, 1], q = 3) {
  const rr = rng(seed), lines = [];
  for (let k = 0; k < n; k++) {
    const a = V3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), b = V3().crossVectors(a, V3(rr() - 0.5, rr() - 0.5, rr() - 0.5)).normalize(), c = V3().crossVectors(a, b), rad = R * (0.55 + 0.5 * rr()), pts = [], qq = q + Math.floor(rr() * 3);
    for (let i = 0; i < 28; i++) { const t = i / 28 * PI * 2, w = 1 + 0.16 * sin(t * qq + k); const p = V3().addScaledVector(a, cos(t) * rad * w).addScaledVector(b, sin(t) * rad * w).addScaledVector(c, sin(t * qq) * R * 0.12); pts.push(p.multiply(V3(...squash))); }
    lines.push({ pts, r0: r, r1: r, seed: rr(), closed: true, seg: 70, taper: false });
  }
  return lines;
}
function threadMesh(lines, o = {}) { const { mat, U } = threadMaterial(o); const m = new THREE.Mesh(tubes(lines, o.radial || 6), mat); m.frustumCulled = false; return { mesh: m, U }; }
// a leg of threads on a pivot: from the hip out and down to the foot
function threadLeg(hip, foot, r, seed, o = {}) {
  const piv = new THREE.Group(); piv.position.copy(hip);
  const d = foot.clone().sub(hip), mid = hip.clone().lerp(foot, 0.45).add(V3(d.x * 0.25, Math.abs(d.y) * 0.35, d.z * 0.25)).sub(hip);
  const pts = [V3(0, 0, 0), mid, d.clone().multiplyScalar(0.8).add(V3(0, Math.abs(d.y) * 0.08, 0)), d];
  const lines = [{ pts, r0: r, r1: r * 0.3, seed, seg: 30 }];
  for (let k = 0; k < (o.strands ?? 2); k++) lines.push({ pts: pts.map((p, i) => p.clone().add(V3(sin(i * 2 + k * 3) * r * 2, cos(i * 3 + k) * r * 1.5, sin(i + k * 5) * r * 2))), r0: r * 0.45, r1: r * 0.15, seed: seed + k * 0.3, seg: 30 });
  const T = threadMesh(lines, o); piv.add(T.mesh);
  return { piv, U: T.U };
}
// shared shell: moves, looks, the moth, the ring
function shell(e, o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const me = { root, body, key: e.key, move: 'idle', t: 0, cursed: true, U: [], moth: paleMoth(o.moth || 0.12), ring: ringFx('#ffd890'), info: {} };
  root.add(me.moth.g, me.ring.mesh);
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); };
  me.setLook = (c, keepMove) => { me.cursed = c; for (const U of me.U) { U.uFade.value = c ? 0 : 1; U.uCut.value = 0; } if (me.look) me.look(c); if (!keepMove && !c) me.move = 'idle'; };
  me.oneShot = () => ONE[me.move];
  me.tick = (dt) => { me.t += dt; const d = ONE[me.move]; if (d && me.t > d) { if (me.move === 'cutloose') { me.setLook(false); me.move = 'idle'; me.t = 0; return 'cutloose'; } me.move = 'idle'; me.t = 0; } return null; };
  me.cutFx = (t, from) => { // threads go slack and fall, then fade; the moth rises
    for (const U of me.U) { U.uCut.value = sst(0.1, 1.6, t) * (o.cutK ?? 1); U.uFade.value = sst(1.2, 2.6, t); U.uFlash.value = env(t, 0, 0.05, 0.1, 0.5) * 1.5; }
    me.moth.set(sst(1.0, 3.3, t), from); me.ring.set(sst(0.2, 1.6, t), (o.ringR || 3));
  };
  return me;
}

// ------------------------------------------------------------------ snarls: two small Gnaw, each with its stolen thing
export async function buildSnarls(e, o = {}) {
  const me = shell(e, o), things = [];
  const S = e.size || 0.32;
  for (let k = 0; k < 2; k++) {
    const thing = await prop(e.things[k]), g = new THREE.Group(); g.position.set(k ? -S * 1.8 : S * 1.8, 0, k ? -S * 0.6 : S * 0.6); me.body.add(g);
    const tb = thing.B.meta.box, th = tb[4] - tb[1], ts = (e.thingScale || [1, 1])[k] * 1.4; // the stolen thing, big enough to see
    const lines = knot(S * 0.62, 6, S * 0.014, 11 + k * 7, [1, 0.9, 1]);
    const legs = [];
    const T = threadMesh(lines, { hot: 1.3 }); me.U.push(T.U);
    const knotG = new THREE.Group(); knotG.add(T.mesh); knotG.position.y = S * 0.75; g.add(knotG);
    const core = new THREE.Mesh(new THREE.SphereGeometry(S * 0.1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff70f0').multiplyScalar(2.2) })); core.position.set(0, S * 0.12, -S * 0.32); knotG.add(core);
    thing.root.scale.setScalar(ts); thing.root.position.set(0, -th * ts * 0.5 - tb[1] * ts, 0); knotG.add(thing.root);
    for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2 + 0.3, L = threadLeg(V3(cos(a) * S * 0.25, S * 0.65, sin(a) * S * 0.25), V3(cos(a) * S * 1.15, 0, sin(a) * S * 1.15), S * 0.03, j * 0.17 + k, { hot: 1.2, strands: 1 }); g.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
    // the loose ends drifting up
    const ends = []; const rr = rng(5 + k); for (let j = 0; j < 6; j++) { const a = rr() * 6.28; ends.push({ pts: [V3(cos(a) * S * 0.2, S * 0.2, sin(a) * S * 0.2), V3(cos(a) * S * 0.4, S * 0.55, sin(a) * S * 0.4), V3(cos(a + 0.6) * S * 0.35, S * (0.85 + rr() * 0.4), sin(a + 0.6) * S * 0.35)], r0: S * 0.016, r1: S * 0.003, seed: rr(), seg: 18 }); }
    const E = threadMesh(ends, { hot: 1.1 }); knotG.add(E.mesh); me.U.push(E.U);
    things.push({ g, knotG, thing, legs, core, th: th * ts, rest: thing.root.position.clone() });
    me.info.kb = (me.info.kb || 0) + thing.kb;
    me.info.tris = (me.info.tris || 0) + thing.B.meta.tris + T.mesh.geometry.index.count / 3 + E.mesh.geometry.index.count / 3 + legs.reduce((s, l) => s + l.piv.children[0].geometry.index.count / 3, 0);
    me.info.hiTris = (me.info.hiTris || 0) + thing.B.meta.hiTris;
  }
  me.info.height = S * 1.6;
  me.look = c => { for (const s of things) { s.core.visible = c; s.thing.U.uCurse.value = c ? 1 : 0; for (const l of s.legs) l.piv.visible = c; if (!c) { s.thing.root.position.set(0, -s.knotG.position.y + s.th * 0.05, 0); s.thing.root.rotation.set(PI / 2 * 0.95, 0, 0.3); } else { s.thing.root.position.copy(s.rest); s.thing.root.rotation.set(0, 0, 0); } } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move;
    things.forEach((s, k) => {
      const ph = CLOCK.value * (m === 'run' ? 14 : m === 'walk' ? 7 : 2) + k * 2;
      if (!me.cursed) { s.thing.U.uFree.value = Math.max(0, s.thing.U.uFree.value - dt); return; }
      let bob = sin(CLOCK.value * 3 + k) * S * 0.04, lean = 0, jump = 0, squash = 1;
      if (m === 'walk' || m === 'run') bob = abs(sin(ph)) * S * (m === 'run' ? 0.12 : 0.06);
      if (m === 'attack') { const c = env(t, 0, 0.3, 0.35, 0.45), j = env(t, 0.35, 0.55, 0.7, 1.0); jump = j * S * 1.2; lean = -0.5 * c + 0.6 * j; squash = 1 - 0.25 * c; s.g.position.z = (k ? -S * 0.6 : S * 0.6) + j * S * 1.4; }
      if (m === 'flinch') { const f = env(t, 0, 0.06, 0.2, 0.6); squash = 1 - 0.3 * f; lean = -0.4 * f; }
      if (m !== 'attack') s.g.position.z += ((k ? -S * 0.6 : S * 0.6) - s.g.position.z) * Math.min(1, dt * 6);
      s.knotG.position.y = S * 0.75 + bob + jump; s.knotG.rotation.x = lean; s.knotG.rotation.y += dt * (m === 'run' ? 3 : 0.7); s.knotG.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      s.core.scale.setScalar(0.85 + 0.25 * sin(CLOCK.value * 6 + k));
      s.legs.forEach((l, j) => { const stp = (m === 'walk' || m === 'run') ? sin(ph + (j % 2) * PI) : 0; l.piv.rotation.set(stp * 0.25 * cos(l.a), 0, stp * 0.25 * sin(l.a)); l.piv.position.y = S * 0.65 + bob * 0.6 + jump; });
      if (m === 'cutloose') { // the thing drops, ordinary, and rolls a little
        const fall = sst(0.3, 0.9, t); s.thing.U.uCurse.value = 1 - sst(0.3, 1.2, t); s.thing.U.uFree.value = env(t, 0.8, 1.2, 1.6, 2.6);
        s.thing.root.position.y = s.rest.y + (-s.knotG.position.y - s.rest.y + s.th * 0.05) * fall * fall; s.thing.root.rotation.x = PI / 2 * 0.95 * sst(0.7, 1.1, t); s.core.visible = t < 0.6;
        s.knotG.scale.multiplyScalar(1); for (const l of s.legs) l.piv.rotation.z += sst(0.2, 1.2, t) * 0.9 * (l.a > PI ? 1 : -1);
      }
    });
    if (m === 'cutloose') me.cutFx(t, V3(0, S, 0)); else me.moth.set(0, V3());
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the mirrorling: a shore beast's reflection, risen out of the lake
export async function buildMirrorling(e, o = {}) {
  const src = (await import('../catalog.js')).byKey[e.of];
  const b = await makeBeast({ ...src, threads: 6, threadR: (src.threadR || 0.0042) * 1.2 }, o);
  const me = shell(e, o); me.body.add(b.root);
  b.root.scale.set(-1, 1, 1); // flipped, as in the water
  for (const m of Object.values(b.inst.mats)) { m.transparent = true; m.opacity = 0.86; m.depthWrite = true; }
  b.inst.U.uMirror.value = 1;
  me.U.push(b.thr.U);
  me.info = { ...b.info, kb: 0, note: 'the same model as the ' + src.name.toLowerCase() };
  const H = b.info.height;
  me.look = c => { b.setLook(true); b.inst.U.uCurse.value = 0.25; b.inst.U.uFade.value = c ? 0 : 1; b.thr.mesh.visible = c; b.root.visible = c; };
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); if (['idle', 'walk', 'run', 'attack', 'flinch'].includes(m)) b.anim.play(m, { restart: true }); if (m === 'rise') b.anim.play('idle'); };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move;
    if (!me.cursed) return ev;
    // jerky, as if it does not quite know how to move: time stutters
    const stutter = 0.6 + 0.8 * abs(sin(CLOCK.value * 2.3)) * (sin(CLOCK.value * 17) > -0.2 ? 1 : 0.1);
    b.update(dt * stutter); b.inst.U.uCurse.value = 0.25; b.thr.mesh.visible = true;
    if (m === 'rise') { const k = sst(0.2, 2.6, t); b.root.rotation.z = PI * (1 - k); b.root.position.y = (k < 0.5 ? -H * (1 - k * 2) * 0.6 : 0); b.inst.U.uFade.value = 0.6 * (1 - sst(0, 0.8, t)); }
    else { b.root.rotation.z = 0; b.root.position.y = 0; }
    if (m === 'cutloose') { b.inst.U.uFade.value = sst(0.2, 2.0, t); b.thr.U.uCut.value = sst(0, 1, t); me.cutFx(t, V3(0, H * 0.6, 0)); me.ring.set(sst(0.1, 1.4, t), H * 3, 0.06); }
    else if (m !== 'rise') b.inst.U.uFade.value = 0;
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the pole-walker: a lamp-pole stilting across the water on three thread legs
export async function buildPoleWalker(e, o = {}) {
  const me = shell(e, { ...o, ringR: 6, moth: 0.2 });
  const pole = await prop('pole'), lamp = await prop('lamp'), hook = await prop('hook');
  const LIFT = 0.9, H = 0.3 + LIFT; // the pole stands on its three stilts, its foot well off the ground
  const rig = new THREE.Group(); me.body.add(rig); rig.add(pole.root);
  const swing = new THREE.Group(); swing.position.set(0, 4.55, 0.88); rig.add(swing);
  hook.root.position.set(0, -0.12, 0); swing.add(hook.root); lamp.root.scale.setScalar(1.6); lamp.root.position.set(0, -0.12 - 0.5, 0); swing.add(lamp.root);
  const lampLight = new THREE.PointLight('#c060ff', 6, 9, 1.6); lampLight.position.set(0, -0.35, 0); swing.add(lampLight);
  // the knot round the pole's middle, and three stilts
  const K = threadMesh(knot(0.42, 16, 0.022, 21, [1, 1.6, 1]), { hot: 1.3 }); K.mesh.position.y = 2.4; rig.add(K.mesh); me.U.push(K.U);
  const legs = [];
  for (let j = 0; j < 3; j++) { const a = j / 3 * PI * 2 + PI / 6, L = threadLeg(V3(cos(a) * 0.3, 2.3 + LIFT, sin(a) * 0.3), V3(cos(a) * 2.1, -0.3, sin(a) * 2.1), 0.07, j * 0.21, { hot: 1.2, strands: 5 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
  // threads wound up the pole to the lamp
  const up = []; for (let k = 0; k < 4; k++) { const pts = []; for (let i = 0; i <= 20; i++) { const y = 2.6 + i / 20 * 2.2, a = i * 0.9 + k * 1.6; pts.push(V3(cos(a) * 0.13, y, sin(a) * 0.13)); } up.push({ pts, r0: 0.016, r1: 0.008, seed: k * 0.3, seg: 60 }); }
  const Up = threadMesh(up, { hot: 1.1, wobble: 0.2 }); rig.add(Up.mesh); me.U.push(Up.U);
  rig.position.y = H;
  const parts = [pole, lamp, hook];
  me.info = { height: 5.6 + LIFT, tris: parts.reduce((s, p) => s + p.B.meta.tris, 0) + [K, Up].reduce((s, T) => s + T.mesh.geometry.index.count / 3, 0) + legs.reduce((s, l) => s + l.piv.children[0].geometry.index.count / 3, 0), hiTris: parts.reduce((s, p) => s + p.B.meta.hiTris, 0), kb: parts.reduce((s, p) => s + p.kb, 0) };
  me.look = c => { for (const p of parts) p.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; lampLight.color.set(c ? '#c060ff' : '#ffc070'); lampLight.intensity = c ? 6 : 2;
    if (!c) { rig.rotation.set(-PI / 2 * 0.97, 0, 0.1); rig.position.set(0, 0.15, -2.4); swing.rotation.set(PI / 2 * 0.9, 0, 0); } else { rig.rotation.set(0, 0, 0); rig.position.set(0, H, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let sway = sin(T * 0.8) * 0.03, lean = 0, lampSw = sin(T * 1.3) * 0.15, h = H, step = 0, f = m === 'run' ? 3.2 : 1.6;
    if (m === 'walk' || m === 'run') { step = 1; h = H + abs(sin(T * f * PI)) * 0.12; sway = sin(T * f * PI) * 0.06; lampSw = sin(T * f * PI) * 0.35; }
    if (m === 'attack') { const c = env(t, 0, 0.35, 0.45, 0.55), s = env(t, 0.45, 0.6, 0.8, 1.15); lean = -0.15 * c + 0.4 * s; lampSw = -0.5 * c + 1.6 * s; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); lean = -0.15 * k; sway += sin(t * 40) * 0.05 * k; }
    if (m === 'cutloose') { const fall = sst(0.4, 1.6, t); lean = -PI / 2 * 0.97 * fall * fall; h = H * (1 - fall) + 0.15 * fall; lampSw = sin(t * 8) * 0.4 * (1 - fall) + fall * 1.4;
      for (const p of parts) { p.U.uCurse.value = 1 - sst(0.6, 1.8, t); p.U.uFree.value = env(t, 1.4, 1.8, 2.2, 3.0); } lampLight.color.lerpColors(new THREE.Color('#c060ff'), new THREE.Color('#ffc070'), sst(0.6, 1.8, t)); me.cutFx(t, V3(0, 4, 0.8)); }
    rig.rotation.set(lean, 0, sway); rig.position.set(0, h, m === 'cutloose' ? -2.4 * sst(0.4, 1.6, t) ** 2 : 0); swing.rotation.x = lampSw;
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI * 2 / 3, lift = step ? max(0, sin(ph)) : 0; l.piv.position.y = 2.3 + h - 0.3; l.piv.rotation.set(-lift * 0.25 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, lift * 0.25 * cos(l.a)); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Lantern Choir: every lamp of the drowned town in one humming chandelier
export async function buildChoir(e, o = {}) {
  const me = shell(e, { ...o, ringR: 10, moth: 0.3 });
  const lampP = await prop('lamp'), B = lampP.B, geo = B.geo;
  const N = e.lamps || 30, Y = 6.5;
  const mk = (curse) => { const p = makeBaked(B, { glow: '#ffcf70' }); p.U.uCurse.value = curse; const mats = p.mesh.material; const im = new THREE.InstancedMesh(geo, mats, N); im.frustumCulled = false; im.count = 0; return { im, U: p.U }; };
  const dark = mk(1), lit = mk(0); me.body.add(dark.im, lit.im);
  const rr = rng(31), lamps = [];
  for (let i = 0; i < N; i++) { const tier = i < 12 ? 0 : i < 23 ? 1 : 2, nT = [12, 11, N - 23][tier], a = (i - [0, 12, 23][tier]) / nT * PI * 2 + tier * 0.3, R = [3.3, 2.3, 1.2][tier], hang = [2.4, 3.5, 4.6][tier] + rr() * 0.6; lamps.push({ a, R, hang, free: false, ph: rr() * 6, s: 3.2 * (0.8 + rr() * 0.5) }); }
  const lines = knot(1.3, 16, 0.045, 41, [1, 0.8, 1]);
  for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2, w = 1 + (k % 3) * 0.6, b = a + ((k % 2) ? 0.35 : -0.35); lines.push({ pts: [V3(cos(a) * 0.6, 0.3, sin(a) * 0.6), V3(cos(a) * 1.4 * w, 3, sin(a) * 1.4 * w), V3(cos(b) * 2.6 * w, 7 + (k % 4) * 0.6, sin(b) * 2.6 * w), V3(cos(b + 0.2) * 3.8 * w, 11 + (k % 3), sin(b + 0.2) * 3.8 * w)], r0: 0.06, r1: 0.016, seed: k * 0.1, seg: 50 }); } // fanning up and out into the dark
  for (const L of lamps) lines.push({ pts: [V3(cos(L.a) * 0.6, -0.3, sin(L.a) * 0.6), V3(cos(L.a) * L.R * 0.8, -L.hang * 0.4, sin(L.a) * L.R * 0.8), V3(cos(L.a) * L.R, -L.hang + 0.31 * L.s, sin(L.a) * L.R)], r0: 0.035, r1: 0.015, seed: L.ph, seg: 30 });
  const K = threadMesh(lines, { hot: 1.25, wobble: 0.6 }); const hub = new THREE.Group(); hub.position.y = Y; hub.add(K.mesh); me.body.add(hub); me.U.push(K.U);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff60e8').multiplyScalar(2) })); hub.add(heart);
  const light = new THREE.PointLight('#c050ff', 30, 22, 1.4); light.position.y = Y - 2.5; me.body.add(light);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V3(), S = V3();
  let freed = 0;
  me.info = { height: Y + 4, tris: B.meta.tris * N + K.mesh.geometry.index.count / 3, hiTris: B.meta.hiTris, kb: lampP.kb, note: `${N} lamps share one baked lamp (drawn as one instanced batch)` };
  me.look = c => { freed = c ? 0 : N; for (const L of lamps) L.free = !c; heart.visible = c; light.color.set(c ? '#c050ff' : '#ffc070'); light.intensity = c ? 30 : 8; };
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); if (m === 'free') { let n = 0; for (const L of lamps) if (!L.free && n < 6) { L.free = true; L.freeT = 0; n++; freed++; } } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    let spin = 0.05, flare = 0, fling = 0, drop = 0, cut = 0, bob = sin(T * 0.6) * 0.15;
    if (m === 'walk') { spin = 0.15; bob += sin(T * 2) * 0.1; } if (m === 'run') spin = 0.45;
    if (m === 'hum') flare = env(t, 0.2, 0.6, 1.8, 2.5);
    if (m === 'attack') { fling = env(t, 0.2, 0.6, 0.8, 1.2); spin = 1.2 * fling; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); bob += -0.3 * k; flare = -0.5 * k; }
    if (m === 'cutloose') { cut = sst(0.2, 2.0, t); me.cutFx(t, V3(0, Y, 0)); heart.scale.setScalar(Math.max(0.01, 1 - sst(0.2, 0.8, t))); }
    if (m !== 'cutloose') heart.scale.setScalar(0.9 + 0.2 * sin(T * 4) + flare * 0.4);
    hub.rotation.y += dt * spin; hub.position.y = Y + bob;
    dark.U.uHit.value = Math.max(0, flare) * 0.2; light.intensity = me.cursed ? 30 + flare * 40 : 8;
    let nd = 0, nl = 0;
    lamps.forEach((L, i) => {
      if (L.free && L.freeT !== undefined) L.freeT += dt;
      const a = L.a + hub.rotation.y, sw = sin(T * 1.1 + L.ph) * 0.08 + fling * 0.9, r = L.R + fling * 2.2;
      let y = hub.position.y - L.hang + sin(T * 1.3 + L.ph) * 0.05;
      const fall = me.cursed ? (m === 'cutloose' ? sst(0.4 + (i % 7) * 0.12, 1.6 + (i % 7) * 0.12, t) : 0) : 1;
      y = y * (1 - fall) + 0.25 * fall;
      P.set(cos(a) * r * (1 + 0.2 * fall), y, sin(a) * r * (1 + 0.2 * fall)); E.set(sw * sin(a) + fall * 1.2 * (i % 2 ? 1 : -1), 0, -sw * cos(a) + fall * 0.4); Q.setFromEuler(E); S.setScalar(L.s);
      M.compose(P, Q, S);
      const isLit = L.free || fall > 0.6;
      if (isLit) lit.im.setMatrixAt(nl++, M); else dark.im.setMatrixAt(nd++, M);
    });
    dark.im.count = nd; lit.im.count = nl; dark.im.instanceMatrix.needsUpdate = true; lit.im.instanceMatrix.needsUpdate = true;
    lit.U.uFree.value = m === 'free' ? env(t, 0, 0.3, 1.2, 2.2) : 0;
    void cut; void drop;
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Knell: the town's great bell in its fallen belfry, held down by roots of thread (it never walks)
export async function buildKnell(e, o = {}) {
  const me = shell(e, { ...o, ringR: 14, moth: 0.35 });
  const bell = await prop('bell'), tim = await prop('timbers');
  const frame = new THREE.Group(); me.body.add(frame); frame.add(tim.root);
  // broken timbers from the belfry's fall, lying half sunk round it
  const debris = [[0.55, 2.2, [-1.2, 0.04, -2.6]], [0.42, -2.0, [3.6, 0.03, 0.9]]].map(([k, yaw, p]) => { const d = makeBaked(tim.B); d.root.scale.setScalar(k); d.root.rotation.order = 'YXZ'; d.root.rotation.set(-PI / 2 * 0.97, yaw, 0.06); d.root.position.set(...p); me.body.add(d.root); return d; }); // lying flat, tipped over then turned
  const syncDebris = () => { for (const d of debris) { d.U.uCurse.value = tim.U.uCurse.value; d.U.uFree.value = tim.U.uFree.value; d.U.uHit.value = 0; } };
  const hang = new THREE.Group(); hang.position.set(0, 2.9, 0); frame.add(hang); bell.root.position.set(0, -2.25, 0); hang.add(bell.root);
  const K = threadMesh([...knot(0.7, 10, 0.035, 51, [2.4, 0.5, 0.7]), ...knot(0.45, 6, 0.03, 52, [0.6, 1.8, 0.6]).map(l => ({ ...l, pts: l.pts.map(p => p.clone().add(V3(-1.35, -1.2, 0))) })), ...knot(0.45, 6, 0.03, 53, [0.6, 1.8, 0.6]).map(l => ({ ...l, pts: l.pts.map(p => p.clone().add(V3(1.38, -1.4, 0))) }))], { hot: 1.3 }); K.mesh.position.y = 2.95; frame.add(K.mesh); me.U.push(K.U);
  const wrap = []; for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const tt = i / 24, a = tt * PI * 2 * 1.5 + k; pts.push(V3(cos(a) * (1.1 - tt * 0.6), 0.6 + tt * 2.4, sin(a) * (1.1 - tt * 0.6))); } wrap.push({ pts, r0: 0.03, r1: 0.016, seed: k * 0.2, seg: 70 }); }
  const Wr = threadMesh(wrap, { hot: 1.2, wobble: 0.3 }); hang.add(Wr.mesh); Wr.mesh.position.y = -2.25; me.U.push(Wr.U);
  const legs = [];
  for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2 + PI / 6, L = threadLeg(V3(cos(a) * 0.9, 0.4, sin(a) * 0.5), V3(cos(a) * 3.3, -0.6, sin(a) * 2.7), 0.07, j * 0.19, { hot: 1.2, strands: 3 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
  const ring = ringFx('#c040ff'); me.root.add(ring.mesh);
  const light = new THREE.PointLight('#c050ff', 25, 18, 1.4); light.position.y = 2.2; me.body.add(light);
  me.info = { height: 5.2, tris: bell.B.meta.tris + tim.B.meta.tris + [K, Wr].reduce((s, T) => s + T.mesh.geometry.index.count / 3, 0) + legs.reduce((s, l) => s + l.piv.children[0].geometry.index.count / 3, 0), hiTris: bell.B.meta.hiTris + tim.B.meta.hiTris, kb: bell.kb + tim.kb };
  me.info.tris += tim.B.meta.tris * debris.length;
  me.look = c => { bell.U.uCurse.value = tim.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; light.color.set(c ? '#c050ff' : '#ffc070'); light.intensity = c ? 25 : 4; syncDebris();
    if (!c) { frame.position.set(0, 0, 0); frame.rotation.set(0, 0, 0.22); hang.rotation.set(0, 0, 0); hang.position.set(0.4, 2.25, 0.6); hang.rotation.z = -0.22; } else { hang.position.set(0, 2.9, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    const H0 = 0, LEAN = 0.2; let h = H0, sw = sin(T * 0.9) * 0.05, yaw = 0, tilt = 0, step = 0, f = 1.1; // it stays where its belfry fell, leaning
    
    if (m === 'toll') { const s = sin(t * PI * 1.4) * env(t, 0, 0.3, 2.2, 2.7); sw = 0.6 * s; const strike = abs(s) > 0.55 ? 1 : 0; ring.set(sst(0.45, 2.6, t), 26, 0.05); bell.U.uHit.value = strike * 0.15 * env(t, 0.3, 0.4, 2.2, 2.7); light.intensity = 25 + strike * 40; }
    else { ring.set(0, 1); bell.U.uHit.value = 0; light.intensity = 25; }
    if (m === 'attack') { const c = env(t, 0, 0.3, 0.4, 0.5), s = env(t, 0.4, 0.6, 0.8, 1.15); yaw = -0.25 * c + 0.55 * s; tilt = 0.12 * s; sw = -0.3 * c + 0.7 * s; } // the timbers swing round in place, the bell lashes
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); tilt = -0.12 * k; h -= 0.2 * k; }
    if (m === 'cutloose') { const fall = sst(0.3, 1.5, t); h = H0 * (1 - fall * fall); tilt = 0; sw = sin(t * 6) * 0.3 * (1 - fall);
      bell.U.uCurse.value = tim.U.uCurse.value = 1 - sst(0.8, 2.0, t); bell.U.uFree.value = env(t, 1.4, 1.6, 2.0, 3.0); me.cutFx(t, V3(0, 3, 0)); ring.set(0, 1);
      light.color.lerpColors(new THREE.Color('#c050ff'), new THREE.Color('#ffc070'), sst(0.8, 2.0, t)); }
    frame.position.y = h; frame.rotation.set(tilt, yaw, LEAN * (1 - (m === 'cutloose' ? sst(0.3, 1.5, t) : 0)) + (m === 'cutloose' ? 0.22 * sst(0.3, 1.5, t) : 0)); hang.rotation.x = sw;
    bell.bones.clapper.rotation.x = -sw * 0.6; syncDebris();
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI / 3 * 2, lift = step ? max(0, sin(ph)) : 0; l.piv.position.y = 0.4 + h - H0; l.piv.rotation.set(-lift * 0.2 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.3, t) * 0.7 : 0), (m === 'attack' ? yaw * 0.5 : 0), lift * 0.2 * cos(l.a)); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the False Moon: the lake's own reflection of Auros, a disc of threads and water
export async function buildFalseMoon(e, o = {}) {
  const me = shell(e, { ...o, ringR: 16, moth: 0.4, cutK: 0.12 });
  const R = 3.2, disc = new THREE.Group(); me.body.add(disc);
  const wU = { uTime: CLOCK, uPull: { value: 0 }, uHit: { value: 0 }, uFade: { value: 0 }, uFree: { value: 0 } };
  const face = new THREE.Mesh(new THREE.CircleGeometry(R, 96, 0, PI * 2), new THREE.ShaderMaterial({
    uniforms: wU, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'uniform float uTime, uPull; varying vec2 vP; void main(){ vP = position.xy; vec3 p = position; float r = length(p.xy); p.z += sin(r * 4.0 - uTime * 2.0) * 0.06 + uPull * 0.3 * sin(r * 2.0 - uTime * 5.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `uniform float uTime, uPull, uHit, uFade, uFree; varying vec2 vP;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ float r = length(vP) / ${R.toFixed(1)}; float a = atan(vP.y, vP.x);
        vec2 q = vP + vec2(sin(vP.y * 3.0 + uTime) , cos(vP.x * 3.0 - uTime)) * 0.05;
        float maria = smoothstep(0.45, 0.75, n(q * 0.9 + 3.0)) * 0.5 + smoothstep(0.6, 0.9, n(q * 2.3)) * 0.25;
        float crat = smoothstep(0.08, 0.0, abs(n(q * 5.0) - 0.5)) * 0.25;
        vec3 moon = mix(vec3(0.82, 0.86, 0.95), vec3(0.45, 0.5, 0.66), maria) + crat * 0.3;
        float rip = sin(r * 18.0 - uTime * 3.0 - uPull * 20.0) * 0.5 + 0.5; moon += vec3(0.4, 0.5, 0.8) * rip * 0.08;
        float spiral = smoothstep(0.92, 1.0, sin(a * 3.0 + r * 18.0 - uTime * 4.0)) * uPull;
        vec3 col = moon * 1.3 + vec3(0.8, 0.2, 1.0) * spiral * 1.5 + vec3(1.0, 0.9, 1.0) * uHit;
        col = mix(col, vec3(0.95, 0.85, 0.6), uFree * 0.6);
        float alpha = smoothstep(1.0, 0.94, r) * (0.94 + 0.06 * rip) * (1.0 - uFade);
        gl_FragColor = vec4(col, alpha); }`,
  }));
  disc.add(face);
  const lines = []; const rr = rng(61);
  for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * PI * 2, w = R * (1.0 + 0.03 * sin(a * (5 + k) + k) + 0.015 * k); pts.push(V3(cos(a) * w, sin(a) * w, sin(a * 3 + k) * 0.12)); } lines.push({ pts, r0: 0.05, r1: 0.05, seed: rr(), closed: true, seg: 160, taper: false }); }
  for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; lines.push({ pts: [V3(0, 0, 0.1), V3(cos(a + 0.4) * R * 0.5, sin(a + 0.4) * R * 0.5, 0.18), V3(cos(a) * R, sin(a) * R, 0.05)], r0: 0.035, r1: 0.025, seed: rr(), seg: 40 }); }
  lines.push(...knot(0.55, 12, 0.04, 62, [1, 1, 0.6]));
  const K = threadMesh(lines, { hot: 1.3, wobble: 0.4 }); disc.add(K.mesh); me.U.push(K.U);
  const tend = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2, b0 = V3(cos(a) * R, sin(a) * R, 0); tend.push({ pts: [b0, b0.clone().multiplyScalar(1.15).add(V3(0, -0.6, 0.4)), b0.clone().multiplyScalar(1.1).add(V3(0, -2.0, 0.6)), b0.clone().multiplyScalar(1.0).add(V3(0, -3.6, 0.3 + rr()))], r0: 0.05, r1: 0.01, seed: rr(), seg: 40 }); }
  const Td = threadMesh(tend, { hot: 1.2, wobble: 1.5 }); disc.add(Td.mesh); me.U.push(Td.U);
  const light = new THREE.PointLight('#b8c8ff', 30, 25, 1.4); disc.add(light); light.position.z = 1.2;
  me.info = { height: R * 2 + 1.5, tris: face.geometry.index ? face.geometry.index.count / 3 : 96, kb: 0, note: 'built entirely in code: a water-and-moonlight surface and its threads (the threads wear the baked fibre repeat)' };
  me.info.tris += K.mesh.geometry.index.count / 3 + Td.mesh.geometry.index.count / 3;
  const up = (k) => { disc.rotation.x = -PI / 2 * (1 - k); disc.position.y = 0.05 + k * (R + 0.8); Td.mesh.visible = k > 0.05; };
  me.look = c => { wU.uFade.value = 0; wU.uFree.value = c ? 0 : 1; up(c ? 1 : 0); light.color.set(c ? '#b8c8ff' : '#ffe8c0'); light.intensity = c ? 30 : 6; for (const U of me.U) U.uFade.value = c ? 0 : 1; };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) { disc.rotation.z += dt * 0.02; return ev; }
    let k = 1, spin = 0.08, pull = 0, tilt = 0;
    if (m === 'rise') { k = sst(0.2, 2.6, t); } if (m === 'walk') spin = 0.25; if (m === 'run') spin = 0.8;
    if (m === 'pull') { pull = env(t, 0.1, 0.6, 2.4, 3.1); spin = 1.6 * pull; }
    if (m === 'attack') { const c = env(t, 0, 0.3, 0.4, 0.5), s = env(t, 0.4, 0.55, 0.8, 1.15); tilt = -0.3 * c + 0.7 * s; Td.U.uHot.value = 1.2 + 2 * s; } else Td.U.uHot.value = 1.2;
    if (m === 'flinch') { const f = env(t, 0, 0.06, 0.2, 0.6); tilt = -0.25 * f; wU.uHit.value = f; } else wU.uHit.value = 0;
    if (m === 'cutloose') { k = 1 - sst(0.6, 2.2, t); wU.uFree.value = sst(1.6, 3.0, t); me.cutFx(t, V3(0, R, 0)); me.ring.set(sst(1.8, 3.3, t), R * 4, 0.06); }
    wU.uPull.value = pull; up(k); disc.rotation.z += dt * spin; disc.rotation.x += tilt * k; disc.position.y += sin(T * 0.7) * 0.15 * k;
    light.intensity = 30 + pull * 30;
    return ev;
  };
  me.setLook(true);
  if (o.restFlat) up(0);
  return me;
}

// ------------------------------------------------------------------ the Rotwarden: armour from the town walls with nobody in it (Chris's M7 model, his own moves)
export async function buildRotwarden(e, o = {}) {
  const me = shell(e, { ...o, ringR: 4, moth: 0.25 });
  const b = await makeM7Beast({ ...e, kind: 'beast', plan: 'm7walker', P: { foe: 'rotwarden' }, threads: 14, threadR: 0.0045, palette: { keep: true } }, o);
  me.body.add(b.root); me.U.push(b.thr.U); me.info = { ...b.info, note: 'Chris\'s Aethermoor M7 Rotwarden, copied from Coven, with his own moves' };
  const hold = () => { b.anim.play('cutloose', { restart: true }); for (let i = 0; i < 120; i++) b.anim.update(1 / 30); };
  me.look = c => { b.thr.mesh.visible = c; b.thr.U.uFade.value = c ? 0 : 1; b.inst.U.uCurse.value = c ? 1 : 0; if (!c) hold(); else if (b.anim.move === 'cutloose') b.anim.play('idle', { restart: true }); };
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); b.anim.play(m, { restart: true }); };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t;
    if (!me.cursed) return ev;
    b.anim.update(dt); b.thr.mesh.visible = true;
    if (me.move === 'cutloose') { me.cutFx(t, V3(0, 1.6, 0)); b.inst.U.uCurse.value = 1 - sst(1.4, 2.8, t); b.inst.U.uFree.value = env(t, 2.0, 2.4, 2.8, 3.4) * 0.6; }
    else { b.inst.U.uCurse.value = 1; b.thr.U.uCut.value = 0; b.thr.U.uFade.value = 0; }
    return ev;
  };
  me.setLook(true);
  return me;
}
