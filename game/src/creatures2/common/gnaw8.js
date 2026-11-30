// The Gnaw of Frostcrown Peaks, the Red Mesas and the Glass Desert (slip creatures8), and Io's spirits of their great
// beasts. Knots of violet and magenta threads round things stolen from this world; cut loose, the thing drops, ordinary,
// and a pale moth rises. Every one answers the same calls as a beast: root, play(move), update(dt), setLook(gnaw?), info.
//   snarls (two per place), the rime wraith (a white Blight Wraith), the Rime Orrery (Frostcrown);
//   the mirror husk, the Third Sun (the Red Mesas); the hourglass husk, the Hourglass (the Glass Desert);
//   the spirits: the Hoarmantle, Old Shellback, Old Sounding, freed, glowing, doing what Io calls them for.
// The shell, knots, legs, moth and ring are copies of common/gnaw.js's own (kept there unchanged), so that file stays the
// creatures session's; the rime wraith's shape is a copy of game/src/entity.js's Blight Wraith (unchanged there).
import * as THREE from 'three';
import { loadBaked, makeBaked, CLOCK } from './runtime.js';
import { threadMaterial, tubes, rng } from './threads.js';
import { makeBeast } from './beast.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const env = (t, a, b, c, d) => sst(a, b, t) * (1 - sst(c, d, t));
const { sin, cos, PI, abs, max, min, floor } = Math;
export const ONE8 = { attack: 1.2, flinch: 0.7, cutloose: 3.4, rise: 3.0, turn: 3.4, freeze: 2.8, flash: 1.6, gnaw: 3.2, spirit: 3.6 };

const PROPS8 = {
  icicle: () => import('../frostcrown/icicle.data.js'), frozenbell: () => import('../frostcrown/frozenbell.data.js'), orrery: () => import('../frostcrown/orrery.data.js'),
  pot: () => import('../mesas/pot.data.js'), jar: () => import('../mesas/jar.data.js'), mirror: () => import('../mesas/mirror.data.js'), sundisc: () => import('../mesas/sundisc.data.js'),
  shard: () => import('../desert/shard.data.js'), bottle: () => import('../desert/bottle.data.js'), hglass: () => import('../desert/hglass.data.js'), greatglass: () => import('../desert/greatglass.data.js'),
};
async function prop(key, o = {}) { const data = (await PROPS8[key]()).default, B = await loadBaked(data, o.small); const p = makeBaked(B, { glow: o.glow || '#ffd27a' }); p.kb = Math.round(JSON.stringify(data).length / 1024); p.B = B; return p; }
const triCount = m => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

// ---------------------------------------------------------------- copies of common/gnaw.js's pieces
function paleMoth(size = 0.15) {
  size *= 0.4;
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d0').multiplyScalar(1.1), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const wing = new THREE.CircleGeometry(size, 12, -PI / 2, PI); wing.scale(1, 0.6, 1); wing.translate(size * 0.05, 0, 0);
  const L = new THREE.Mesh(wing, m), R = new THREE.Mesh(wing, m); R.scale.x = -1; g.add(L, R);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(size * 0.25, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe8b0').multiplyScalar(1.6), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(glow);
  g.visible = false;
  return { g, set(t, from) { g.visible = t > 0 && t < 1; const k = sst(0, 1, t); g.position.set(from.x + sin(t * 9) * size * 4, from.y + k * size * 90, from.z + cos(t * 7) * size * 4); const f = sin(t * 60) * 0.9; L.rotation.y = f; R.rotation.y = -f; m.opacity = 1 - sst(0.7, 1, t); glow.material.opacity = 0.6 * (1 - sst(0.7, 1, t)); } };
}
function ringFx(color = '#c040ff') {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const r = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 96), m); r.rotation.x = -PI / 2; r.visible = false;
  return { mesh: r, mat: m, set(t, R, y = 0.02) { r.visible = t > 0 && t < 1; r.scale.setScalar(0.05 + t * R); r.position.y = y; m.opacity = (1 - t) * 0.9; } };
}
function knot(R, n, r, seed, squash = [1, 1, 1], q = 3) {
  const rr = rng(seed), lines = [];
  for (let k = 0; k < n; k++) {
    const a = V3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize(), b = V3().crossVectors(a, V3(rr() - 0.5, rr() - 0.5, rr() - 0.5)).normalize(), c = V3().crossVectors(a, b), rad = R * (0.55 + 0.5 * rr()), pts = [], qq = q + floor(rr() * 3);
    for (let i = 0; i < 28; i++) { const t = i / 28 * PI * 2, w = 1 + 0.16 * sin(t * qq + k); const p = V3().addScaledVector(a, cos(t) * rad * w).addScaledVector(b, sin(t) * rad * w).addScaledVector(c, sin(t * qq) * R * 0.12); pts.push(p.multiply(V3(...squash))); }
    lines.push({ pts, r0: r, r1: r, seed: rr(), closed: true, seg: 70, taper: false });
  }
  return lines;
}
function threadMesh(lines, o = {}) { const { mat, U } = threadMaterial(o); const m = new THREE.Mesh(tubes(lines, o.radial || 6), mat); m.frustumCulled = false; return { mesh: m, U }; }
function threadLeg(hip, foot, r, seed, o = {}) {
  const piv = new THREE.Group(); piv.position.copy(hip);
  const d = foot.clone().sub(hip), mid = hip.clone().lerp(foot, 0.45).add(V3(d.x * 0.25, abs(d.y) * 0.35, d.z * 0.25)).sub(hip);
  const pts = [V3(0, 0, 0), mid, d.clone().multiplyScalar(0.8).add(V3(0, abs(d.y) * 0.08, 0)), d];
  const lines = [{ pts, r0: r, r1: r * 0.3, seed, seg: 30 }];
  for (let k = 0; k < (o.strands ?? 2); k++) lines.push({ pts: pts.map((p, i) => p.clone().add(V3(sin(i * 2 + k * 3) * r * 2, cos(i * 3 + k) * r * 1.5, sin(i + k * 5) * r * 2))), r0: r * 0.45, r1: r * 0.15, seed: seed + k * 0.3, seg: 30 });
  const T = threadMesh(lines, o); piv.add(T.mesh);
  return { piv, U: T.U };
}
function shell(e, o) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const me = { root, body, key: e.key, move: 'idle', t: 0, cursed: true, U: [], moth: paleMoth(o.moth || 0.12), ring: ringFx('#ffd890'), info: {} };
  root.add(me.moth.g, me.ring.mesh);
  me.play = m => { me.move = m; me.t = 0; if (m === 'cutloose') me.setLook(true, true); };
  me.setLook = (c, keepMove) => { me.cursed = c; for (const U of me.U) { U.uFade.value = c ? 0 : 1; U.uCut.value = 0; } if (me.look) me.look(c); if (!keepMove && !c) me.move = 'idle'; };
  me.tick = (dt) => { me.t += dt; const d = ONE8[me.move]; if (d && me.t > d) { if (me.move === 'cutloose') { me.setLook(false); me.move = 'idle'; me.t = 0; return 'cutloose'; } me.move = 'idle'; me.t = 0; } return null; };
  me.cutFx = (t, from) => {
    for (const U of me.U) { U.uCut.value = sst(0.1, 1.6, t) * (o.cutK ?? 1); U.uFade.value = sst(1.2, 2.6, t); U.uFlash.value = env(t, 0, 0.05, 0.1, 0.5) * 1.5; }
    me.moth.set(sst(1.0, 3.3, t), from); me.ring.set(sst(0.2, 1.6, t), (o.ringR || 3));
  };
  return me;
}
// ---------------------------------------------------------------- motes: snow, sand, ice, light (a pool of soft points)
let DOT = null;
function dotTex() { if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (DOT = new THREE.CanvasTexture(c)); }
// f(i, t, out) writes the position of mote i at time t into out (a Vector3) and returns its brightness 0..1
function motes(n, color, size, f, additive = true) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; const C = new THREE.Color(color), v = V3();
  return { pts, mat: m, color: C, update(t, k = 1) { for (let i = 0; i < n; i++) { const b = f(i, t, v) * k; pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; col[i * 3] = C.r * b; col[i * 3 + 1] = C.g * b; col[i * 3 + 2] = C.b * b; } g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; } };
}
const hash = i => { const s = sin(i * 127.1 + 311.7) * 43758.5453; return s - floor(s); };

