// noi.js: Noi, the Grey Hat, drawn from his baked data (noi-data.js, made by tools/bake_noi.py from Coven's model).
// He stands, breathes, fidgets, turns to face the witches, greets, beckons, talks and walks. His face is always in the
// shadow of his hat brim: the face is painted dark under the brim, the brim is half again as wide as Coven's, and his
// glasses are left off, so nothing catches the light where his eyes are. Over his clothes he wears a long grey coat
// (coat-data.js, made by tools/make_coat.py to fit him, painted from Chris's tent canvas), skinned to the same bones.
//
//   const noi = makeNoi();  scene.add(noi.root);   noi.update(dt) every frame
//   noi.play('greet_bow')  noi.talk(true|false)  noi.face(x, z)  noi.walk(true|false)
import * as THREE from 'three';
import D from './noi-data.js';
import COAT from './coat-data.js';

const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
// Coven's colours were written as linear values (its older three.js kept them so): read them as they are
const linear = (h) => new THREE.Color().setRGB(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, THREE.LinearSRGBColorSpace);
// under the coat: his puffed shirt sleeves and their lace, and the pouch and scroll at his belt, left off so they never
// poke through it
const HIDDEN = ['p_sleeves', 'p_lace', 'p_pouch', 'p_scroll'];
const ONCE = ['greet_bow', 'wave', 'beckon', 'nod', 'point', 'laugh', 'fidget_look', 'fidget_shift'];

