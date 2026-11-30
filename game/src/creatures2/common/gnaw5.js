// The Gnaw of Northwood, Harvest Downs and the Stormwall (slip creatures5): knots of violet and magenta threads round
// things stolen from this world, in the manner of common/gnaw.js (whose small helpers below are copied, because that
// file keeps them to itself; the threads, their material and the moth are the same). Every one answers the same calls as
// a beast: root, play(move), update(dt), setLook(gnaw?), info. The "freed" look of a Gnaw is cut loose.
//   snarls (two per place, each with its stolen thing), the scarecrow husk and the anchor husk (husks: a bigger stolen
//   thing walked about), the Bare Crown (Northwood), the Gleaner (Harvest Downs), the Wrecklight (the Stormwall),
//   and, for the beasts, the harvest mice's swarm (many mice from one baked mouse).
import * as THREE from 'three';
import { loadBaked, makeBaked, CLOCK } from './runtime.js';
import { threadMaterial, tubes, rng } from './threads.js';
import { ONE } from './gnaw.js';
import { makeBeastNow } from './beast.js';
export const ONE5 = { ...ONE, fade: 3.0, still: 2.4, reap: 2.8, sweep: 3.4, drag: 2.6 };
const PROPS5 = {
  antler: () => import('../northwood/antler.data.js'), bone: () => import('../northwood/bone.data.js'), crown: () => import('../northwood/crown.data.js'),
  sickle: () => import('../harvest/sickle.data.js'), vane: () => import('../harvest/vane.data.js'), scarecrow: () => import('../harvest/scarecrow.data.js'), sails: () => import('../harvest/sails.data.js'), millstone: () => import('../harvest/millstone.data.js'),
  net: () => import('../stormwall/net.data.js'), cork: () => import('../stormwall/cork.data.js'), anchor: () => import('../stormwall/anchor.data.js'), chain: () => import('../stormwall/chain.data.js'), lens: () => import('../stormwall/lens.data.js'),
  gull: () => import('../stormwall/gull_flock.data.js'), mouse: () => import('../harvest/harvestmouse_swarm.data.js'),
};
async function prop(key, o = {}) { const data = (await PROPS5[key]()).default, B = await loadBaked(data, o.small); const p = makeBaked(B, { glow: o.glow || '#ffd27a' }); p.kb = Math.round(JSON.stringify(data).length / 1024); p.B = B; return p; }
const triCount = m => m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const env = (t, a, b, c, d) => sst(a, b, t) * (1 - sst(c, d, t));
const { sin, cos, PI, abs, max, min } = Math;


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
  me.oneShot = () => ONE5[me.move];
  me.tick = (dt) => { me.t += dt; const d = ONE5[me.move]; if (d && me.t > d) { if (me.move === 'cutloose') { me.setLook(false); me.move = 'idle'; me.t = 0; return 'cutloose'; } me.move = 'idle'; me.t = 0; } return null; };
  me.cutFx = (t, from) => { // threads go slack and fall, then fade; the moth rises
    for (const U of me.U) { U.uCut.value = sst(0.1, 1.6, t) * (o.cutK ?? 1); U.uFade.value = sst(1.2, 2.6, t); U.uFlash.value = env(t, 0, 0.05, 0.1, 0.5) * 1.5; }
    me.moth.set(sst(1.0, 3.3, t), from); me.ring.set(sst(0.2, 1.6, t), (o.ringR || 3));
  };
  return me;
}

