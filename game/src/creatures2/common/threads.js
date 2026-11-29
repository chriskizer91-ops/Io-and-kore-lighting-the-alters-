// The Gnaw's threads: glowing violet and magenta, knotted round whatever they stole.
// - threadMaterial(): one material for every thread (light flows along them; uFade pulls them back; uCut lets them fall)
// - tubes(): many thread tubes in one geometry
// - skinThreads(): threads that hug a beast's skin and move with its bones (the corruption in it)
// - makeSnarl(): the small Gnaw, a knot with a socket for one stolen thing
import * as THREE from 'three';
import { CLOCK } from './runtime.js';
import { THREAD_TILE } from './threadtile.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let TILE = null;
function tileTex() { // the twisted-fibre tile baked from a fine yarn model (tools/threadbake.mjs)
  if (TILE) return TILE;
  const im = new Image(); const c = document.createElement('canvas'); c.width = THREAD_TILE.w; c.height = THREAD_TILE.h;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  im.onload = () => { c.getContext('2d').drawImage(im, 0, 0); t.needsUpdate = true; }; im.src = THREAD_TILE.nrm;
  TILE = t; return t;
}
// o: { hot (brightness), cold: colour A, warm: colour B, wobble }
export function threadMaterial(o = {}) {
  const U = { uTime: CLOCK, uFade: { value: 0 }, uCut: { value: 0 }, uHot: { value: o.hot ?? 1 }, uFlash: { value: 0 }, uWob: { value: o.wobble ?? 1 }, uFreeCol: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: '#3a0c4a', roughness: 0.42, metalness: 0.15, normalMap: tileTex(), normalScale: new THREE.Vector2(1.2, 1.2) });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `uniform float uTime, uCut, uWob; attribute float aSeed; attribute float aLen; attribute float aTile; varying vec2 vTU; varying float vSeed; varying float vLen;\n` + s.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTU = uv; vSeed = aSeed; vLen = aLen;\n#ifdef USE_NORMALMAP\nvNormalMapUv = vec2(uv.y, -uv.x * aTile);\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wob = uWob * 0.012 * aLen * uv.x;
        transformed += normal * 0.0;
        transformed.x += sin(uTime * 1.7 + aSeed * 7.0 + uv.x * 9.0) * wob;
        transformed.z += cos(uTime * 1.3 + aSeed * 5.0 + uv.x * 8.0) * wob;
        transformed.y -= uCut * uCut * (2.5 + aSeed) * uv.x * (0.6 + aLen);`);
    s.fragmentShader = `uniform float uTime, uFade, uHot, uFlash, uFreeCol; varying vec2 vTU; varying float vSeed; varying float vLen;\n` + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vTU.x > 1.0 - uFade * 1.02) discard;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float f = vTU.x * vLen;
        float pulse = smoothstep(0.55, 1.0, sin(f * 7.0 - uTime * 3.5 + vSeed * 20.0));
        float drift = 0.5 + 0.5 * sin(f * 1.7 + uTime * 0.9 + vSeed * 9.0);
        vec3 col = mix(vec3(0.5, 0.05, 1.0), vec3(1.0, 0.1, 0.6), drift);
        col = mix(col, vec3(1.0, 0.86, 0.55), uFreeCol);
        float core = 0.55 + 0.45 * pow(abs(sin(vTU.y * 3.14159)), 0.6);
        totalEmissiveRadiance += col * uHot * (0.42 + 2.0 * pulse) * core + vec3(1.0, 0.9, 1.0) * uFlash;
        float tip = 1.0 - uFade * 1.02; totalEmissiveRadiance += vec3(1.0, 0.7, 1.0) * smoothstep(tip - 0.03, tip, vTU.x) * step(0.001, uFade) * 3.0;`);
  };
  m.customProgramCacheKey = () => 'gnawThread';
  m.userData.U = U;
  return { mat: m, U };
}