// his face: under the brim it is all shadow. Lit only below the jaw (his neck), by how much the vertex colour lets
// through; the rest is flat dark whatever light falls on it, from any side.
function faceShadow() {
  const m = new THREE.MeshLambertMaterial({ color: 0x8a6a58, vertexColors: true });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(vec3(0.006, 0.005, 0.005), outgoingLight, smoothstep(0.2, 0.6, vColor.r));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'noi-face'; return m;
}
let shared = null;                     // geometry, paint and moves are made once and shared by every copy of him
function prepare() {
  if (shared) return shared;
  const tex = {};
  for (const [id, t] of Object.entries(D.texs)) {
    const tx = new THREE.Texture(), im = new Image(); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = t.flipY; tx.anisotropy = 4;
    im.onload = () => { tx.image = im; tx.needsUpdate = true; }; im.src = t.url; tex[id] = tx;
  }
  const geos = D.meshes.map((m) => {
    const n = m.n, g = new THREE.BufferGeometry(), p16 = new Uint16Array(bytes(m.pos)), n8 = new Int8Array(bytes(m.nor));
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = m.lo[k] + p16[i] / 65535 * m.span[k]; nor[i] = n8[i] / 127; }
    if (m.name === 'p_brim') {          // a wider brim: his face sits deeper in its shadow (lore: "a grey wide hat")
      // only the outer edge grows: the inner ring still sits snug on the crown
      let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pos[i * 3]; cz += pos[i * 3 + 2]; } cx /= n; cz /= n;
      let r0 = 1e9, r1 = 0; const rr = (i) => Math.hypot(pos[i * 3] - cx, pos[i * 3 + 2] - cz); for (let i = 0; i < n; i++) { r0 = Math.min(r0, rr(i)); r1 = Math.max(r1, rr(i)); }
      for (let i = 0; i < n; i++) { const r = rr(i), f = (r - r0) / (r1 - r0), k = 1 + f * 0.32 * r1 / Math.max(r, 1e-4); pos[i * 3] = cx + (pos[i * 3] - cx) * k; pos[i * 3 + 2] = cz + (pos[i * 3 + 2] - cz) * k; pos[i * 3 + 1] -= 0.04 * f * f; }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (m.uv) { const u16 = new Uint16Array(bytes(m.uv)), uv = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) { const k = i % 2; uv[i] = m.ulo[k] + u16[i] / 65535 * m.usp[k]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(m.si)), 4));
    g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(m.sw)), 4, true));
    if (m.idx) g.setIndex(new THREE.BufferAttribute(m.wide ? new Uint32Array(bytes(m.idx)) : new Uint16Array(bytes(m.idx)), 1));
    if (m.name === 'face') {            // the shadow of the brim: dark from the jaw up, all round
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const y = pos[i * 3 + 1], k = THREE.MathUtils.smoothstep(y, 1.31, 1.38), c = 1 - k * 0.99; col[i * 3] = c; col[i * 3 + 1] = c * 0.97; col[i * 3 + 2] = c * 0.97; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    g.computeBoundingSphere();
    const mm = m.mat, mat = m.name === 'face' ? faceShadow() : new THREE.MeshStandardMaterial({ color: linear(mm.color), roughness: mm.rough, metalness: mm.metal, side: mm.side === 2 ? THREE.DoubleSide : THREE.FrontSide, map: mm.map ? tex[mm.map] : null });
    // Coven's paint: most of his clothes read one picture by where each point sits on him (front on its left half,
    // back on its right, blended across his sides), and every surface has a faint sheen at its edges
    if (mm.proj || mm.sheen) mat.onBeforeCompile = (sh) => {
      if (mm.proj) {
        Object.assign(sh.uniforms, { uFront: { value: new THREE.Vector4(...mm.proj.front) }, uBack: { value: new THREE.Vector4(...mm.proj.back) }, uSeam: { value: mm.proj.seam ?? 0.2 } });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBindP; varying float vBindNz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindP = position; vBindNz = normal.z;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uFront; uniform vec4 uBack; uniform float uSeam; varying vec3 vBindP; varying float vBindNz;')
          .replace('#include <map_fragment>', `vec2 gP = vec2((vBindP.x + 0.75) / 1.5, (vBindP.y + 0.1) / 2.0);
            vec2 fP = clamp(gP * uFront.xy + uFront.zw, 0.002, 0.998), bP = clamp(vec2(1.0 - gP.x, gP.y) * uBack.xy + uBack.zw, 0.002, 0.998);
            vec3 cF = texture2D(map, vec2(fP.x * 0.5, fP.y)).rgb, cB = texture2D(map, vec2(0.5 + bP.x * 0.5, bP.y)).rgb;
            diffuseColor.rgb *= mix(cB, cF, smoothstep(-uSeam, uSeam, vBindNz));`);
      }
      if (mm.sheen) {
        Object.assign(sh.uniforms, { uSheenC: { value: new THREE.Vector3(...mm.sheen.c) }, uSheenP: { value: mm.sheen.p }, uSheenK: { value: mm.sheen.k } });
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSheenC; uniform float uSheenP; uniform float uSheenK;')
          .replace('#include <tonemapping_fragment>', `float sNV = saturate(abs(dot(normalize(vViewPosition), normal)));
            gl_FragColor.rgb += uSheenC * (pow(1.0 - sNV, uSheenP) * uSheenK * (0.35 + 0.65 * saturate(normal.y * 0.5 + 0.5)));
            #include <tonemapping_fragment>`);
      }
    };
    if (mm.proj || mm.sheen) mat.customProgramCacheKey = () => 'noi-' + (mm.proj ? 'p' : '') + (mm.sheen ? 's' : '');
    if (m.name === 'p_brim') mat.side = THREE.DoubleSide;
    return { g, mat, m };
  });
  // the moves, as clips the mixer plays: every bone that moves, and the hips' place
  const clips = {};
  for (const [name, c] of Object.entries(D.clips)) {
    const q = new Int16Array(bytes(c.q)), times = Array.from({ length: c.frames }, (_, i) => i / D.fps), tracks = [], nb = c.bones.length;
    c.bones.forEach((b, j) => { const v = new Float32Array(c.frames * 4); for (let f = 0; f < c.frames; f++) for (let k = 0; k < 4; k++) v[f * 4 + k] = q[(f * nb + j) * 4 + k] / 32767; tracks.push(new THREE.QuaternionKeyframeTrack(D.bones[b].name + '.quaternion', times, v)); });
    // bones that hold still in this move but not in their rest pose: one key at the move's own pose
    c.rest.forEach((qq, b) => { if (c.bones.includes(b)) return; const r = D.bones[b].q; if (qq.some((v, k) => Math.abs(v - r[k]) > 2e-3)) tracks.push(new THREE.QuaternionKeyframeTrack(D.bones[b].name + '.quaternion', [0], qq)); });
    tracks.push(new THREE.VectorKeyframeTrack(D.bones[0].name + '.position', times, c.hips));
    clips[name] = new THREE.AnimationClip(name, (c.frames - 1) / D.fps, tracks);
  }
  // the coat: one skinned mesh, cloth and brass buttons
  { const C = COAT, n = C.n, g = new THREE.BufferGeometry(), p16 = new Uint16Array(bytes(C.pos)), n8 = new Int8Array(bytes(C.nor)), u16 = new Uint16Array(bytes(C.uv));
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = C.lo[k] + p16[i] / 65535 * C.span[k]; nor[i] = n8[i] / 127; }
    for (let i = 0; i < n * 2; i++) uv[i] = u16[i] / 65535;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(C.si)), 4)); g.setAttribute('skinWeight', new THREE.Uint8BufferAttribute(new Uint8Array(bytes(C.sw)), 4, true));
    const idx = C.wide ? new Uint32Array(bytes(C.idx)) : new Uint16Array(bytes(C.idx)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.addGroup(0, C.coatCount, 0); g.addGroup(C.coatCount, idx.length - C.coatCount, 1); g.computeBoundingSphere();
    const pic = (url, srgb) => { const t = new THREE.Texture(), im = new Image(); t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url; return t; };
    const cloth = new THREE.MeshStandardMaterial({ map: pic(C.map, true), normalMap: pic(C.normal, false), normalScale: new THREE.Vector2(1, 1), roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08a48, metalness: 0.85, roughness: 0.35 });
    geos.push({ g, mat: [cloth, brass], m: { name: 'coat', bind: new THREE.Matrix4().identity().toArray() } }); }
  return (shared = { geos: geos.filter((x) => !HIDDEN.includes(x.m.name)), clips });
}