// ------------------------------------------------------------------ snarls: two small Gnaw, each with its stolen thing
// (the creatures session's buildSnarls, with this slip's stolen things)
export async function buildSnarls8(e, o = {}) {
  const me = shell(e, o), things = [];
  const S = e.size || 0.32;
  for (let k = 0; k < 2; k++) {
    const thing = await prop(e.things[k]), g = new THREE.Group(); g.position.set(k ? -S * 1.8 : S * 1.8, 0, k ? -S * 0.6 : S * 0.6); me.body.add(g);
    const tb = thing.B.meta.box, th = tb[4] - tb[1], ts = (e.thingScale || [1, 1])[k] * 1.4;
    const T = threadMesh(knot(S * 0.62, 6, S * 0.014, 11 + k * 7, [1, 0.9, 1]), { hot: 1.3 }); me.U.push(T.U);
    const knotG = new THREE.Group(); knotG.add(T.mesh); knotG.position.y = S * 0.75; g.add(knotG);
    const core = new THREE.Mesh(new THREE.SphereGeometry(S * 0.1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff70f0').multiplyScalar(2.2) })); core.position.set(0, S * 0.12, -S * 0.32); knotG.add(core);
    thing.root.scale.setScalar(ts); thing.root.position.set(0, -th * ts * 0.5 - tb[1] * ts, 0); knotG.add(thing.root);
    const legs = [];
    for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2 + 0.3, L = threadLeg(V3(cos(a) * S * 0.25, S * 0.65, sin(a) * S * 0.25), V3(cos(a) * S * 1.15, 0, sin(a) * S * 1.15), S * 0.03, j * 0.17 + k, { hot: 1.2, strands: 1 }); g.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
    const ends = []; const rr = rng(5 + k); for (let j = 0; j < 6; j++) { const a = rr() * 6.28; ends.push({ pts: [V3(cos(a) * S * 0.2, S * 0.2, sin(a) * S * 0.2), V3(cos(a) * S * 0.4, S * 0.55, sin(a) * S * 0.4), V3(cos(a + 0.6) * S * 0.35, S * (0.85 + rr() * 0.4), sin(a + 0.6) * S * 0.35)], r0: S * 0.016, r1: S * 0.003, seed: rr(), seg: 18 }); }
    const E = threadMesh(ends, { hot: 1.1 }); knotG.add(E.mesh); me.U.push(E.U);
    things.push({ g, knotG, thing, legs, core, th: th * ts, rest: thing.root.position.clone(), lie: e.lie ? e.lie[k] : 0.95 });
    me.info.kb = (me.info.kb || 0) + thing.kb;
    me.info.tris = (me.info.tris || 0) + thing.B.meta.tris + triCount(T.mesh) + triCount(E.mesh) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0);
    me.info.hiTris = (me.info.hiTris || 0) + thing.B.meta.hiTris;
  }
  me.info.height = S * 1.6;
  me.look = c => { for (const s of things) { s.core.visible = c; s.thing.U.uCurse.value = c ? 1 : 0; for (const l of s.legs) l.piv.visible = c; if (!c) { s.thing.root.position.set(0, -s.knotG.position.y + s.th * 0.05, 0); s.thing.root.rotation.set(PI / 2 * s.lie, 0, 0.3); } else { s.thing.root.position.copy(s.rest); s.thing.root.rotation.set(0, 0, 0); } } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move;
    things.forEach((s, k) => {
      const ph = CLOCK.value * (m === 'run' ? 14 : m === 'walk' ? 7 : 2) + k * 2;
      if (!me.cursed) { s.thing.U.uFree.value = max(0, s.thing.U.uFree.value - dt); return; }
      let bob = sin(CLOCK.value * 3 + k) * S * 0.04, lean = 0, jump = 0, squash = 1;
      if (m === 'walk' || m === 'run') bob = abs(sin(ph)) * S * (m === 'run' ? 0.12 : 0.06);
      if (m === 'attack') { const c = env(t, 0, 0.3, 0.35, 0.45), j = env(t, 0.35, 0.55, 0.7, 1.0); jump = j * S * 1.2; lean = -0.5 * c + 0.6 * j; squash = 1 - 0.25 * c; s.g.position.z = (k ? -S * 0.6 : S * 0.6) + j * S * 1.4; }
      if (m === 'flinch') { const f = env(t, 0, 0.06, 0.2, 0.6); squash = 1 - 0.3 * f; lean = -0.4 * f; }
      if (m !== 'attack') s.g.position.z += ((k ? -S * 0.6 : S * 0.6) - s.g.position.z) * min(1, dt * 6);
      s.knotG.position.y = S * 0.75 + bob + jump; s.knotG.rotation.x = lean; s.knotG.rotation.y += dt * (m === 'run' ? 3 : 0.7); s.knotG.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      s.core.scale.setScalar(0.85 + 0.25 * sin(CLOCK.value * 6 + k));
      s.legs.forEach((l, j) => { const stp = (m === 'walk' || m === 'run') ? sin(ph + (j % 2) * PI) : 0; l.piv.rotation.set(stp * 0.25 * cos(l.a), 0, stp * 0.25 * sin(l.a)); l.piv.position.y = S * 0.65 + bob * 0.6 + jump; });
      if (m === 'cutloose') {
        const fall = sst(0.3, 0.9, t); s.thing.U.uCurse.value = 1 - sst(0.3, 1.2, t); s.thing.U.uFree.value = env(t, 0.8, 1.2, 1.6, 2.6);
        s.thing.root.position.y = s.rest.y + (-s.knotG.position.y - s.rest.y + s.th * 0.05) * fall * fall; s.thing.root.rotation.x = PI / 2 * s.lie * sst(0.7, 1.1, t); s.core.visible = t < 0.6;
        for (const l of s.legs) l.piv.rotation.z += sst(0.2, 1.2, t) * 0.9 * (l.a > PI ? 1 : -1);
      }
    });
    if (m === 'cutloose') me.cutFx(t, V3(0, S, 0)); else me.moth.set(0, V3());
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the rime wraith: the Blight Wraith's shape in frost
// (game/src/entity.js's buildWraith, copied and recoloured: a body of rime with violet veins, a crown of ice shards)
const tubeT = (pts, r0, r1, tub = 40, rad = 12) => {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, tub, 1, rad, false), p = g.attributes.position, v = V3();
  for (let i = 0; i <= tub; i++) { const cp = c.getPointAt(i / tub), r = r0 + (r1 - r0) * (i / tub); for (let j = 0; j <= rad; j++) { const id = i * (rad + 1) + j; v.fromBufferAttribute(p, id).sub(cp).multiplyScalar(r).add(cp); p.setXYZ(id, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
};
function rimeMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: CLOCK, uHit: { value: 0 }, uFade: { value: 0 }, uCurse: { value: 1 } },
    vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec3 p=position; p+=normal*0.04*sin(uTime*1.6+position.y*3.+position.x*5.); vP=p; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(p,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime,uHit,uFade,uCurse; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      float h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
        float n=n3(vP*2.2+vec3(0.,-uTime*0.4,0.))*0.6+n3(vP*6.+uTime*0.2)*0.4, frost=n3(vP*14.);
        float vein=smoothstep(0.045,0.,abs(n-0.5))*(0.6+0.4*sin(uTime*3.+vP.y*4.));
        vec3 c=mix(vec3(0.55,0.66,0.78),vec3(0.86,0.92,0.98),n)*0.55 + vec3(0.9,0.95,1.0)*smoothstep(0.6,0.9,frost)*0.25;
        c+=vec3(0.85,0.2,1.0)*vein*1.2*uCurse+fr*mix(vec3(0.7,0.85,1.0),vec3(0.7,0.35,1.0),uCurse)*0.8+uHit*vec3(1.,0.95,1.)*1.5;
        if(uFade>0.){ float d=n3(vP*4.); if(d<uFade) discard; c+=vec3(0.8,0.95,1.0)*smoothstep(uFade+0.08,uFade,d)*4.; }
        gl_FragColor=vec4(c,1.); }`,
  });
}
export async function buildRimeWraith(e, o = {}) {
  const me = shell(e, { ...o, ringR: 9, moth: 0.4 }), body = me.body;
  const M = rimeMat(), crystal = new THREE.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.08, metalness: 0.1, emissive: '#6a3ab0', emissiveIntensity: 0.5, flatShading: true, transparent: true, opacity: 0.85 });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e070ff').multiplyScalar(3) });
  const meshes = [];
  const add = (g, m = M, parent = body) => { const ob = new THREE.Mesh(g, m); ob.frustumCulled = false; parent.add(ob); meshes.push(ob); return ob; };
  const torso = tubeT([V3(0, 0.2, 0), V3(0.2, 1.4, -0.1), V3(-0.1, 2.6, 0.05), V3(0, 3.6, 0.1), V3(0, 4.4, 0)], 0.35, 0.9, 80, 32);
  { const p = torso.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = v.y / 4.4; const k = 1 + 0.25 * sin(t * 9) * t + 0.08 * sin(Math.atan2(v.x, v.z) * 7 + v.y * 3); v.x *= k; v.z *= k * 0.8; p.setXYZ(i, v.x, v.y, v.z); } torso.computeVertexNormals(); }
  add(torso);
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const y = 2.2 + k * 0.3, w = 0.75 + sin(k / 6 * PI) * 0.35; add(tubeT([V3(0, y, -0.45), V3(s * w, y - 0.1, -0.2), V3(s * w * 1.05, y - 0.25, 0.35), V3(s * 0.25, y - 0.4, 0.7)], 0.07, 0.025, 24, 6), crystal); }
  const head = new THREE.Group(); head.position.set(0, 4.75, 0.15); body.add(head);
  const skull = new THREE.SphereGeometry(0.55, 40, 30); { const p = skull.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.z *= 1.35; if (v.z > 0) v.y *= 1 - v.z * 0.6; if (v.y < 0) { v.x *= 0.75; v.z += -v.y * 0.6; } p.setXYZ(i, v.x, v.y, v.z); } skull.computeVertexNormals(); }
  add(skull, M, head);
  const eyes = []; [[0, 0.12, 0.62, 0.11], [-0.2, 0.02, 0.55, 0.07], [0.2, 0.02, 0.55, 0.07], [-0.32, 0.2, 0.38, 0.05], [0.32, 0.2, 0.38, 0.05], [-0.12, -0.15, 0.58, 0.045], [0.14, -0.14, 0.58, 0.045]].forEach(([x, y, z, r]) => { const ey = add(new THREE.SphereGeometry(r, 16, 12), eyeM, head); ey.position.set(x, y, z); eyes.push(ey); });
  // the crown: shards of clear ice (the stolen thing: the town's icicles, grown into a crown)
  const crown = new THREE.Group(); head.add(crown);
  for (let k = 0; k < 11; k++) { const a = -1.2 + k / 10 * 2.4, L = 0.8 + sin(k / 10 * PI) * 1.3; const sh = add(new THREE.OctahedronGeometry(0.14, 0), crystal, crown); sh.scale.set(1, L * 3, 1); sh.position.set(sin(a) * 0.45, 0.35 + cos(a) * 0.4 + L * 0.3, -0.15); sh.rotation.z = -a * 0.8; sh.rotation.x = -0.3; sh.userData.rest = { p: sh.position.clone(), r: sh.rotation.clone() }; }
  const halo = new THREE.Group(); halo.position.set(0, 4.9, -0.6); body.add(halo);
  for (let k = 0; k < 18; k++) { if (k % 6 === 5) continue; const a = k / 18 * PI * 2, s = add(new THREE.BoxGeometry(0.12, 0.42, 0.06), crystal, halo); s.position.set(cos(a) * 1.5, sin(a) * 1.5, 0); s.rotation.z = a; }
  const arms = [];
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 0.95, 4.0, 0.05); body.add(sh);
    add(tubeT([V3(0, 0, 0), V3(s * 0.5, -0.6, 0.2), V3(s * 0.7, -1.4, 0.3)], 0.22, 0.13, 30, 14), M, sh);
    const el = new THREE.Group(); el.position.set(s * 0.7, -1.4, 0.3); sh.add(el); add(tubeT([V3(0, 0, 0), V3(s * 0.1, -0.7, 0.4), V3(0, -1.3, 0.8)], 0.13, 0.08, 30, 12), M, el);
    const hand = new THREE.Group(); hand.position.set(0, -1.3, 0.8); el.add(hand);
    for (let f = 0; f < 5; f++) { const c = add(new THREE.ConeGeometry(0.05, 0.9, 6), crystal, hand); c.position.set((f - 2) * 0.08 * s, -0.35, 0.1); c.rotation.set(0.5 + f * 0.05, 0, (f - 2) * 0.18); }
    arms.push({ sh, el, hand, s }); }
  // its threads rooting it to the ground (the Gnaw's own, so they fall when it is cut loose)
  const roots = []; for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2, r = 2.5 + (k % 3); roots.push({ pts: [V3(0, 0.6, 0), V3(cos(a) * r * 0.4, 0.2, sin(a) * r * 0.4), V3(cos(a) * r, -0.3, sin(a) * r)], r0: 0.12, r1: 0.02, seed: k * 0.17, seg: 40 }); }
  const RT = threadMesh(roots, { hot: 1.2, wobble: 1.2 }); body.add(RT.mesh); me.U.push(RT.U);
  const stones = []; for (let k = 0; k < 8; k++) { const st = add(new THREE.DodecahedronGeometry(0.25 + (k % 3) * 0.1, 0), crystal, me.root); stones.push(st); }
  const light = new THREE.PointLight('#b070ff', 30, 30, 1.6); light.position.y = 4; me.root.add(light);
  const snow = motes(60, '#e8f4ff', 0.22, (i, t, v) => { const a = hash(i) * 6.28 + t * (0.4 + hash(i + 9) * 0.6), r = 1.5 + hash(i + 3) * 3.5, y = ((hash(i + 5) * 7 - t * (0.5 + hash(i + 7))) % 7 + 7) % 7; v.set(cos(a) * r, y, sin(a) * r); return 0.5 + 0.5 * sin(t * 3 + i); }, true); me.root.add(snow.pts);
  body.scale.setScalar(1.2); body.position.y = 0;
  me.info = { height: 6.6, tris: meshes.reduce((s, m) => s + triCount(m), 0) + triCount(RT.mesh), kb: 0, note: 'the Blight Wraith\'s own shape (game/src/entity.js), built in code and recoloured in frost; its roots are the Gnaw\'s threads' };
  me.look = c => { body.visible = c; for (const s of stones) s.visible = c; snow.pts.visible = c; light.intensity = c ? 30 : 0; M.uniforms.uFade.value = c ? 0 : 1;
    // cut loose, nothing is left of it but its crown of icicles in the snow, ordinary ice again
    if (!c) { crown.parent !== me.root && (me.root.add(crown), crown.position.set(0, 0.05, 0.6), crown.rotation.set(0, 0, 0), crown.scale.setScalar(1.2)); for (const sh of crown.children) { sh.rotation.set(PI / 2 * 0.9, sh.userData.rest.r.y, sh.userData.rest.r.z * 0.4); sh.position.set(sh.userData.rest.p.x * 2.2, 0.15, sh.userData.rest.p.y * 0.3 - 0.4); } }
    else if (crown.parent !== head) { head.add(crown); crown.position.set(0, 0, 0); crown.scale.setScalar(1); crown.rotation.set(0, 0, 0); for (const sh of crown.children) { sh.position.copy(sh.userData.rest.p); sh.rotation.copy(sh.userData.rest.r); } } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let cast = 0, slam = 0, hover = 0, lean = 0, rise = 1;
    if (m === 'rise') { rise = sst(0.1, 2.6, t); }
    if (m === 'walk' || m === 'run') { hover = abs(sin(T * (m === 'run' ? 4 : 2))) * 0.2; lean = m === 'run' ? 0.15 : 0.06; }
    if (m === 'attack') { slam = env(t, 0, 0.35, 0.55, 1.1); cast = env(t, 0.45, 0.6, 0.8, 1.15); }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); lean = -0.2 * k; M.uniforms.uHit.value = k; } else M.uniforms.uHit.value = 0;
    for (const a of arms) { a.sh.rotation.x = -0.3 + sin(T * 1.3 + a.s) * 0.15 - cast * 1.3 - slam * 2.4; a.sh.rotation.z = a.s * (0.25 + sin(T * 0.9) * 0.1 + cast * 0.5); a.el.rotation.x = -0.4 - sin(T * 1.7 + a.s) * 0.2 + slam * 0.8; }
    head.rotation.x = sin(T * 0.7) * 0.08 - slam * 0.3; halo.rotation.z += dt * 0.3; body.rotation.z = sin(T * 0.8) * 0.05; body.rotation.x = lean;
    body.position.y = -6 * (1 - rise) + hover; for (const sh of stones) sh.visible = rise > 0.6;
    stones.forEach((s, k) => { const a = T * 0.6 + k / 8 * 6.28; s.position.set(cos(a) * 3.2, 3 + sin(a * 2 + k) * 1.2, sin(a) * 3.2); s.rotation.set(T + k, T * 0.7, 0); });
    light.intensity = 30 + sin(T * 3) * 6; snow.update(T, 1);
    if (m === 'cutloose') { M.uniforms.uFade.value = sst(0.2, 2.4, t); me.cutFx(t, V3(0, 5, 0)); light.intensity = 30 * (1 - sst(0.5, 2.0, t)); body.position.y = -sst(1.0, 3.0, t) * 1.5; } else M.uniforms.uFade.value = m === 'rise' ? 0.6 * (1 - sst(0, 1.2, t)) : 0;
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Rime Orrery: the observatory's orrery, rings of ice turning in the whiteout
export async function buildRimeOrrery(e, o = {}) {
  const me = shell(e, { ...o, ringR: 16, moth: 0.45 });
  const orr = await prop('orrery'), Y = 6.0;
  const rig = new THREE.Group(); rig.position.y = Y; me.body.add(rig); rig.add(orr.root);
  const B = orr.bones;
  // the knot round its sun, threads binding ring to ring, and threads hanging into the whiteout below
  const K = threadMesh(knot(0.95, 14, 0.04, 81, [1, 1, 1]), { hot: 1.35 }); rig.add(K.mesh); me.U.push(K.U);
  const binds = [], rr = rng(83);
  for (let k = 0; k < 12; k++) { const a = rr() * 6.28, b = rr() * 3.14 - 1.57, d = V3(cos(a) * cos(b), sin(b), sin(a) * cos(b)); binds.push({ pts: [d.clone().multiplyScalar(0.6), d.clone().multiplyScalar(1.4).add(V3(0, 0.2, 0)), d.clone().multiplyScalar(2.2), d.clone().multiplyScalar(3.1)], r0: 0.04, r1: 0.02, seed: rr(), seg: 40 }); }
  const Bd = threadMesh(binds, { hot: 1.2, wobble: 0.4 }); rig.add(Bd.mesh); me.U.push(Bd.U);
  const hang = []; for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2 + rr() * 0.3, r = 2.0 + rr() * 1.4; hang.push({ pts: [V3(cos(a) * r, -0.4, sin(a) * r), V3(cos(a) * r * 1.1, -2.5, sin(a) * r * 1.1), V3(cos(a) * r * 1.2, -4.5, sin(a) * r * 1.2), V3(cos(a) * r * 1.25, -Y - 0.3, sin(a) * r * 1.25)], r0: 0.05, r1: 0.008, seed: rr(), seg: 50 }); }
  const Hg = threadMesh(hang, { hot: 1.1, wobble: 1.4 }); rig.add(Hg.mesh); me.U.push(Hg.U);
  const light = new THREE.PointLight('#b8c8ff', 40, 30, 1.4); rig.add(light);
  const ring = ringFx('#d0e8ff'); me.root.add(ring.mesh);
  // the whiteout: snow driving round it in a slow wheel
  const snow = motes(160, '#f0f6ff', 0.35, (i, t, v) => { const a = hash(i) * 6.28 + t * (0.25 + hash(i + 2) * 0.35), r = 2 + hash(i + 3) * 9, y = (hash(i + 5) * 12 + sin(t * 0.7 + i) * 0.6); v.set(cos(a) * r, y, sin(a) * r); return 0.35 + 0.4 * hash(i + 11); }, false); me.root.add(snow.pts);
  me.info = { height: Y + 3.4, tris: orr.B.meta.tris + triCount(K.mesh) + triCount(Bd.mesh) + triCount(Hg.mesh), hiTris: orr.B.meta.hiTris, kb: orr.kb, note: 'the orrery is baked (three rings of frosted silver in rime, a brass sun); its threads, the whiteout and the frost ring are code' };
  me.look = c => { orr.U.uCurse.value = c ? 1 : 0; light.color.set(c ? '#b8c8ff' : '#ffe2b0'); light.intensity = c ? 40 : 8; snow.pts.visible = c;
    if (!c) { rig.position.set(0, 0.0, 0); rig.rotation.set(PI / 2 * 0.86, 0, 0.2); B.ring1.rotation.set(0.4, 0, 0); B.ring2.rotation.set(-0.3, 0.2, 0); } else { rig.position.set(0, Y, 0); rig.rotation.set(0, 0, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) { orr.U.uFree.value = max(0, orr.U.uFree.value - dt); return ev; }
    let sp = 1, h = Y, tilt = 0, drift = 0, flash = 0;
    if (m === 'rise') { h = Y * sst(0.2, 2.6, t) - 2 * (1 - sst(0.2, 2.6, t)); }
    if (m === 'walk') { sp = 1.6; drift = 0.2; } if (m === 'run') { sp = 3; drift = 0.4; }
    if (m === 'attack') { const w = env(t, 0, 0.3, 0.6, 1.1); sp = 1 + 7 * w; tilt = 0.4 * env(t, 0.3, 0.5, 0.7, 1.1); flash = env(t, 0.4, 0.5, 0.6, 0.9); }
    if (m === 'freeze') { const k = env(t, 0.1, 0.8, 2.0, 2.7); sp = 1 - k; ring.set(sst(0.6, 2.4, t), 30, 0.05); flash = env(t, 0.5, 0.7, 1.4, 2.2); } else ring.set(0, 1);
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); tilt = -0.25 * k; orr.U.uHit.value = k * 0.4; } else orr.U.uHit.value = 0;
    B.ring0.rotation.y += dt * 0.18 * sp; B.ring1.rotation.x += dt * 0.27 * sp; B.ring2.rotation.z += dt * 0.36 * sp; B.sun.rotation.y -= dt * 0.5 * sp;
    rig.position.set(sin(T * 0.3) * drift * 2, h + sin(T * 0.6) * 0.25, 0); rig.rotation.set(tilt + sin(T * 0.4) * 0.05, 0, sin(T * 0.33) * 0.05);
    light.intensity = 40 + flash * 60; snow.update(T, m === 'freeze' ? 1.6 : 1);
    if (m === 'cutloose') { const fall = sst(0.4, 2.2, t); rig.position.y = h * (1 - fall * fall); rig.rotation.x = PI / 2 * 0.86 * sst(1.6, 2.6, t); orr.U.uCurse.value = 1 - sst(1.0, 2.4, t); orr.U.uFree.value = env(t, 1.8, 2.2, 2.6, 3.4); me.cutFx(t, V3(0, Y, 0)); light.color.lerpColors(new THREE.Color('#b8c8ff'), new THREE.Color('#ffe2b0'), sst(1.0, 2.4, t)); snow.update(T, 1 - sst(0.4, 1.6, t)); }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the mirror husk: three of the temple's bronze mirrors held up on threads
export async function buildMirrorHusk(e, o = {}) {
  const me = shell(e, { ...o, ringR: 6, moth: 0.22 });
  const mir = []; for (let k = 0; k < 3; k++) mir.push(await prop('mirror'));
  const H = 2.1, rig = new THREE.Group(); rig.position.y = H; me.body.add(rig);
  const K = threadMesh(knot(0.32, 12, 0.02, 91, [1, 1.4, 1]), { hot: 1.3 }); rig.add(K.mesh); me.U.push(K.U);
  const arms = [], armLines = [];
  mir.forEach((m, k) => { const a = (k - 1) * 0.9, piv = new THREE.Group(); piv.position.set(sin(a) * 0.5, 0.3 + (k === 1 ? 0.35 : 0), cos(a) * 0.2); rig.add(piv);
    m.root.position.set(0, -0.32 * 1.4, 0.0); m.root.scale.setScalar(1.4); piv.add(m.root); arms.push({ piv, a, m });
    armLines.push({ pts: [V3(0, 0, 0), V3(sin(a) * 0.25, 0.2, 0.05), piv.position.clone()], r0: 0.025, r1: 0.012, seed: k * 0.3, seg: 30 }); });
  const A = threadMesh(armLines, { hot: 1.2 }); rig.add(A.mesh); me.U.push(A.U);
  const legs = []; for (let j = 0; j < 3; j++) { const a = j / 3 * PI * 2 + PI / 6, L = threadLeg(V3(cos(a) * 0.15, H - 0.1, sin(a) * 0.15), V3(cos(a) * 1.1, 0, sin(a) * 1.1), 0.045, j * 0.21, { hot: 1.2, strands: 3 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
  // the flash: a cone of hard light thrown from the mirrors
  const beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0c0').multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 32, 1, true), beamM); beam.rotation.x = -PI / 2; beam.position.set(0, 0.2, 3.7); rig.add(beam);
  const light = new THREE.PointLight('#ffe8a0', 0, 12, 1.4); light.position.set(0, 0.3, 1.2); rig.add(light);
  me.info = { height: H + 1.3, tris: mir.reduce((s, m) => s + m.B.meta.tris, 0) + triCount(K.mesh) + triCount(A.mesh) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0), hiTris: mir[0].B.meta.hiTris, kb: mir[0].kb, note: 'three of one baked mirror' };
  me.look = c => { for (const m of mir) m.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; beamM.opacity = 0; light.intensity = 0;
    if (!c) { arms.forEach((ar, k) => { ar.piv.rotation.set(-PI / 2 * 0.98, 0, 0.3 * k); ar.piv.position.set((k - 1) * 0.9, -H + 0.04, 0.4 * (k % 2)); }); } else arms.forEach((ar, k) => { const a = (k - 1) * 0.9; ar.piv.rotation.set(0, 0, 0); ar.piv.position.set(sin(a) * 0.5, 0.3 + (k === 1 ? 0.35 : 0), cos(a) * 0.2); }); };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let h = H, f = 0, flash = 0, sway = sin(T * 0.8) * 0.04;
    if (m === 'walk' || m === 'run') { f = m === 'run' ? 3.2 : 1.6; h = H + abs(sin(T * f * PI)) * 0.08; sway = sin(T * f * PI) * 0.08; }
    if (m === 'attack' || m === 'flash') { const aim = env(t, 0, 0.35, 0.9, 1.3); flash = env(t, 0.4, 0.5, 0.7, 1.0); arms.forEach((ar, k) => { ar.piv.rotation.set(-0.1 * aim, -(k - 1) * 0.5 * aim, 0); }); }
    else arms.forEach((ar, k) => { ar.piv.rotation.set(sin(T * 1.2 + k) * 0.25, sin(T * 0.9 + k * 2) * 0.5, 0); }); // turning, catching the light
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); sway += sin(t * 40) * 0.05 * k; }
    beamM.opacity = flash * 0.55; light.intensity = flash * 40; for (const mm of mir) mm.U.uHit.value = flash * 0.4 + 0.15 * max(0, sin(T * 2.3)) ** 8;
    rig.position.y = h; rig.rotation.set(0, sin(T * 0.4) * 0.3, sway);
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI * 2 / 3, lift = f ? max(0, sin(ph)) : 0; l.piv.position.y = h - 0.1; l.piv.rotation.set(-lift * 0.25 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, lift * 0.25 * cos(l.a)); });
    if (m === 'cutloose') { const fall = sst(0.3, 1.2, t); rig.position.y = h * (1 - fall * 0.9); arms.forEach((ar, k) => { ar.piv.rotation.x = -PI / 2 * 0.98 * sst(0.8, 1.4, t); }); for (const mm of mir) { mm.U.uCurse.value = 1 - sst(0.6, 1.8, t); mm.U.uFree.value = env(t, 1.2, 1.6, 2.0, 2.8); } me.cutFx(t, V3(0, H, 0)); }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Third Sun: the temple's bronze sun disc, hung beside the real suns, too low
export async function buildThirdSun(e, o = {}) {
  const me = shell(e, { ...o, ringR: 18, moth: 0.5 });
  const disc = await prop('sundisc', { glow: '#ffd890' }), Y = 9.5;
  const rig = new THREE.Group(); rig.position.y = Y; me.body.add(rig); rig.add(disc.root); disc.root.scale.setScalar(1.35); me.body.rotation.y = 0.65; // turned a little toward where it is seen from
  const K = threadMesh(knot(0.9, 14, 0.05, 101, [1.2, 1.2, 0.35]), { hot: 1.35 }); K.mesh.position.z = 0.25; rig.add(K.mesh); me.U.push(K.U);
  const wrap = []; for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, r = 1.6 + 0.3 * sin(a * 3 + k); pts.push(V3(cos(a + k) * r, sin(a + k) * r, 0.18 * sin(a * 5 + k) + 0.15)); } wrap.push({ pts, r0: 0.035, r1: 0.035, seed: k * 0.2, seg: 120, closed: true, taper: false }); }
  const Wr = threadMesh(wrap, { hot: 1.2, wobble: 0.3 }); rig.add(Wr.mesh); me.U.push(Wr.U);
  // threads trailing from it to the ground, like the roots of something hanging from the sky
  const trail = [], rr = rng(103); for (let k = 0; k < 14; k++) { const a = k / 14 * PI * 2, r0 = 1.3, r1 = 3 + rr() * 5; trail.push({ pts: [V3(cos(a) * r0, sin(a) * r0 * 0.6 - 0.6, -0.2), V3(cos(a) * (r0 + 1), -3, -0.5 + rr()), V3(cos(a) * r1 * 0.7, -6.5, sin(a) * r1 * 0.5), V3(cos(a) * r1, -Y - 0.2, sin(a) * r1)], r0: 0.06, r1: 0.01, seed: rr(), seg: 60 }); }
  const Tr = threadMesh(trail, { hot: 1.1, wobble: 1.6 }); rig.add(Tr.mesh); me.U.push(Tr.U);
  // the light it gnaws: a ring of motes flowing in from the sky to its middle
  const gnawM = motes(140, '#fff0c8', 0.5, (i, t, v) => { const ph = ((t * (0.25 + hash(i) * 0.25) + hash(i + 1)) % 1), a = hash(i + 2) * 6.28 + ph * 1.2, r = 9 * (1 - ph) + 0.6; v.set(cos(a) * r, sin(a) * r * 0.7 + 0.2, (hash(i + 3) - 0.5) * 3 * (1 - ph)); return sst(0, 0.2, ph) * (1 - sst(0.85, 1, ph)); }); rig.add(gnawM.pts);
  const light = new THREE.PointLight('#ffcf80', 60, 40, 1.3); light.position.z = 1.5; rig.add(light);
  const halo = new THREE.Mesh(new THREE.RingGeometry(2.6, 5.5, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd890'), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); halo.position.z = -0.2; rig.add(halo);
  me.info = { height: Y + 2.5, tris: disc.B.meta.tris + triCount(K.mesh) + triCount(Wr.mesh) + triCount(Tr.mesh), hiTris: disc.B.meta.hiTris, kb: disc.kb, note: 'the sun disc is baked (2.2 million triangles); its threads, the gnawed light and the halo are code' };
  me.look = c => { disc.U.uCurse.value = c ? 1 : 0; gnawM.pts.visible = c; halo.visible = c; light.color.set(c ? '#ffcf80' : '#ffe8c0'); light.intensity = c ? 60 : 6;
    if (!c) { rig.position.set(0, 0.12, 0); rig.rotation.set(-PI / 2 * 0.96, 0, 0.15); } else { rig.position.set(0, Y, 0); rig.rotation.set(0, 0, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) { disc.U.uFree.value = max(0, disc.U.uFree.value - dt); return ev; }
    let h = Y, spin = 0.05, gn = 1, heat = 0, tilt = 0;
    if (m === 'rise') { h = Y * sst(0.2, 2.6, t); }
    if (m === 'walk') spin = 0.15; if (m === 'run') spin = 0.4;
    if (m === 'attack') { heat = env(t, 0.2, 0.45, 0.7, 1.15); tilt = 0.35 * heat; }
    if (m === 'gnaw') { gn = 1 + 3 * env(t, 0.1, 0.8, 2.4, 3.1); heat = 0.3 * env(t, 0.1, 0.8, 2.4, 3.1); }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); tilt = -0.2 * k; disc.U.uHit.value = 0.5 * k; } else disc.U.uHit.value = heat * 0.5;
    rig.position.y = h + sin(T * 0.5) * 0.2; rig.rotation.set(tilt, sin(T * 0.3) * 0.15, rig.rotation.z + dt * spin);
    light.intensity = 60 * (1 + heat * 2) / gn; halo.material.opacity = 0.12 + 0.12 * heat; gnawM.update(T * gn, 1);
    if (m === 'cutloose') { const fall = sst(0.4, 1.8, t); rig.position.y = h * (1 - fall * fall) + 0.12 * fall; rig.rotation.x = -PI / 2 * 0.96 * sst(1.2, 2.0, t); disc.U.uCurse.value = 1 - sst(1.0, 2.4, t); disc.U.uFree.value = env(t, 1.8, 2.2, 2.6, 3.4); gnawM.update(T, 1 - sst(0.2, 1.0, t)); halo.material.opacity = 0.12 * (1 - sst(0.2, 1.0, t)); me.cutFx(t, V3(0, Y, 0)); me.ring.set(sst(1.7, 3.2, t), 20, 0.06); }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the hourglass husk: a broken caravan hourglass on legs of thread; the sand runs up
export async function buildHourglassHusk(e, o = {}) {
  const me = shell(e, { ...o, ringR: 5, moth: 0.2 });
  const hg = await prop('hglass'), S = 2.6, H = 1.5;
  const rig = new THREE.Group(); rig.position.y = H; me.body.add(rig);
  const turn = new THREE.Group(); rig.add(turn); hg.root.scale.setScalar(S); hg.root.position.y = -0.25 * S; turn.add(hg.root);
  const K = threadMesh(knot(0.42, 12, 0.022, 111, [1, 1.6, 1]), { hot: 1.3 }); turn.add(K.mesh); me.U.push(K.U);
  const legs = []; for (let j = 0; j < 5; j++) { const a = j / 5 * PI * 2 + 0.2, L = threadLeg(V3(cos(a) * 0.2, H - 0.4, sin(a) * 0.2), V3(cos(a) * 1.3, 0, sin(a) * 1.3), 0.04, j * 0.19, { hot: 1.2, strands: 2 }); me.body.add(L.piv); me.U.push(L.U); legs.push({ ...L, a }); }
  // the sand inside, running up from the lower bulb to the upper (time running wrong)
  const sandUp = motes(40, '#e8cc90', 0.05, (i, t, v) => { const ph = ((t * 0.6 + hash(i)) % 1), y = (-0.18 + ph * 0.38) * S, r = (ph < 0.45 ? 0.004 : 0.004 + (ph - 0.45) * 0.08) * S; v.set(cos(i * 2.4) * r, y, sin(i * 2.4) * r); return 0.8; }, false); turn.add(sandUp.pts);
  me.info = { height: H + 0.8, tris: hg.B.meta.tris + triCount(K.mesh) + legs.reduce((s, l) => s + triCount(l.piv.children[0]), 0), hiTris: hg.B.meta.hiTris, kb: hg.kb };
  me.look = c => { hg.U.uCurse.value = c ? 1 : 0; for (const l of legs) l.piv.visible = c; sandUp.pts.visible = c; if (!c) { rig.position.set(0.3, 0.4, 0); rig.rotation.set(0, 0, PI / 2 * 0.97); turn.rotation.set(0, 0, 0); } else { rig.position.set(0, H, 0); rig.rotation.set(0, 0, 0); } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) return ev;
    let h = H, f = 0, lean = 0, tr = 0;
    if (m === 'walk' || m === 'run') { f = m === 'run' ? 3.4 : 1.8; h = H + abs(sin(T * f * PI)) * 0.08; }
    if (m === 'attack') { const c = env(t, 0, 0.3, 0.4, 0.5), s = env(t, 0.4, 0.55, 0.75, 1.1); lean = -0.25 * c + 0.55 * s; }
    if (m === 'turn') tr = PI * sst(0.3, 2.6, t);
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); lean = -0.2 * k; hg.U.uHit.value = 0.4 * k; } else hg.U.uHit.value = 0;
    rig.position.y = h; rig.rotation.set(lean, sin(T * 0.5) * 0.3, sin(T * 0.9) * 0.05); turn.rotation.z = tr;
    sandUp.update(T * (m === 'turn' ? -2 : 1), 1);
    legs.forEach((l, j) => { const ph = T * f * PI + j * PI * 2 / 5, lift = f ? max(0, sin(ph)) : 0; l.piv.position.y = h - 0.4; l.piv.rotation.set(-lift * 0.25 * sin(l.a) + (m === 'cutloose' ? sst(0.2, 1.2, t) * 0.8 : 0), 0, lift * 0.25 * cos(l.a)); });
    if (m === 'cutloose') { const fall = sst(0.3, 1.2, t); rig.position.y = h * (1 - fall) + 0.4 * fall; rig.position.x = 0.3 * fall; rig.rotation.z = PI / 2 * 0.97 * sst(0.9, 1.5, t); hg.U.uCurse.value = 1 - sst(0.6, 1.8, t); hg.U.uFree.value = env(t, 1.2, 1.6, 2.0, 2.8); sandUp.update(T, 1 - sst(0.3, 0.9, t)); me.cutFx(t, V3(0, H, 0)); }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ the Hourglass: a ruined hourglass as tall as a tower; round it the sand falls up
export async function buildHourglass(e, o = {}) {
  const me = shell(e, { ...o, ringR: 22, moth: 0.55 });
  const hg = await prop('greatglass'), Hh = 12;
  const rig = new THREE.Group(); rig.position.y = Hh / 2; me.body.add(rig); hg.root.position.y = -Hh / 2; rig.add(hg.root);
  const wrap = []; for (let k = 0; k < 7; k++) { const pts = []; for (let i = 0; i <= 50; i++) { const tt = i / 50, a = tt * PI * 2 * 2.5 + k * 0.9, rad = 2.4 + 1.2 * cos(tt * PI * 2) ** 2; pts.push(V3(cos(a) * rad, -Hh / 2 + 0.8 + tt * (Hh - 1.6), sin(a) * rad)); } wrap.push({ pts, r0: 0.08, r1: 0.05, seed: k * 0.13, seg: 160 }); }
  const Wr = threadMesh(wrap, { hot: 1.25, wobble: 0.3 }); rig.add(Wr.mesh); me.U.push(Wr.U);
  const K = threadMesh(knot(1.3, 16, 0.06, 121, [1, 0.8, 1]), { hot: 1.35 }); rig.add(K.mesh); me.U.push(K.U);
  const roots = [], rr = rng(123); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2, r = 5 + rr() * 6; roots.push({ pts: [V3(cos(a) * 2.6, -Hh / 2 + 0.6, sin(a) * 2.6), V3(cos(a) * 4, -Hh / 2 + 0.2, sin(a) * 4), V3(cos(a) * r, -Hh / 2 - 0.4, sin(a) * r)], r0: 0.14, r1: 0.02, seed: rr(), seg: 40 }); }
  const Rt = threadMesh(roots, { hot: 1.2, wobble: 0.6 }); rig.add(Rt.mesh); me.U.push(Rt.U);
  // round it the sand falls up: a slow column of grains lifting from the ground into the dark
  const up = motes(220, '#e8cc90', 0.18, (i, t, v) => { const ph = ((t * (0.08 + hash(i) * 0.08) + hash(i + 1)) % 1), a = hash(i + 2) * 6.28 + ph * 2, r = 3 + hash(i + 3) * 10 * (1 - ph * 0.5); v.set(cos(a) * r, ph * 22, sin(a) * r); return sst(0, 0.1, ph) * (1 - sst(0.75, 1, ph)) * 0.9; }, false); me.root.add(up.pts);
  const light = new THREE.PointLight('#c070ff', 50, 40, 1.3); light.position.y = Hh * 0.55; me.root.add(light);
  me.info = { height: Hh, tris: hg.B.meta.tris + triCount(Wr.mesh) + triCount(K.mesh) + triCount(Rt.mesh), hiTris: hg.B.meta.hiTris, kb: hg.kb, note: 'the great hourglass is baked (2.5 million triangles); its threads and the sand that falls upward are code' };
  me.look = c => { hg.U.uCurse.value = c ? 1 : 0; light.color.set(c ? '#c070ff' : '#ffd8a0'); light.intensity = c ? 50 : 12; if (!c) { rig.rotation.set(0, 0, 0); rig.position.y = Hh / 2; } };
  me.update = dt => {
    const ev = me.tick(dt), t = me.t, m = me.move, T = CLOCK.value;
    if (!me.cursed) { hg.U.uFree.value = max(0, hg.U.uFree.value - dt); up.update(-T, 0); return ev; }
    let rise = 1, tr = 0, lash = 0, rate = 1;
    if (m === 'rise') rise = sst(0.2, 2.6, t);
    if (m === 'turn') { tr = PI * sst(0.2, 3.0, t); rate = -1.5; }
    if (m === 'attack') { lash = env(t, 0.1, 0.4, 0.6, 1.1); rate = 4; }
    if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); hg.U.uHit.value = 0.3 * k; rig.rotation.x = -0.04 * k; } else { hg.U.uHit.value = lash * 0.3; rig.rotation.x = 0; }
    rig.position.y = Hh / 2 - (1 - rise) * Hh * 0.6; rig.rotation.z = tr; rig.rotation.y = sin(T * 0.1) * 0.05;
    up.update(T * rate, rise); light.intensity = 50 + 40 * lash;
    if (m === 'cutloose') { hg.U.uCurse.value = 1 - sst(0.8, 2.2, t); hg.U.uFree.value = env(t, 1.6, 2.0, 2.4, 3.2); up.update(T, 1 - sst(0.2, 1.2, t)); me.cutFx(t, V3(0, Hh * 0.6, 0)); light.color.lerpColors(new THREE.Color('#c070ff'), new THREE.Color('#ffd8a0'), sst(0.8, 2.2, t)); }
    return ev;
  };
  me.setLook(true);
  return me;
}

// ------------------------------------------------------------------ Io's spirits: a great beast, freed, as Io calls it: it glows, and does what it is called for
//   the Hoarmantle stamps and an avalanche of snow falls on foes; Old Shellback sets its shell over the witches as a shield;
//   Old Sounding rises out of the ground under foes and swallows their threads.
export async function buildSpirit(e, o = {}) {
  const src = (await import('../catalog.js')).byKey[e.of];
  const b = await makeBeast({ ...src, threads: 0 }, o);
  const me = { root: new THREE.Group(), key: e.key, move: 'idle', t: 0, cursed: false, info: { ...b.info, note: 'the great beast\'s own model, freed, with the spirit\'s glow' } };
  me.root.add(b.root); b.setLook(false); b.thr.mesh.visible = false;
  // the spirit's look: the freed beast, lit from within, a little see-through, a bright rim
  const glowCol = new THREE.Color(e.glowCol || '#ffe8b0');
  for (const m of Object.values(b.inst.mats)) { m.transparent = true; m.opacity = 0.9; m.depthWrite = true; m.emissive = glowCol.clone().multiplyScalar(0.3); }
  const aura = new THREE.PointLight(glowCol, 30, 30 * (src.scale || 1) / 3, 1.4); aura.position.y = b.info.height * 0.5; me.root.add(aura);
  const H = b.info.height, R = H * 1.2;
  const sparks = motes(90, glowCol.getStyle(), H * 0.04, (i, t, v) => { const ph = ((t * 0.3 + hash(i)) % 1), a = hash(i + 1) * 6.28 + t * 0.4, r = R * (0.3 + hash(i + 2) * 0.6); v.set(cos(a) * r, ph * H * 1.2, sin(a) * r); return sst(0, 0.15, ph) * (1 - sst(0.7, 1, ph)); }); me.root.add(sparks.pts);
  // what it does when called
  const fx = new THREE.Group(); me.root.add(fx);
  let snow = null, shield = null, swallow = null;
  if (e.does === 'avalanche') { snow = motes(200, '#f4f8ff', H * 0.06, (i, t, v) => { const ph = ((t + hash(i) * 0.6) % 1.6) / 1.6, x = (hash(i + 1) - 0.5) * H * 2.4, z = H * 1.4 + (hash(i + 2) - 0.5) * H * 1.6; v.set(x, H * 2.2 * (1 - ph) ** 2, z); return sst(0, 0.1, ph); }, false); fx.add(snow.pts); }
  if (e.does === 'shield') { shield = new THREE.Mesh(new THREE.SphereGeometry(H * 0.9, 48, 24, 0, PI * 2, 0, PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uTime: CLOCK, uCol: { value: glowCol } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform float uA,uTime; uniform vec3 uCol; varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.5); vec2 g=fract(vec2(atan(vP.z,vP.x)*1.59,vP.y*0.9)); float hex=smoothstep(0.08,0.,min(min(g.x,1.-g.x),min(g.y,1.-g.y))); gl_FragColor=vec4(uCol*(fr*1.1+hex*0.4+0.08)*uA,1.); }' }));
    shield.position.z = H * 1.2; fx.add(shield); }
  if (e.does === 'swallow') { swallow = ringFx(glowCol.getStyle()); fx.add(swallow.mesh); }
  me.play = m => { me.move = m; me.t = 0; b.anim.play(m === 'spirit' ? (e.spiritMove || 'attack') : 'idle', { restart: true }); };
  me.setLook = () => {};
  me.update = dt => {
    me.t += dt; const t = me.t, T = CLOCK.value;
    if (me.move === 'spirit' && t > ONE8.spirit) { me.move = 'idle'; me.t = 0; b.anim.play('idle', { restart: true }); }
    b.update(dt); b.setLook(false); b.thr.mesh.visible = false;
    const k = me.move === 'spirit' ? env(t, 0, 0.3, 3.0, 3.6) : 0;
    b.inst.U.uFree.value = 0.12 + 0.08 * sin(T * 2.2) + 0.3 * k; for (const m of Object.values(b.inst.mats)) m.emissive.copy(glowCol).multiplyScalar(0.28 + 0.06 * sin(T * 2.2) + 0.35 * k); aura.intensity = 30 + 40 * k; sparks.update(T, 1);
    if (snow) { snow.pts.visible = k > 0.01; snow.update(t, k); }
    if (shield) shield.material.uniforms.uA.value = env(t, 0.6, 1.2, 2.8, 3.5) * (me.move === 'spirit' ? 1 : 0);
    if (swallow) { swallow.set(me.move === 'spirit' ? sst(0.2, 1.6, t) : 0, H * 3, 0.05); swallow.mesh.position.z = H * 1.2; }
    return null;
  };
  me.play('idle');
  return me;
}