// tubes along point lists. lines: [{ pts: Vector3[], r0, r1, seed, weights?: [[ji(4)], [jw(4)]] per point }]
export function tubes(lines, radial = 6) {
  let nV = 0, nI = 0; const plan = lines.map(L => { const n = Math.max(4, L.seg || L.pts.length * 3); nV += (n + 1) * (radial + 1); nI += n * radial * 6; return n; });
  const pos = new Float32Array(nV * 3), nrm = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), seed = new Float32Array(nV), lenA = new Float32Array(nV), tileA = new Float32Array(nV), idx = new Uint32Array(nI);
  const skinned = lines.some(L => L.w); const ji = skinned ? new Uint16Array(nV * 4) : null, jw = skinned ? new Float32Array(nV * 4) : null;
  let v = 0, ii = 0;
  const T = V3(), N = V3(), Bv = V3(), P = V3(), up = V3(0, 1, 0), tmp = V3();
  lines.forEach((L, li) => {
    const n = plan[li], curve = new THREE.CatmullRomCurve3(L.pts, !!L.closed, 'centripetal'), length = curve.getLength();
    const frames = curve.computeFrenetFrames(n, !!L.closed), base = v, tile = Math.max(1, Math.round(length / (2 * Math.PI * Math.max(L.r0, L.r1) * 2.2)));
    for (let i = 0; i <= n; i++) {
      const t = i / n; curve.getPointAt(t, P);
      const r = (L.r0 + (L.r1 - L.r0) * t) * (L.taper === false ? 1 : 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)));
      N.copy(frames.normals[i]); Bv.copy(frames.binormals[i]); void T; void up; void tmp;
      const wi = L.w ? Math.min(L.w.length - 1, Math.round(t * (L.w.length - 1))) : 0;
      for (let j = 0; j <= radial; j++) {
        const a = j / radial * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const nx = N.x * c + Bv.x * s, ny = N.y * c + Bv.y * s, nz = N.z * c + Bv.z * s;
        pos[v * 3] = P.x + nx * r; pos[v * 3 + 1] = P.y + ny * r; pos[v * 3 + 2] = P.z + nz * r; nrm[v * 3] = nx; nrm[v * 3 + 1] = ny; nrm[v * 3 + 2] = nz;
        uv[v * 2] = t; uv[v * 2 + 1] = j / radial; seed[v] = L.seed ?? li * 0.137; lenA[v] = length; tileA[v] = tile;
        if (L.w) { for (let k = 0; k < 4; k++) { ji[v * 4 + k] = L.w[wi][0][k]; jw[v * 4 + k] = L.w[wi][1][k]; } }
        v++;
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < radial; j++) { const a = base + i * (radial + 1) + j, b = a + radial + 1; idx[ii++] = a; idx[ii++] = b; idx[ii++] = a + 1; idx[ii++] = b; idx[ii++] = b + 1; idx[ii++] = a + 1; }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1)); g.setAttribute('aLen', new THREE.BufferAttribute(lenA, 1)); g.setAttribute('aTile', new THREE.BufferAttribute(tileA, 1));
  if (skinned) { g.setAttribute('skinIndex', new THREE.BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(jw, 4)); }
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  return g;
}
export function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// threads that crawl over a skinned model's surface from a focus point (the snarl's seat inside it)
export function skinThreads(inst, o = {}) {
  const g = inst.mesh.geometry, P = g.attributes.position, Nm = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = P.count;
  g.computeBoundingBox(); const bb = g.boundingBox, size = bb.getSize(V3()), H = Math.max(size.x, size.y, size.z);
  // spatial hash of the vertices
  const cell = H / 40, hash = new Map(), key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i++) { const k = key(P.getX(i), P.getY(i), P.getZ(i)); let a = hash.get(k); if (!a) hash.set(k, a = []); a.push(i); }
  const near = (p) => { let best = -1, bd = 1e9; const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    for (let r = 1; r <= 3 && best < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = hash.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!a) continue; for (const i of a) { const d = (P.getX(i) - p.x) ** 2 + (P.getY(i) - p.y) ** 2 + (P.getZ(i) - p.z) ** 2; if (d < bd) { bd = d; best = i; } } }
    return best; };
  const R = rng(o.seed || 3);
  // focus: given, or the middle of the body a little forward and up
  const F = o.focus ? V3(...o.focus) : V3((bb.min.x + bb.max.x) / 2, bb.min.y + size.y * 0.62, bb.min.z + size.z * 0.62);
  const f0 = near(F), fp = V3(P.getX(f0), P.getY(f0), P.getZ(f0));
  const wOf = i => [[SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)]];
  const off = H * 0.006, lines = [], step = H * 0.03, len = o.len || 26;
  for (let k = 0; k < (o.count || 7); k++) {
    const pts = [], ws = []; let p = fp.clone(), dir = V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), vi = f0;
    for (let s = 0; s < len * (0.6 + R() * 0.7); s++) {
      const nn = V3(Nm.getX(vi), Nm.getY(vi), Nm.getZ(vi)).normalize();
      dir.addScaledVector(nn, -dir.dot(nn)).add(V3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.55)).normalize();
      p.addScaledVector(dir, step); vi = near(p); if (vi < 0) break;
      const q = V3(P.getX(vi), P.getY(vi), P.getZ(vi)), qn = V3(Nm.getX(vi), Nm.getY(vi), Nm.getZ(vi)).normalize();
      p.copy(q); pts.push(q.clone().addScaledVector(qn, off)); ws.push(wOf(vi));
    }
    if (pts.length > 3) lines.push({ pts, r0: H * (o.r || 0.0042), r1: H * (o.r || 0.0042) * 0.35, seed: R(), w: ws, seg: pts.length * 3 });
  }
  // the knot where the snarl sits
  for (let k = 0; k < 3; k++) {
    const pts = [], ws = [], a = V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), b = V3().crossVectors(a, V3(R(), R(), R())).normalize(), rr = H * (0.016 + 0.01 * R());
    for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI * 2; const q = fp.clone().addScaledVector(a, Math.cos(t) * rr).addScaledVector(b, Math.sin(t) * rr).addScaledVector(V3(Nm.getX(f0), Nm.getY(f0), Nm.getZ(f0)), rr * 0.4); pts.push(q); ws.push(wOf(f0)); }
    lines.push({ pts, r0: H * 0.004, r1: H * 0.004, seed: R(), w: ws, closed: true, seg: 40, taper: false });
  }
  const geo = tubes(lines, 5);
  const { mat, U } = threadMaterial({ hot: 0.85, wobble: 0.15 });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.bind(inst.mesh.skeleton, inst.mesh.bindMatrix); mesh.frustumCulled = false;
  const tmpV = V3();
  return {
    mesh, U, update() {},
    focusWorld: () => { tmpV.copy(fp); inst.mesh.applyBoneTransform(f0, tmpV.set(P.getX(f0), P.getY(f0), P.getZ(f0))); inst.mesh.localToWorld(tmpV); return inst.root.parent ? inst.root.parent.worldToLocal(tmpV) : tmpV; },
  };
}