export function makeNoi() {
  const S = prepare(), root = new THREE.Group(); root.name = 'noi';
  const body = new THREE.Group(); body.scale.setScalar(D.scale); root.add(body);
  const bones = D.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.position.fromArray(b.p); o.quaternion.fromArray(b.q); o.scale.fromArray(b.s); return o; });
  D.bones.forEach((b, i) => (b.parent >= 0 ? bones[b.parent] : body).add(bones[i]));
  body.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones, D.inv.map((a) => new THREE.Matrix4().fromArray(a)));
  let tris = 0;
  for (const { g, mat, m } of S.geos) {
    const sm = new THREE.SkinnedMesh(g, mat); sm.name = m.name; sm.frustumCulled = false; body.add(sm);
    sm.bind(skeleton, new THREE.Matrix4().fromArray(m.bind)); tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  }
  const mixer = new THREE.AnimationMixer(body), acts = {};
  for (const [k, c] of Object.entries(S.clips)) { const a = acts[k] = mixer.clipAction(c); if (ONCE.includes(k)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
  const st = { base: 'idle', once: null, onceT: 0, talking: false, walking: false, turn: null, fidget: 6 + Math.random() * 6 };
  const fadeTo = (a, t = 0.35) => { for (const o of Object.values(acts)) if (o !== a && o.isRunning()) o.fadeOut(t); a.reset().setEffectiveWeight(1).fadeIn(t).play(); };
  const baseName = () => (st.walking ? 'walk' : st.talking ? 'talk' : 'idle');
  fadeTo(acts.idle, 0);
  const noi = {
    root, tris, name: 'Noi', moves: Object.keys(acts),
    // one move, then back to standing (or talking, or walking)
    play(name) { const a = acts[name]; if (!a) return false; st.once = name; st.onceT = a.getClip().duration - 0.3; fadeTo(a, 0.25); return true; },
    talk(on) { st.talking = !!on; if (!st.once) fadeTo(acts[baseName()], 0.3); },
    walk(on) { if (st.walking === !!on) return; st.walking = !!on; st.once = null; fadeTo(acts[baseName()], 0.25); },
    face(x, z) { st.turn = Math.atan2(x - root.position.x, z - root.position.z); },
    faceNow(x, z) { st.turn = null; root.rotation.y = Math.atan2(x - root.position.x, z - root.position.z); },
    get busy() { return !!st.once; },
    update(dt) {
      if (st.turn != null) { let d = st.turn - root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); const s = 3 * dt; if (Math.abs(d) <= s) { root.rotation.y = st.turn; st.turn = null; } else root.rotation.y += Math.sign(d) * s; }
      if (st.once) { st.onceT -= dt; if (st.onceT <= 0) { st.once = null; fadeTo(acts[baseName()], 0.3); } }
      else if (!st.talking && !st.walking) { st.fidget -= dt; if (st.fidget <= 0) { st.fidget = 8 + Math.random() * 9; noi.play(Math.random() < 0.6 ? 'fidget_look' : 'fidget_shift'); } }
      mixer.update(dt);
    },
    dispose() { root.removeFromParent(); mixer.stopAllAction(); },
  };
  return noi;
}
