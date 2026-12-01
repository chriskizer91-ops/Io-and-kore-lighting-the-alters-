// The Gnaw of the Heartisle (slip heartisle, November 30, 2026): the Gnaw's Cold Heart (Chris's name), the first and
// greatest of them, coiled round the Heartfire's root under Hearthstone Keep and gnawing at it. It wears no stolen
// thing: it is trying to wear the world's own fire. In the manner of common/gnaw.js and common/gnaw5.js (whose small
// private helpers are copied below, as gnaw5.js copies them: the threads, their material and the moth are the same).
// It answers the same calls as every creature: root, play(move), update(dt), setLook(gnaw?), info.
// Fought like the False Moon (Chris, Nov 30): three parts. Its outer coils (blades: me.parts.coils), the spokes that tie
// the coils to its heart (spells: me.parts.spokes), and the cold heart itself (a great ritual: me.parts.heart); each
// part can be cut away on its own: me.cut('coils' | 'spokes' | 'heart').
// Moves: idle (the coils creep round the root, the heart beats slow), gnaw (it bites: the root's fire dims where it bites),
// constrict (the coils draw in; the whole root dims), attack (a coil lashes out), flinch, door (the ending: a door of
// threads opens behind it and it pulls itself through, unwinding off the root), cutloose (the threads fall back into
// the cold; the root's fire blazes up gold).
// Also: the Hearth Swan as Io's spirit (buildHearthSpirit): it carries both witches and heals them while it flies.
import * as THREE from 'three';
import { loadBaked, makeBaked, CLOCK } from '../common/runtime.js';
import { threadMaterial, tubes, rng } from '../common/threads.js';
import { ONE } from '../common/gnaw.js';
export const ONE11 = { ...ONE, gnaw: 3.2, constrict: 3.6, door: 6.0, attack: 1.6 };
const triCount = m => m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const env = (t, a, b, c, d) => sst(a, b, t) * (1 - sst(c, d, t));
const { sin, cos, PI, abs, max, min } = Math;

// a pale moth (as gnaw5.js): the light a Gnaw had gnawed, rising toward the moon when it is cut loose
function paleMoth(size = 0.15) {
  size *= 0.4;
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d0').multiplyScalar(1.1), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const wing = new THREE.CircleGeometry(size, 12, -PI / 2, PI); wing.scale(1, 0.6, 1); wing.translate(size * 0.05, 0, 0);
  const L = new THREE.Mesh(wing, m), R = new THREE.Mesh(wing, m); R.scale.x = -1; g.add(L, R);
  g.visible = false;
  return { g, set(t, from) { g.visible = t > 0 && t < 1; const k = sst(0, 1, t); g.position.set(from.x + sin(t * 9) * size * 4, from.y + k * size * 90, from.z + cos(t * 7) * size * 4); const f = sin(t * 60) * 0.9; L.rotation.y = f; R.rotation.y = -f; } };
}
function ringFx(color = '#c040ff') {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), m); r.rotation.x = -PI / 2; r.visible = false;
  return { mesh: r, mat: m, set(t, R, y = 0.02) { r.visible = t > 0 && t < 1; r.scale.setScalar(0.05 + t * R); r.position.y = y; m.opacity = (1 - t) * 0.9; } };
}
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
function shell(e, o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const me = { root, body, key: e.key, move: 'idle', t: 0, cursed: true, U: [], moth: paleMoth(o.moth || 0.12), ring: ringFx('#ffd890'), info: {} };
  root.add(me.moth.g, me.ring.mesh);
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); };
  me.setLook = (c, keepMove) => { me.cursed = c; for (const U of me.U) { U.uFade.value = c ? 0 : 1; U.uCut.value = 0; } if (me.look) me.look(c); if (!keepMove && !c) me.move = 'idle'; };
  me.oneShot = () => ONE11[me.move];
  me.tick = (dt) => { me.t += dt; const d = ONE11[me.move]; if (d && me.t > d) { if (me.move === 'cutloose' || me.move === 'door') { me.setLook(false); me.move = 'idle'; me.t = 0; return 'cutloose'; } me.move = 'idle'; me.t = 0; } return null; };
  return me;
}