// the snarl: a knot of threads round a socket, with thread legs. o: { size, seed, thing (Object3D in the socket) }
export function makeSnarl(o = {}) {
  const R = rng(o.seed || 7), S = o.size || 0.3, lines = [];
  for (let k = 0; k < 16; k++) { // the knot: tilted loops with a wobble, all round the socket
    const a = V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), b = V3().crossVectors(a, V3(R() - 0.5, R() - 0.5, R() - 0.5)).normalize(), rr = S * (0.42 + 0.18 * R()), pts = [], q = 2 + Math.floor(R() * 3);
    for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, w = 1 + 0.18 * Math.sin(t * q + k); pts.push(V3().addScaledVector(a, Math.cos(t) * rr * w).addScaledVector(b, Math.sin(t) * rr * w).add(V3(0, 0, 0).addScaledVector(V3().crossVectors(a, b), Math.sin(t * q) * S * 0.1))); }
    lines.push({ pts, r0: S * 0.028, r1: S * 0.028, seed: R(), closed: true, seg: 60, taper: false });
  }
  const legs = [];
  for (let k = 0; k < 6; k++) { // thread legs
    const a = k / 6 * Math.PI * 2 + 0.3, dx = Math.cos(a), dz = Math.sin(a), pts = [V3(dx * S * 0.3, -S * 0.1, dz * S * 0.3), V3(dx * S * 0.75, S * 0.15, dz * S * 0.75), V3(dx * S * 1.1, -S * 0.2, dz * S * 1.1), V3(dx * S * 1.25, -S * 0.62, dz * S * 1.25)];
    lines.push({ pts, r0: S * 0.03, r1: S * 0.008, seed: R(), seg: 24 }); legs.push(a);
  }
  for (let k = 0; k < 7; k++) { // loose ends drifting up
    const a = R() * 6.28, pts = [V3(Math.cos(a) * S * 0.3, S * 0.2, Math.sin(a) * S * 0.3), V3(Math.cos(a) * S * 0.5, S * 0.6, Math.sin(a) * S * 0.5), V3(Math.cos(a + 0.6) * S * 0.45, S * (0.9 + R() * 0.4), Math.sin(a + 0.6) * S * 0.45)];
    lines.push({ pts, r0: S * 0.018, r1: S * 0.004, seed: R(), seg: 18 });
  }
  const { mat, U } = threadMaterial({ hot: 1.3, wobble: 1 });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mesh = new THREE.Mesh(tubes(lines, 6), mat); mesh.frustumCulled = false; body.add(mesh);
  // a little cold light in the middle
  const core = new THREE.Mesh(new THREE.SphereGeometry(S * 0.16, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff70f0').multiplyScalar(2.2) })); body.add(core);
  if (o.thing) { body.add(o.thing); }
  body.position.y = S * 0.62;
  let t = 0;
  return {
    root, body, U, mat, legs,
    update(dt, alive = 1, move = 'idle') {
      t += dt; body.rotation.y += dt * 0.6; body.position.y = S * 0.62 + Math.sin(t * 3) * S * 0.05;
      body.scale.setScalar(Math.max(0.001, alive)); U.uFade.value = 1 - alive;
      core.scale.setScalar(0.85 + 0.25 * Math.sin(t * 6));
      void move;
    },
  };
}