// ------------------------------------------------------------------ snarls: two small Gnaw, each with its stolen thing (gnaw.js's own, with this slip's things)
export async function buildSnarls5(e, o = {}) {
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

// a sheet of light: two cones from a point (the Wrecklight's beam), additive, coloured by uCol
function beamFx(len, r, col = '#b040ff') {
  const U = { uCol: { value: new THREE.Color(col) }, uK: { value: 1 }, uTime: CLOCK };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uK, uTime; varying vec2 vU; void main(){ float a = (1.0 - vU.y) * 0.9 * uK; a *= 0.7 + 0.3 * sin(vU.y * 30.0 - uTime * 6.0); gl_FragColor = vec4(uCol * a, a); }' });
  const g = new THREE.ConeGeometry(r, len, 40, 1, true); g.translate(0, -len / 2, 0); g.rotateZ(PI / 2); // from the origin out along +x
  const grp = new THREE.Group(); const a = new THREE.Mesh(g, m), b = new THREE.Mesh(g, m); b.rotation.y = PI; grp.add(a, b);
  return { grp, U };
}

// ------------------------------------------------------------------ the scarecrow husk: a scarecrow walked about by threads
// It moves only when not watched ('still': it stands on its pole as an ordinary scarecrow, the threads gone dim).
export async function buildScarecrow(e, o = {}) {
  const me = shell(e, { ...o, ringR: 4, moth: 0.2 });
  const sc = await prop('scarecrow'), LIFT = 0.5;
  const rig = new THREE.Group(); me.body.add(rig); rig.add(sc.root); rig.position.y = LIFT;
  const K = threadMesh(knot(0.2, 12, 0.012, 71, [1, 1.4, 0.75]), { hot: 1.3 }); K.mesh.position.set(0, 1.22, 0.03); rig.add(K.mesh); me.U.push(K.U);
  const wind = []; for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 18; i++) { const y = 0.05 + i / 18 * 0.85, a = i * 1.1 + k * 2.1; pts.push(V3(cos(a) * 0.06, y, sin(a) * 0.06)); } wind.push({ pts, r0: 0.012, r1: 0.008, seed: k * 0.3, seg: 50 }); }
  const Wd = threadMesh(wind, { hot: 1.1, wobble: 0.2 }); rig.add(Wd.mesh); me.U.push(Wd.U);
  // fingers of thread out of each cuff, on the arm bones so they swing with the sleeves
  for (const [bn, s] of [['l_arm', 1], ['r_arm', -1]]) {
    const b = sc.bones[bn], fl = [];
    for (let k = 0; k < 4; k++) fl.push({ pts: [V3(s * 0.6, -0.03, 0), V3(s * (0.68 + 0.02 * k), -0.12 - 0.04 * k, 0.03 * (k - 1.5)), V3(s * (0.72 + 0.03 * k), -0.35 - 0.06 * k, 0.06 * (k - 1.5))], r0: 0.012, r1: 0.003, seed: k * 0.21 + s, seg: 24 });
    const Fg = threadMesh(fl, { hot: 1.2 }); b.add(Fg.mesh); me.U.push(Fg.U);
  }
  const legs = [];
  for (let j = 0; j < 3; j++) { const a = j / 3 * PI * 2 + PI / 6, L = threadLeg(V3(cos(a) * 0.1, 0.86 + LIFT, sin(a) * 0.08), V3(cos(a) * 0.85, 0, sin(a) * 0.75), 0.035, j * 0.2, { hot: 1.2, strands: 3 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
  me.info = { height: 2.04 + LIFT, tris: sc.B.meta.tris + [K, Wd].reduce((s, T) => s + triCount(T.mesh), 0) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0) + 2 * 4 * 24 * 6 * 2, hiTris: sc.B.meta.hiTris, kb: sc.kb };
  me.look = c => { sc.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; K.mesh.visible = Wd.mesh.visible = c; if (!c) { rig.rotation.set(-PI / 2 * 0.96, 0.4, 0); rig.position.set(0, 0.16, -1.0); } else { rig.rotation.set(0, 0, 0); rig.position.set(0, LIFT, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let h = LIFT, sway = sin(T * 0.9) * 0.04, lean = 0, armL = sin(T * 1.3) * 0.08, armR = -sin(T * 1.1) * 0.08, head = sin(T * 0.7) * 0.15, step = 0, f = m === 'run' ? 3 : 1.5, dim = 0;
    if (m === 'walk' || m === 'run') { step = 1; h = LIFT + abs(sin(T * f * PI)) * 0.1; sway = sin(T * f * PI) * 0.1; armL = sin(T * f * PI) * 0.35; armR = -armL; head = sin(T * f * PI * 0.5) * 0.3; }
    if (m === 'attack') { const c = env(t, 0, 0.3, 0.4, 0.5), s = env(t, 0.4, 0.55, 0.75, 1.1); lean = -0.15 * c + 0.4 * s; armL = 0.5 * c - 1.2 * s; armR = -armL; head = 0.3 * s; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); lean = -0.2 * k; sway += sin(t * 40) * 0.06 * k; head = -0.4 * k; }
    if (m === 'still') { const k = env(t, 0, 0.3, 2.0, 2.4); h = LIFT * (1 - k) + 0.12 * k; dim = k; sway *= 1 - k; armL *= 1 - k; armR *= 1 - k; head *= 1 - k; }
    for (const U of me.U) U.uHot.value = 1.2 * (1 - 0.85 * dim);
    for (const l of legs) l.piv.visible = dim < 0.6;
    if (m === 'cutloose') { const fall = sst(0.4, 1.6, t); lean = -PI / 2 * 0.96 * fall * fall; h = LIFT * (1 - fall) + 0.16 * fall; armL = armR = 0; sc.U.uCurse.value = 1 - sst(0.6, 1.8, t); sc.U.uFree.value = env(t, 1.4, 1.8, 2.2, 3.0); me.cutFx(t, V3(0, 1.6, 0)); }
    rig.rotation.set(lean, m === 'cutloose' ? 0.4 * sst(0.4, 1.6, t) : 0, sway); rig.position.set(0, h, m === 'cutloose' ? -1.0 * sst(0.4, 1.6, t) ** 2 : 0);
    sc.bones.l_arm.rotation.z = armL; sc.bones.r_arm.rotation.z = armR; sc.bones.head.rotation.set(0, head, sin(T * 0.5) * 0.08);
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI * 2 / 3, lift = step ? max(0, sin(ph)) : 0; l.piv.position.y = 0.86 + h; l.piv.rotation.set(-lift * 0.3 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, lift * 0.3 * cos(l.a)); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the anchor husk: a rusted anchor dragged up the cliff road
export async function buildAnchorHusk(e, o = {}) {
  const me = shell(e, { ...o, ringR: 5, moth: 0.22 });
  const an = await prop('anchor'), ch = await prop('chain'), LIFT = 0.55;
  const rig = new THREE.Group(); me.body.add(rig); rig.add(an.root); rig.position.y = LIFT;
  const chain = new THREE.Group(); chain.position.set(0, 1.58, 0); rig.add(chain); ch.root.rotation.set(-PI / 2 - 0.55, 0, 0); ch.root.position.set(0, 0, 0); chain.add(ch.root);
  const K = threadMesh(knot(0.26, 14, 0.016, 81, [0.8, 2.2, 0.8]), { hot: 1.3 }); K.mesh.position.set(0, 0.85, 0); rig.add(K.mesh); me.U.push(K.U);
  const wrap = []; for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 26; i++) { const y = 0.15 + i / 26 * 1.2, a = i * 0.9 + k * PI; pts.push(V3(cos(a) * 0.08, y, sin(a) * 0.08)); } wrap.push({ pts, r0: 0.016, r1: 0.01, seed: k * 0.4, seg: 70 }); }
  const Wr = threadMesh(wrap, { hot: 1.15, wobble: 0.3 }); rig.add(Wr.mesh); me.U.push(Wr.U);
  const legs = [];
  for (const [x, y, z, fx, fz] of [[0.72, 1.32, 0, 1.3, 0.6], [-0.72, 1.32, 0, -1.3, 0.6], [0.6, 0.5, 0, 1.0, -0.9], [-0.6, 0.5, 0, -1.0, -0.9]]) { const L = threadLeg(V3(x, y + LIFT, z), V3(fx, 0, fz), 0.04, legs.length * 0.17, { hot: 1.2, strands: 3 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a: Math.atan2(fz, fx), y0: y }); }
  const parts = [an, ch];
  me.info = { height: 1.7 + LIFT, tris: an.B.meta.tris + ch.B.meta.tris + [K, Wr].reduce((s, T) => s + triCount(T.mesh), 0) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0), hiTris: an.B.meta.hiTris + ch.B.meta.hiTris, kb: an.kb + ch.kb };
  me.look = c => { for (const p of parts) p.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; if (!c) { rig.rotation.set(0, 0.3, PI / 2 * 0.94); rig.position.set(0.2, 0.06, 0); chain.rotation.set(0, 0, -0.9); } else { rig.rotation.set(0, 0, 0); rig.position.set(0, LIFT, 0); chain.rotation.set(0, 0, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let h = LIFT, roll = sin(T * 0.8) * 0.03, pitch = 0, fwd = 0, step = 0, f = m === 'run' ? 2.6 : 1.3, chainSw = sin(T * 1.2) * 0.1;
    if (m === 'walk' || m === 'run') { step = 1; roll = sin(T * f * PI) * 0.14; h = LIFT + abs(sin(T * f * PI)) * 0.08; chainSw = sin(T * f * PI * 2) * 0.25; }
    if (m === 'attack') { const c = env(t, 0, 0.35, 0.45, 0.55), s = env(t, 0.45, 0.6, 0.8, 1.15); pitch = -0.35 * c + 1.0 * s; fwd = 0.5 * s; chainSw = -0.6 * s; }
    if (m === 'drag') { const k = env(t, 0.2, 0.6, 1.4, 2.4); pitch = 0.35 * k; fwd = 1.2 * sst(0.3, 1.4, t) * (1 - sst(1.8, 2.6, t)); chainSw = sin(t * 14) * 0.3 * k; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); pitch = -0.2 * k; roll += sin(t * 40) * 0.05 * k; }
    if (m === 'cutloose') { const fall = sst(0.4, 1.5, t); roll = PI / 2 * 0.94 * fall * fall; h = LIFT * (1 - fall) + 0.06 * fall; for (const p of parts) { p.U.uCurse.value = 1 - sst(0.6, 1.8, t); p.U.uFree.value = env(t, 1.4, 1.8, 2.2, 3.0); } me.cutFx(t, V3(0, 1.4, 0)); }
    rig.rotation.set(pitch, 0, roll); rig.position.set(m === 'cutloose' ? 0.2 * sst(0.4, 1.5, t) : 0, h, fwd); chain.rotation.set(chainSw * 0.3, 0, chainSw);
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI / 2, lift = step ? max(0, sin(ph)) : 0; l.piv.position.y = l.y0 + h; l.piv.position.z = fwd; l.piv.rotation.set(-lift * 0.25 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, lift * 0.25 * cos(l.a)); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Bare Crown: an ancient elk's antlers walking the dark wood, nothing under them but threads
export async function buildBareCrown(e, o = {}) {
  const me = shell(e, { ...o, ringR: 12, moth: 0.4 });
  const cr = await prop('crown'), H = 4.3;
  const head = new THREE.Group(); head.position.set(0, H, 1.6); me.body.add(head); head.add(cr.root); cr.root.rotation.x = -0.12;
  // the body that is not there: an elk drawn in threads. A neck down from the skull, a spine, a chest and hips knot, four long legs
  const body = [], lerp = (a, b, t) => a.clone().lerp(b, t);
  const skull = V3(0, H - 0.1, 1.6), chest = V3(0, H - 1.4, 0.7), hips = V3(0, H - 1.25, -1.5);
  for (let k = 0; k < 9; k++) { const w = (k - 4) * 0.06; body.push({ pts: [skull.clone().add(V3(w, 0, -0.1)), lerp(skull, chest, 0.4).add(V3(w * 2, 0.15, 0.1)), chest.clone().add(V3(w * 3, 0.3, 0)), lerp(chest, hips, 0.5).add(V3(w * 4, 0.45 + 0.1 * sin(k), 0)), hips.clone().add(V3(w * 3, 0.25, 0)), hips.clone().add(V3(w, -0.2, -0.5 - 0.1 * k))], r0: 0.035, r1: 0.012, seed: k * 0.13, seg: 90 }); }
  for (let k = 0; k < 7; k++) { const a = k / 7 * PI * 2; body.push({ pts: [chest.clone().add(V3(cos(a) * 0.5, sin(a) * 0.5, 0)), lerp(chest, hips, 0.33).add(V3(cos(a + 1) * 0.65, sin(a + 1) * 0.6 + 0.1, 0)), lerp(chest, hips, 0.66).add(V3(cos(a + 2) * 0.6, sin(a + 2) * 0.55 + 0.1, 0)), hips.clone().add(V3(cos(a + 3) * 0.45, sin(a + 3) * 0.45, 0))], r0: 0.025, r1: 0.02, seed: 1 + k * 0.17, seg: 80 }); } // the barrel of the ribs, loose loops
  const Bd = threadMesh(body, { hot: 1.25, wobble: 0.6 }); me.body.add(Bd.mesh); me.U.push(Bd.U);
  const K = threadMesh(knot(0.5, 16, 0.03, 91, [1.2, 1, 1.4]), { hot: 1.4 }); K.mesh.position.copy(lerp(chest, hips, 0.35)).add(V3(0, 0.2, 0)); me.body.add(K.mesh); me.U.push(K.U);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff60e8').multiplyScalar(2) })); heart.position.copy(K.mesh.position); me.body.add(heart);
  const legs = [];
  for (const [p, fz, ph] of [[chest, 0.95, 0], [chest, 0.95, PI], [hips, -1.25, PI * 0.5], [hips, -1.25, PI * 1.5]]) { const s = legs.length % 2 ? -1 : 1, L = threadLeg(p.clone().add(V3(s * 0.35, -0.2, 0)), V3(s * 0.75, 0, fz), 0.06, legs.length * 0.23, { hot: 1.2, strands: 6 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, ph, y0: L.piv.position.y }); }
  const light = new THREE.PointLight('#c050ff', 25, 18, 1.4); light.position.set(0, H - 1, 0); me.body.add(light);
  me.info = { height: H + 1.6, tris: cr.B.meta.tris + [Bd, K].reduce((s, T) => s + triCount(T.mesh), 0) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0), hiTris: cr.B.meta.hiTris, kb: cr.kb };
  me.look = c => { cr.U.uCurse.value = c ? 1 : 0; cr.U.uFade.value = 0; for (const l of legs) l.piv.visible = c; Bd.mesh.visible = K.mesh.visible = heart.visible = c; light.color.set(c ? '#c050ff' : '#ffc070'); light.intensity = c ? 25 : 3;
    if (!c) { head.position.set(0.3, 0.75, 0.6); head.rotation.set(0.25, 0.5, 0.35); } else { head.position.set(0, H, 1.6); head.rotation.set(0, 0, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let bob = sin(T * 0.7) * 0.06, yaw = sin(T * 0.4) * 0.12, dip = 0, sweep = 0, f = m === 'run' ? 1.6 : 0.8, step = 0, fade = 0;
    if (m === 'walk' || m === 'run') { step = 1; bob = abs(sin(T * f * PI)) * 0.15; yaw = sin(T * f * PI * 0.5) * 0.15; }
    if (m === 'attack') { const c = env(t, 0, 0.35, 0.45, 0.55), s = env(t, 0.45, 0.65, 0.85, 1.2); dip = 0.25 * c + 0.55 * s; sweep = -0.4 * c + 0.8 * s; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); dip = -0.15 * k; bob -= 0.15 * k; }
    if (m === 'fade') fade = env(t, 0.1, 1.0, 2.0, 2.9) * 0.9;
    for (const U of me.U) U.uFade.value = fade; cr.U.uFade.value = fade * 0.95; heart.visible = fade < 0.5; light.intensity = 25 * (1 - fade);
    if (m === 'cutloose') { const fall = sst(0.3, 1.5, t); head.position.set(0.3 * fall, H + (0.75 - H) * fall * fall, 1.6 + (0.6 - 1.6) * fall); head.rotation.set(0.25 * fall, 0.5 * fall, 0.35 * fall); cr.U.uCurse.value = 1 - sst(0.8, 2.0, t); cr.U.uFree.value = env(t, 1.4, 1.7, 2.1, 3.0); heart.scale.setScalar(Math.max(0.01, 1 - sst(0.2, 0.8, t))); me.cutFx(t, V3(0, H - 1, 0)); light.color.lerpColors(new THREE.Color('#c050ff'), new THREE.Color('#ffc070'), sst(0.8, 2.0, t)); }
    else { head.position.set(0, H + bob - dip * 0.6, 1.6 + dip * 0.3); head.rotation.set(dip, yaw + sweep, sweep * 0.4); heart.scale.setScalar(0.9 + 0.2 * sin(T * 4)); }
    Bd.mesh.position.y = bob * 0.6; K.mesh.position.y = lerp(chest, hips, 0.35).y + 0.2 + bob * 0.6;
    legs.forEach(l => { const ph = T * f * PI + l.ph, lift = step ? max(0, sin(ph)) : 0, sw2 = step ? cos(ph) * 0.25 : 0; l.piv.position.y = l.y0 + bob * 0.6; l.piv.rotation.set(sw2 - lift * 0.1 + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.7 : 0), 0, 0); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Gleaner: every scarecrow in the vale at once, the windmill's sails on its back, dragging a millstone
export async function buildGleaner(e, o = {}) {
  const me = shell(e, { ...o, ringR: 16, moth: 0.45 });
  const sc = await prop('scarecrow'), sails = await prop('sails'), mill = await prop('millstone'), sk = await prop('sickle');
  const N = e.scarecrows || 9, H = 4.2;
  const rig = new THREE.Group(); rig.position.y = H; me.body.add(rig);
  const mk = (B, n, curse = 1) => { const p = makeBaked(B, { glow: '#ffcf70' }); p.U.uCurse.value = curse; const im = new THREE.InstancedMesh(B.geo, p.mesh.material, n); im.frustumCulled = false; return { im, U: p.U }; };
  // the body: scarecrows lashed head-down and sideways into a hunched barrel, the biggest one on top as its head
  const crows = mk(sc.B, N), rr = rng(41), slots = [];
  for (let i = 0; i < N - 1; i++) { const a = i / (N - 1) * PI * 2, y = (i % 3 - 1) * 0.9; slots.push({ p: V3(cos(a) * 1.1, y, sin(a) * 0.8), r: new THREE.Euler(PI / 2 * (0.6 + 0.4 * rr()) * (i % 2 ? 1 : -1), a + PI / 2, (rr() - 0.5) * 1.2), s: 1.15 + rr() * 0.3, fall: V3(cos(a) * (3 + rr() * 2), 0.1, sin(a) * (3 + rr() * 2)) }); }
  slots.push({ p: V3(0, 1.1, 0.4), r: new THREE.Euler(0.25, 0, 0), s: 1.7, fall: V3(0.5, 0.1, 2.5), head: true });
  me.body.add(crows.im);
  const K = threadMesh([...knot(1.2, 22, 0.05, 101, [1, 1.4, 0.9]), ...knot(0.7, 10, 0.04, 102, [1.6, 0.6, 1.2])], { hot: 1.3, wobble: 0.5 }); rig.add(K.mesh); me.U.push(K.U);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff60e8').multiplyScalar(2) })); rig.add(heart);
  // the sails on its back, turning
  const back = new THREE.Group(); back.position.set(0, 0.8, -1.2); back.rotation.y = PI; rig.add(back); sails.root.scale.setScalar(0.62); back.add(sails.root);
  // the reaping arm: a long pole of threads with a blade of sickles along it (Kore reaps; so does it)
  const arm = new THREE.Group(); arm.position.set(1.2, 0.6, 0.4); rig.add(arm);
  const armT = threadMesh([{ pts: [V3(0, 0, 0), V3(0.8, -0.6, 0.6), V3(1.6, -1.6, 1.3), V3(2.0, -2.8, 1.8)], r0: 0.08, r1: 0.05, seed: 0.3, seg: 60 }, { pts: [V3(0, 0.05, 0), V3(0.7, -0.7, 0.5), V3(1.7, -1.7, 1.2), V3(2.05, -2.9, 1.7)], r0: 0.05, r1: 0.03, seed: 0.6, seg: 60 }], { hot: 1.25 }); arm.add(armT.mesh); me.U.push(armT.U);
  const blades = mk(sk.B, 6); arm.add(blades.im); const bm = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 6; i++) { const t = i / 5, p = V3(2.0 - 2.4 * t, -2.8 - 0.25 * sin(PI * t), 1.8 + 0.4 * t); q.setFromEuler(new THREE.Euler(PI / 2, 0.3 + t * 0.4, -0.4)); bm.compose(p, q, V3(3.2, 3.2, 3.2)); blades.im.setMatrixAt(i, bm); } blades.im.instanceMatrix.needsUpdate = true;
  // the millstone on a chain of threads behind it
  const drag = new THREE.Group(); drag.position.set(0, 0.75, -6.5); me.body.add(drag); mill.root.rotation.z = PI / 2; mill.root.rotation.y = PI / 2; drag.add(mill.root);
  const tether = threadMesh([{ pts: [V3(0, H - 0.6, -1.0), V3(0, 2.8, -3.0), V3(0, 1.4, -5.0), V3(0, 0.8, -6.2)], r0: 0.05, r1: 0.04, seed: 0.9, seg: 70 }, { pts: [V3(0.1, H - 0.7, -1.0), V3(0.2, 2.6, -3.2), V3(0.1, 1.3, -5.1), V3(0.05, 0.75, -6.2)], r0: 0.035, r1: 0.03, seed: 0.2, seg: 70 }], { hot: 1.15, wobble: 0.4 }); me.body.add(tether.mesh); me.U.push(tether.U);
  const legs = [];
  for (const s of [1, -1]) { const L = threadLeg(V3(s * 0.6, H - 0.9, 0), V3(s * 1.4, 0, 0.3), 0.12, s * 0.3, { hot: 1.2, strands: 7 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, s, y0: H - 0.9 }); }
  const light = new THREE.PointLight('#c050ff', 30, 22, 1.4); light.position.set(0, H, 0); me.body.add(light);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P0 = V3(), S0 = V3(), E0 = new THREE.Euler();
  const place = (fall, T) => { slots.forEach((sl, i) => { const k = sst(0.1 * (i % 5), 0.6 + 0.1 * (i % 5), fall); const wob = (1 - k) * sin(T * 1.3 + i) * 0.05;
    P0.copy(sl.p).applyEuler(rig.rotation).add(rig.position).lerp(sl.fall, k); E0.set(sl.r.x * (1 - k) + (PI / 2) * k + wob, sl.r.y + rig.rotation.y * (1 - k), sl.r.z * (1 - k)); Q.setFromEuler(E0); S0.setScalar(sl.s); M.compose(P0, Q, S0); crows.im.setMatrixAt(i, M); }); crows.im.instanceMatrix.needsUpdate = true; };
  me.info = { height: H + 2.6, tris: sc.B.meta.tris * N + sails.B.meta.tris + mill.B.meta.tris + sk.B.meta.tris * 6 + [K, armT, tether].reduce((s, T) => s + triCount(T.mesh), 0) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0), hiTris: sc.B.meta.hiTris + sails.B.meta.hiTris + mill.B.meta.hiTris + sk.B.meta.hiTris, kb: sc.kb + sails.kb + mill.kb + sk.kb, note: `${N} scarecrows share one baked scarecrow; six sickles make its blade` };
  let spin = 0;
  me.look = c => { crows.U.uCurse.value = sails.U.uCurse.value = mill.U.uCurse.value = blades.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; K.mesh.visible = heart.visible = armT.mesh.visible = tether.mesh.visible = c; light.color.set(c ? '#c050ff' : '#ffc070'); light.intensity = c ? 30 : 4;
    if (!c) { place(1, 0); rig.position.set(0, 0.6, 0); rig.rotation.set(-PI / 2 * 0.9, 0.3, 0); arm.visible = false; } else { rig.position.set(0, H, 0); rig.rotation.set(0, 0, 0); arm.visible = true; } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let bob = sin(T * 0.6) * 0.1, lean = 0, yaw = 0, reach = 0, f = m === 'run' ? 1.4 : 0.7, step = 0, sailK = 0.3, ringK = 0;
    if (m === 'walk' || m === 'run') { step = 1; bob = abs(sin(T * f * PI)) * 0.3; lean = 0.12; sailK = 0.6; }
    if (m === 'attack') { const c = env(t, 0, 0.35, 0.45, 0.55), s = env(t, 0.45, 0.65, 0.85, 1.2); reach = -0.5 * c + 1.2 * s; lean = 0.2 * s; yaw = -0.4 * c + 0.6 * s; }
    if (m === 'reap') { const k = env(t, 0.1, 0.5, 2.2, 2.8); yaw = sst(0.4, 2.2, t) * PI * 2; reach = 0.9 * k; sailK = 3 * k; ringK = sst(0.6, 2.4, t); }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); lean = -0.15 * k; bob -= 0.2 * k; }
    spin += dt * sailK; back.rotation.z = spin;
    if (m === 'cutloose') { const fall = sst(0.3, 1.8, t); place(fall, T); rig.position.set(0, H * (1 - fall) + 0.6 * fall, 0); rig.rotation.set(-PI / 2 * 0.9 * fall, 0.3 * fall, 0); arm.visible = t < 1.0;
      for (const U of [crows.U, sails.U, mill.U, blades.U]) { U.uCurse.value = 1 - sst(0.8, 2.2, t); U.uFree.value = env(t, 1.6, 2.0, 2.4, 3.2); } heart.scale.setScalar(Math.max(0.01, 1 - sst(0.2, 0.8, t))); me.cutFx(t, V3(0, H, 0)); light.color.lerpColors(new THREE.Color('#c050ff'), new THREE.Color('#ffc070'), sst(0.8, 2.2, t)); }
    else { rig.position.set(0, H + bob, 0); rig.rotation.set(lean, yaw, 0); place(0, T); heart.scale.setScalar(0.9 + 0.2 * sin(T * 4)); }
    me.ring.set(ringK > 0 && ringK < 1 ? ringK : 0, 14, 0.05);
    arm.rotation.set(-reach * 0.8, reach * 0.6, -reach * 0.3);
    drag.rotation.x += dt * (step ? 1.2 * f : 0); drag.position.z = -6.5 + (step ? sin(T * f * PI) * 0.1 : 0);
    legs.forEach(l => { const ph = T * f * PI + (l.s > 0 ? 0 : PI), sw2 = step ? sin(ph) * 0.35 : 0; l.piv.position.y = l.y0 + bob; l.piv.rotation.set(sw2 + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, 0); });
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Wrecklight: the lighthouse's great lens, shining violet; every seabird flies into it
export async function buildWrecklight(e, o = {}) {
  const me = shell(e, { ...o, ringR: 14, moth: 0.4 });
  const lens = await prop('lens', { glow: '#ffe2a0' }), gullD = (await PROPS5.gull()).default, gullB = await loadBaked(gullD, o.small), Y = 4.0;
  const top = new THREE.Group(); top.position.y = Y; me.body.add(top); top.add(lens.root); lens.root.position.y = -0.9;
  // the tower of threads it stands on: strands spiralling up from the rock into a cage round the lens
  const tower = []; for (let k = 0; k < 8; k++) { const pts = []; for (let i = 0; i <= 30; i++) { const tt = i / 30, a = k / 8 * PI * 2 + tt * 2.2, r = 1.6 * (1 - tt) ** 1.5 + 0.75 * tt; pts.push(V3(cos(a) * r, tt * (Y + 0.6) - 0.2, sin(a) * r)); } tower.push({ pts, r0: 0.07, r1: 0.03, seed: k * 0.11, seg: 90 }); }
  for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 20; i++) { const tt = i / 20, a = k / 6 * PI * 2 + tt * PI; pts.push(V3(cos(a) * 0.78, Y - 1.0 + tt * 2.0, sin(a) * 0.78)); } tower.push({ pts, r0: 0.03, r1: 0.02, seed: 2 + k * 0.1, seg: 50 }); }
  const Tw = threadMesh(tower, { hot: 1.25, wobble: 0.5 }); me.body.add(Tw.mesh); me.U.push(Tw.U);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#d070ff').multiplyScalar(2.2) })); top.add(heart);
  const K = threadMesh(knot(0.4, 12, 0.025, 111, [1, 1.2, 1]), { hot: 1.4 }); top.add(K.mesh); me.U.push(K.U);
  const beam = beamFx(18, 2.2, '#b040ff'); top.add(beam.grp);
  const light = new THREE.PointLight('#c050ff', 40, 26, 1.3); top.add(light);
  // the seabirds, wings open, wheeling in towards the light (one baked gull, drawn as one instanced batch)
  const gp = makeBaked(gullB, {}); gp.U.uCurse.value = 1; const NB = e.birds || 14, birds = new THREE.InstancedMesh(gullB.geo, gp.mesh.material, NB); birds.frustumCulled = false; me.body.add(birds);
  const rr = rng(77), bd = []; for (let i = 0; i < NB; i++) bd.push({ r: 4 + rr() * 6, h: Y - 1 + rr() * 3, ph: rr() * 6.28, sp: 0.4 + rr() * 0.4, dive: rr() });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P0 = V3(), S0 = V3(2.2, 2.2, 2.2), E0 = new THREE.Euler();
  me.info = { height: Y + 1.2, tris: lens.B.meta.tris + gullB.meta.tris * NB + [Tw, K].reduce((s, T) => s + triCount(T.mesh), 0), hiTris: lens.B.meta.hiTris, kb: lens.kb, note: `${NB} seabirds share a light copy of the gull (drawn as one instanced batch)` };
  me.look = c => { lens.U.uCurse.value = c ? 1 : 0; gp.U.uCurse.value = c ? 1 : 0; heart.visible = beam.grp.visible = c; Tw.mesh.visible = K.mesh.visible = c; light.color.set(c ? '#c050ff' : '#ffd890'); light.intensity = c ? 40 : 10; birds.visible = c;
    if (!c) { top.position.set(0, 0.95, 0); top.rotation.set(0, 0, 0.12); } else { top.position.set(0, Y, 0); top.rotation.set(0, 0, 0); } };
  let ang = 0;
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let speed = 0.35, narrow = 1, k = 1, pull = 0.15, tilt = 0;
    if (m === 'walk') speed = 0.7; if (m === 'run') speed = 1.4;
    if (m === 'sweep') { const s = env(t, 0.1, 0.5, 2.6, 3.3); speed = 0.35 + 3.5 * s; pull = 0.15 + 0.85 * s; k = 1 + 0.6 * s; }
    if (m === 'attack') { const c = env(t, 0, 0.3, 0.4, 0.5), s = env(t, 0.4, 0.55, 0.8, 1.15); narrow = 1 - 0.7 * s; k = 1 + 1.5 * s; tilt = -0.3 * s; speed = 0.35 * (1 - c); }
    if (m === 'flinch') { const f2 = env(t, 0, 0.06, 0.2, 0.6); k = 1 - 0.8 * f2; tilt = 0.15 * f2; }
    if (m === 'cutloose') { const d = sst(0.2, 1.4, t); k = 1 - d; pull = -1.5 * sst(0.3, 1.5, t); top.position.y = Y + (0.95 - Y) * sst(0.6, 2.0, t) ** 2; lens.U.uCurse.value = 1 - sst(0.8, 2.0, t); lens.U.uFree.value = env(t, 1.4, 1.8, 2.2, 3.0); heart.scale.setScalar(Math.max(0.01, 1 - sst(0.2, 0.8, t))); me.cutFx(t, V3(0, Y, 0)); light.color.lerpColors(new THREE.Color('#c050ff'), new THREE.Color('#ffd890'), sst(0.8, 2.0, t)); }
    else heart.scale.setScalar(0.85 + 0.25 * sin(T * 5));
    ang += dt * speed; beam.grp.rotation.set(tilt, ang, 0); beam.grp.scale.set(1, narrow, narrow); beam.U.uK.value = k; light.intensity = m === 'cutloose' ? 40 * k + 10 : 40 * k;
    bd.forEach((b, i) => { const a = b.ph + T * b.sp * (1 + pull), rIn = Math.max(0.6, b.r * (1 - pull * 0.6 * (0.5 + 0.5 * sin(T * 0.7 + b.dive * 6)))), y = b.h + sin(T * 1.1 + b.ph) * 0.4 - (m === 'cutloose' ? -6 * sst(0.3, 2.5, t) : 0);
      const R2 = m === 'cutloose' ? b.r * (1 + 3 * sst(0.3, 2.5, t)) : rIn; P0.set(cos(a) * R2, y, sin(a) * R2); E0.set(sin(T * 9 + i) * 0.15, -a + (pull > 0.5 ? -0.6 : 0), 0.4 + 0.2 * sin(T * 3 + i)); Q.setFromEuler(E0); M.compose(P0, Q, S0); birds.setMatrixAt(i, M); });
    birds.instanceMatrix.needsUpdate = true;
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ a swarm of harvest mice: many mice from one baked mouse, swirling
export async function buildSwarm(e, o = {}) {
  const src = (await import('../catalog.js')).byKey[e.of], data = (await PROPS5.mouse()).default, B = await loadBaked(data, o.small), kb = Math.round(JSON.stringify(data).length / 1024); // the light copy of the mouse
  const N = e.count || 7, rr = rng(e.seed || 17), root = new THREE.Group(), mice = [];
  for (let i = 0; i < N; i++) { const b = makeBeastNow({ ...src, P: { ...src.P, seed: rr() * 100 } }, B, o, kb), a = rr() * PI * 2, r = 0.04 + rr() * 0.12; b.root.position.set(cos(a) * r, 0, sin(a) * r); b.root.rotation.y = rr() * PI * 2; root.add(b.root); mice.push({ b, a, r, lag: rr() * 0.35, sp: 0.85 + rr() * 0.3, pend: null }); }
  const me = { root, key: e.key, cursed: true, move: 'idle', t: 0, info: { height: mice[0].b.info.height, tris: mice[0].b.info.tris * N, hiTris: mice[0].b.info.hiTris, kb, note: `${N} mice share one light copy of the harvest mouse` },
    setLook(c) { me.cursed = c; for (const q of mice) q.b.setLook(c); },
    play(m) { me.move = m; me.t = 0; for (const q of mice) q.pend = { m, at: q.lag }; },
    update(dt) { me.t += dt; const run = me.move === 'run' ? 1.6 : me.move === 'walk' ? 0.6 : 0;
      for (const q of mice) { if (q.pend && me.t >= q.pend.at) { q.b.play(q.pend.m); q.pend = null; }
        if (run) { q.a += dt * run * q.sp / Math.max(0.05, q.r); q.b.root.position.set(cos(q.a) * q.r, 0, sin(q.a) * q.r); q.b.root.rotation.y = -q.a; }
        q.b.update(dt * q.sp); } },
  };
  return me;
}