// ------------------------------------------------------------------ the Gnaw's Cold Heart
export async function buildColdHeart(e, o = {}) {
  const me = shell(e, { ...o, moth: 0.6 });
  const RS = e.rootScale || 3.0;                                   // the Heartfire's root, at the size it stands under the keep
  const data = (await import('./heartroot.data.js')).default, B = await loadBaked(data, o.small), rootP = makeBaked(B, { glow: '#ff9a3a' });
  rootP.root.scale.setScalar(RS); me.body.add(rootP.root); rootP.U.uCurse.value = 0;
  const H = 4.6 * RS, axis = y => V3(0.15 * RS * sin(y * 0.11), y, 0.1 * RS * cos(y * 0.13));   // the root's own line, roughly
  // the coils: one great body of threads wound three times round the root, like a serpent: thin at its tail (down at the
  // root's foot, where it dives into the ground), swelling as it climbs, its head (the jaws) clamped on the root up under
  // the rock. Seven strands twisted round each other make the body, and a few loose strands hang off it.
  const R0 = 1.15 * RS, turns = 3.1, y0 = 0.35 * RS, y1 = H - 1.3 * RS;
  const spine = u => { const y = y0 + u * (y1 - y0), a = u * turns * PI * 2 + 0.4, r = R0 * (1.08 + 0.22 * sin(u * PI)) + 0.08 * RS * sin(u * 13); return { c: axis(y).add(V3(cos(a) * r, 0, sin(a) * r)), n: V3(cos(a), 0, sin(a)), a }; };
  const girth = u => RS * (0.07 + 0.27 * sst(0, 0.8, u)) * (1 - 0.45 * sst(0.93, 1, u));
  const coils = [];
  for (let j = 0; j < 7; j++) { const pts = [], ph = j / 7 * PI * 2, k = j === 0 ? 0 : 1;
    for (let i = 0; i <= 220; i++) { const u = i / 220, S = spine(u), b = girth(u) * k, tw = ph + u * 26;
      pts.push(S.c.clone().addScaledVector(S.n, cos(tw) * b).add(V3(0, sin(tw) * b, 0))); }
    coils.push({ pts, r0: (j === 0 ? 0.05 : 0.025) * RS, r1: (j === 0 ? 0.16 : 0.085) * RS, seed: 0.1 + j * 0.13, seg: 700 }); }
  const rl = rng(41);
  for (let j = 0; j < 7; j++) { const u = 0.2 + 0.7 * rl(), S = spine(u), L = (0.6 + 1.2 * rl()) * RS, p0 = S.c.clone().addScaledVector(S.n, girth(u) * 0.8), pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(p0.clone().addScaledVector(S.n, 0.35 * RS * t).add(V3(0.15 * RS * sin(t * 5 + j), -L * t * t, 0.15 * RS * cos(t * 4 + j)))); }
    coils.push({ pts, r0: 0.03 * RS, r1: 0.008 * RS, seed: 0.6 + j * 0.07, seg: 30 }); }
  const Co = threadMesh(coils, { hot: 1.2, wobble: 0.35 }); me.body.add(Co.mesh); me.U.push(Co.U);
  // its jaws: two knots at the head of the coil, clamped on the root where it is gnawed
  const head = spine(1), jawAt = head.c.clone().addScaledVector(head.n, -0.25 * RS), jaws = new THREE.Group(); jaws.position.copy(jawAt); me.body.add(jaws);
  const J = threadMesh([...knot(0.5 * RS, 10, 0.045 * RS, 201, [1, 0.6, 1.3]), ...knot(0.32 * RS, 8, 0.035 * RS, 202, [1.4, 0.5, 0.9])], { hot: 1.5 }); jaws.add(J.mesh); me.U.push(J.U);
  // the heart hangs in the coils on the near side, low (where the witches can reach it), the spokes running in to it
  const hd = V3(-0.62, 0, 0.78).normalize(), heartAt = axis(H * 0.36).addScaledVector(hd, R0 * 1.75), spokes = [], rr = rng(77);
  for (let k = 0; k < 16; k++) { const S = spine(0.1 + 0.85 * (k / 15)), p = S.c.clone();
    const mid = p.clone().lerp(heartAt, 0.5).add(V3((rr() - 0.5) * RS, (rr() - 0.5) * RS * 0.6, (rr() - 0.5) * RS)); spokes.push({ pts: [p, mid, heartAt.clone()], r0: 0.045 * RS, r1: 0.025 * RS, seed: 0.3 + k * 0.11, seg: 40 }); }
  const Sp = threadMesh(spokes, { hot: 1.35, wobble: 0.7 }); me.body.add(Sp.mesh); me.U.push(Sp.U);
  // the heart: cold, not burning. A knot of threads round a white-blue core that beats slowly, shards of ice
  // standing out of it all round, and a pale violet haze
  const heart = new THREE.Group(); heart.position.copy(heartAt); me.body.add(heart);
  const HK = threadMesh(knot(0.62 * RS, 22, 0.04 * RS, 301, [1, 1.15, 1]), { hot: 1.6, cold: true }); heart.add(HK.mesh); me.U.push(HK.U);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 * RS, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bcd4ff').multiplyScalar(1.5) })); heart.add(core);
  const coreShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 * RS, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a90ff'), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); heart.add(coreShell);
  const iceM = new THREE.MeshStandardMaterial({ color: '#cfe2ff', emissive: new THREE.Color('#6a88ff'), emissiveIntensity: 0.9, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.85, flatShading: true });
  const ice = new THREE.Group(); heart.add(ice); const ri = rng(303);
  for (let k = 0; k < 18; k++) { const L = (0.45 + 0.75 * ri()) * RS, g = new THREE.ConeGeometry((0.05 + 0.05 * ri()) * RS, L, 5); g.translate(0, L / 2 + 0.25 * RS, 0);
    const m = new THREE.Mesh(g, iceM), d = V3(ri() - 0.5, ri() - 0.5, ri() - 0.5).normalize(); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d); ice.add(m); }
  // frost motes drifting off it, and the light: the root's warm fire against the heart's cold
  const N = 160, mg = new THREE.BufferGeometry(), mp = new Float32Array(N * 3); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#d8e4ff', size: 0.08 * RS, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; me.body.add(motes);
  const fire = new THREE.PointLight('#ff8a3a', 60, 9 * RS, 1.4); fire.position.set(0, H * 0.45, 0); me.body.add(fire);
  const cold = new THREE.PointLight('#9a8aff', 40, 6 * RS, 1.4); cold.position.copy(heartAt); me.body.add(cold);
  // the door of the ending: a ring of threads standing on edge behind the heart, dark inside, opening only for 'door'
  const door = new THREE.Group(); door.position.copy(heartAt).addScaledVector(hd, 1.9 * RS).add(V3(0, -1.0 * RS, 0)); door.rotation.y = Math.atan2(hd.x, hd.z); me.body.add(door);
  const ringLines = []; for (let s = 0; s < 6; s++) { const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 2, r = 1.0 * RS + 0.08 * RS * sin(a * 7 + s); pts.push(V3(cos(a) * r * 0.75, sin(a) * r + 1.0 * RS, 0.03 * RS * sin(a * 5 + s))); } ringLines.push({ pts, r0: 0.05 * RS, r1: 0.05 * RS, seed: 0.5 + s * 0.1, seg: 120, closed: true }); }
  const DR = threadMesh(ringLines, { hot: 1.7 }); door.add(DR.mesh); me.U.push(DR.U);
  const voidM = new THREE.Mesh(new THREE.CircleGeometry(0.98 * RS, 48), new THREE.MeshBasicMaterial({ color: '#030106', transparent: true, opacity: 0.95, side: THREE.DoubleSide })); voidM.scale.set(0.75, 1, 1); voidM.position.y = 1.0 * RS; door.add(voidM);
  door.scale.setScalar(0.001); door.visible = false;
  me.parts = { coils: Co.mesh, spokes: Sp.mesh, heart, jaws };
  me.cut = name => { const p = me.parts[name]; if (p) p.visible = false; if (name === 'coils') jaws.visible = false; };
  me.info = { height: H + 0.6 * RS, tris: B.meta.tris + [Co, J, Sp, HK, DR].reduce((s, T) => s + triCount(T.mesh), 0) + triCount(core) + triCount(coreShell) + ice.children.reduce((s, m) => s + triCount(m), 0), hiTris: B.meta.hiTris, kb: Math.round(JSON.stringify(data).length / 1024),
    note: 'the Heartfire\'s root baked from ' + (B.meta.hiTris / 1e6).toFixed(1) + ' million triangles; the Cold Heart threads in code' };
  const glow = k => rootP.U.uGlow.value.set(k > 1 ? '#ffd070' : '#ff8a3a').multiplyScalar(k);   // the fire in the root's cracks: dimmed while it is gnawed, gold when it is free
  me.look = c => { for (const k of ['coils', 'spokes', 'heart', 'jaws']) me.parts[k].visible = c; motes.visible = c; cold.intensity = c ? 40 : 0; glow(c ? 1 : 2.2); fire.intensity = c ? 60 : 160; fire.color.set(c ? '#ff8a3a' : '#ffc060'); door.visible = false; };
  const base = { coils: Co.mesh.position.clone() }; void base;
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed && m !== 'cutloose') { glow(2.1 + 0.25 * sin(T * 1.3)); return ev; }
    let squeeze = 0, bite = 0, lash = 0, recoil = 0, through = 0;
    if (m === 'gnaw') bite = env(t, 0.2, 0.6, 2.4, 3.0) * (0.6 + 0.4 * sin(t * 7));
    if (m === 'constrict') squeeze = env(t, 0.2, 1.4, 2.6, 3.4);
    if (m === 'attack') lash = env(t, 0.1, 0.45, 0.7, 1.4);
    if (m === 'flinch') recoil = env(t, 0, 0.06, 0.2, 0.6);
    if (m === 'door') through = sst(0.6, 5.4, t);
    // the coils creep round the root (the whole rope turns slowly), squeezing in; the root's fire dims where it bites
    Co.mesh.rotation.y = T * 0.05 + squeeze * 0.15; Co.mesh.scale.set(1 - 0.12 * squeeze + 0.05 * recoil, 1, 1 - 0.12 * squeeze + 0.05 * recoil);
    jaws.position.copy(jawAt).add(V3(-0.4 * RS * bite, 0.1 * RS * sin(t * 7) * bite, 0)); jaws.rotation.set(0.3 * sin(T * 0.8) + 0.4 * bite, T * 0.2, 0.2 * bite);
    Sp.mesh.position.x = lash * 0.8 * RS * sin(t * 12); Sp.U.uFlash && (Sp.U.uFlash.value = lash * 0.8);
    const beat = 0.5 + 0.5 * sin(T * 1.6) ** 8; core.scale.setScalar(0.9 + 0.18 * beat - 0.2 * recoil); coreShell.scale.setScalar(1 + 0.12 * beat); cold.intensity = 40 + 30 * beat;
    const dim = 1 - 0.55 * squeeze - 0.35 * bite; fire.intensity = 60 * dim * (0.92 + 0.08 * sin(T * 9)); glow(0.95 * dim + 0.05 * sin(T * 9)); ice.rotation.y = T * 0.1;
    // frost motes off the heart
    for (let i = 0; i < N; i++) { const ph = ((T * 0.12 + i * 0.618) % 1), a = i * 2.4 + T * 0.3, r = (0.5 + ph * 2.2) * RS; mp[i * 3] = heartAt.x + cos(a) * r * 0.7; mp[i * 3 + 1] = heartAt.y + (ph - 0.3) * 2.2 * RS; mp[i * 3 + 2] = heartAt.z + sin(a) * r * 0.7; }
    mg.attributes.position.needsUpdate = true;
    // the ending: the door opens, the Cold Heart unwinds off the root and pulls itself through, the door shuts
    if (m === 'door') {
      door.visible = true; door.scale.setScalar(Math.max(0.001, env(t, 0.2, 1.2, 4.8, 5.8)));
      const pull = through; heart.position.copy(heartAt).lerp(door.position.clone().add(V3(0, 1.0 * RS, 0)), pull); heart.scale.setScalar(1 - 0.85 * sst(0.6, 1, pull));
      Co.mesh.scale.y = 1 - 0.8 * pull; Co.mesh.position.y = H * 0.4 * pull; Sp.mesh.scale.setScalar(1 - pull); jaws.scale.setScalar(1 - pull);
      for (const U of [Co.U, Sp.U, J.U]) U.uFade.value = sst(0.5, 1.0, pull);
      fire.intensity = 60 + 140 * sst(0.7, 1.0, pull); glow(1 + 1.2 * sst(0.7, 1.0, pull));
    } else { heart.position.copy(heartAt); heart.scale.setScalar(1); Co.mesh.position.copy(base.coils); Sp.mesh.scale.setScalar(1); jaws.scale.setScalar(1); }
    if (m === 'cutloose') {
      for (const U of me.U) { U.uCut.value = sst(0.1, 1.6, t); U.uFade.value = sst(1.2, 2.6, t); U.uFlash.value = env(t, 0, 0.05, 0.1, 0.5) * 1.5; }
      heart.scale.setScalar(1 - sst(0.4, 1.4, t)); core.material.color.set('#cfe0ff').multiplyScalar(1.6 * (1 - sst(0.4, 1.4, t)));
      me.moth.set(sst(1.0, 3.3, t), heartAt); me.ring.set(sst(0.2, 1.6, t), 4 * RS); fire.intensity = 60 + 120 * sst(0.8, 2.4, t); glow(1 + 1.2 * sst(1.0, 2.6, t));
    }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Hearth Swan freed: Io's last spirit
// The freed swan, lit from within (the creatures8 session's spirit, gnaw8.js buildSpirit), and what it does when called:
// it comes down low and broad, both witches on its back, and heals them as it flies: gold-green motes fall from its wings.
export async function buildHearthSpirit(e, o = {}) {
  const { buildSpirit } = await import('../common/gnaw8.js');
  const me = await buildSpirit({ ...e, does: null }, o);
  const H = me.info.height || 6, N = 140, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const heal = new THREE.Points(g, new THREE.PointsMaterial({ color: '#c8ffb0', size: H * 0.03, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })); heal.frustumCulled = false; me.root.add(heal);
  const base = me.update;
  me.update = dt => {
    const r = base(dt), T = CLOCK.value, on = me.move === 'spirit' ? env(me.t, 0.4, 1.0, 3.0, 3.6) : 0.15;
    for (let i = 0; i < N; i++) { const ph = ((T * 0.5 + i * 0.618) % 1), side = i % 2 ? 1 : -1, x = side * (0.2 + 1.8 * ((i * 0.37) % 1)) * H * 0.35; p[i * 3] = x; p[i * 3 + 1] = H * (0.55 - ph * 0.6); p[i * 3 + 2] = ((i * 0.71) % 1 - 0.5) * H * 0.4; }
    g.attributes.position.needsUpdate = true; heal.material.opacity = 0.9 * on; heal.visible = on > 0.02;
    return r;
  };
  // the seats: where the game sets Io and Kore on its back while it carries them (two points on the root, Io in front)
  const seatH = H * 0.5; me.seats = [new THREE.Object3D(), new THREE.Object3D()]; me.seats[0].position.set(0, seatH, H * 0.08); me.seats[1].position.set(0, seatH * 0.97, -H * 0.12); me.root.add(...me.seats);
  me.info.note = 'the Hearth Swan freed, lit from within; called, it carries both witches low over the ground and heals them as it flies';
  return me;
}
