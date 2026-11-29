// Chris's Aethermoor M7 creatures, recoloured for regions 2 to 4 (read from game/src/m7.js and m7data.js, unchanged):
//   Rot-Stag  -> red deer (hind, stag), lake elk (cow, bull), the Elder Hart (three times the size)
//   Wickstoat -> pine marten        Glowcap -> bogcap
// The recolour keeps every painted stroke of the original (its brightness), and lays a new coat colour over it by
// body region. The Rot-Stag's own antlers and halo are cut away and new baked antlers hang on its head bone.
import * as THREE from 'three';
import { loadM7, makeM7 } from '../../m7.js';
import { CLOCK, loadBaked, makeBaked } from './runtime.js';
import { wrapBeast } from './beast.js';
import { loadM7x, makeM7x } from './m7x.js';
const HEAD = [0, 1.3047, 0.4372]; // the Rot-Stag's head bone at rest (heartwood/antlers.src.js builds in this space)

const CUT = new Map();
// The Rot-Stag's antlers, halo and vines are separate pieces of its mesh: keep the body (the largest piece) whole, with
// its ears, and every small piece that sits below yKeep (eyes, mouth); drop the rest. (Cutting by height left stumps.)
function cutGeo(geo, yKeep) {
  if (CUT.has(geo)) return CUT.get(geo);
  const P = geo.attributes.position, I = geo.index, n = P.count, id = new Int32Array(n), weld = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 20000) + ',' + Math.round(P.getY(i) * 20000) + ',' + Math.round(P.getZ(i) * 20000); if (!weld.has(k)) weld.set(k, weld.size); id[i] = weld.get(k); }
  const par = new Int32Array(weld.size).map((_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < I.count; t += 3) { const a = find(id[I.getX(t)]), b = find(id[I.getX(t + 1)]), c = find(id[I.getX(t + 2)]); par[b] = a; par[find(c)] = a; }
  const pieces = new Map();
  for (let t = 0; t < I.count; t += 3) { const r = find(id[I.getX(t)]); let p = pieces.get(r); if (!p) pieces.set(r, p = { tris: [], top: -1e9 }); p.tris.push(t);
    for (let j = 0; j < 3; j++) p.top = Math.max(p.top, P.getY(I.getX(t + j))); }
  const body = [...pieces.values()].sort((a, b) => b.tris.length - a.tris.length)[0], keep = [];
  for (const p of pieces.values()) if (p === body || p.top < yKeep) for (const t of p.tris) keep.push(I.getX(t), I.getX(t + 1), I.getX(t + 2));
  const g = geo.clone(); g.setIndex(keep); CUT.set(geo, g); return g;
}
const C = h => new THREE.Color(h);
// p: { back, belly, leg, mane, rump, spot, bib, cap, glow } colours; z: { legY, bellyY, rumpZ, maneZ, maneY, bibZ, bibY, capY }
function recolourMat(sh, p, z, U) {
  const src = sh.free;
  const m = new THREE.MeshStandardMaterial({ map: src.map, normalMap: src.normalMap, aoMap: src.aoMap, roughnessMap: src.roughnessMap || null, metalnessMap: src.metalnessMap || null, roughness: src.roughnessMap ? 1 : 0.85, metalness: src.metalnessMap ? src.metalness : 0, side: THREE.DoubleSide, emissiveMap: p.glow ? src.emissiveMap : null, emissive: p.glow ? C(p.glow) : C('#000') });
  const UU = { ...U, cBack: { value: C(p.back) }, cBelly: { value: C(p.belly) }, cLeg: { value: C(p.leg) }, cMane: { value: C(p.mane || p.back) }, cRump: { value: C(p.rump || p.belly) }, cSpot: { value: C(p.spot || p.back) }, cBib: { value: C(p.bib || p.belly) }, cCap: { value: C(p.cap || p.back) }, cFace: { value: C(p.face || p.back) },
    zD: { value: new THREE.Vector4(z.rumpTop ?? 9, p.face ? (z.faceZ ?? 0.5) : 9, z.bibLow ?? -9, z.faceY ?? 1.1) }, uPelt: { value: new THREE.Vector2(...(p.pelt || [0.3, 1.25])) },
    zA: { value: new THREE.Vector4(z.legY ?? 0.7, z.bellyY ?? 0.85, z.rumpZ ?? -0.55, z.rumpY ?? 0.95) }, zB: { value: new THREE.Vector4(z.maneZ ?? 0.2, z.maneY ?? 1.05, z.bibZ ?? 9, z.bibY ?? -9) }, zC: { value: new THREE.Vector4(z.capY ?? 9, z.tailZ ?? -9, p.kind === 'cap' ? 1 : 0, z.maneTo ?? 9) }, uKeep: { value: p.keep ? 1 : 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, UU);
    s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = `uniform float uCurse, uHit, uFree, uTime, uBright, uKeep; uniform vec3 cBack, cBelly, cLeg, cMane, cRump, cSpot, cBib, cCap, cFace; uniform vec4 zA, zB, zC, zD; uniform vec2 uPelt; varying vec3 vRest;
      float c2h(vec3 p){ p=fract(p*0.3183+.1)*17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float c2n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(c2h(i),c2h(i+vec3(1,0,0)),f.x),mix(c2h(i+vec3(0,1,0)),c2h(i+vec3(1,1,0)),f.x),f.y),mix(mix(c2h(i+vec3(0,0,1)),c2h(i+vec3(1,0,1)),f.x),mix(c2h(i+vec3(0,1,1)),c2h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      ` + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 o = diffuseColor.rgb; float L = dot(o, vec3(0.3, 0.59, 0.11));
          float purple = smoothstep(0.01, 0.08, o.b - o.g) * smoothstep(0.35, 0.1, L);
          vec3 coat = cBack;
          coat = mix(coat, cBelly, smoothstep(zA.y, zA.y - 0.18, vRest.y) * step(zA.x, vRest.y));
          coat = mix(coat, cLeg, smoothstep(zA.x + 0.06, zA.x - 0.06, vRest.y));
          coat = mix(coat, cRump, smoothstep(zA.z + 0.08, zA.z - 0.04, vRest.z) * smoothstep(zA.w - 0.15, zA.w, vRest.y) * smoothstep(zD.x + 0.06, zD.x - 0.06, vRest.y));
          coat = mix(coat, cMane, smoothstep(zB.x - 0.05, zB.x + 0.08, vRest.z) * smoothstep(zB.y - 0.08, zB.y + 0.05, vRest.y) * smoothstep(zC.w + 0.05, zC.w - 0.04, vRest.z));
          coat = mix(coat, cBib, smoothstep(zB.z - 0.03, zB.z + 0.05, vRest.z) * smoothstep(zB.w + 0.05, zB.w - 0.03, vRest.y) * smoothstep(zD.z - 0.03, zD.z + 0.03, vRest.y));
          coat = mix(coat, cFace, smoothstep(zD.y - 0.04, zD.y + 0.06, vRest.z) * smoothstep(zD.w - 0.06, zD.w + 0.04, vRest.y));
          coat = mix(coat, cLeg, smoothstep(zC.y + 0.05, zC.y - 0.1, vRest.z));
          if (zC.z > 0.5) { coat = mix(cBelly, cCap, smoothstep(zC.x - 0.03, zC.x + 0.02, vRest.y)); coat = mix(coat, cSpot, smoothstep(0.4, 0.6, L) * step(zC.x, vRest.y)); }
          coat = mix(coat, cSpot, purple * 0.7);
          vec3 base = uKeep > 0.5 ? o : coat * (uPelt.x + uPelt.y * pow(L, 0.75));
          float BL = dot(base, vec3(0.3, 0.59, 0.11));
          vec3 bruised = mix(vec3(BL) * vec3(0.5, 0.36, 0.66), base * vec3(0.55, 0.36, 0.72), 0.3) * 0.6;
          diffuseColor.rgb = mix(base, bruised, uCurse) * uBright; }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float vn = abs(c2n(vRest * 7.0) - 0.5) + 0.35 * abs(c2n(vRest * 19.0) - 0.5);
        float vein = smoothstep(0.035, 0.0, vn) * smoothstep(0.2, 0.6, c2n(vRest * 2.0 + 3.0));
        float pulse = 0.65 + 0.35 * sin(uTime * 2.6 + vRest.y * 7.0 + vRest.z * 5.0);
        totalEmissiveRadiance *= (1.0 - uCurse * 0.4);
        totalEmissiveRadiance += vec3(1.0, 0.14, 0.78) * vein * uCurse * 1.8 * pulse + vec3(1.0, 0.82, 0.5) * uFree * 0.3 + vec3(1.0, 0.85, 1.0) * uHit;`)
      .replace('#include <opaque_fragment>', `{ float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6);
        outgoingLight += mix(vec3(0.42, 0.40, 0.48) * 0.35, vec3(0.62, 0.2, 0.95) * 0.5, uCurse) * fr; }
        #include <opaque_fragment>`);
  };
  if (p.normalK != null && m.normalMap) m.normalScale.set(p.normalK, p.normalK);
  m.customProgramCacheKey = () => 'm7re';
  return m;
}

// e: catalog entry with m7, palette, zones, cut (y), antlers ({ data }), plan 'quad' | 'cap'
export async function makeM7Beast(e, o = {}) {
  if (e.m7src === 'coven') await loadM7x(e.m7); else await loadM7();
  let A = null, kb = 0;
  if (e.antlers) { const data = (await e.antlers()).default; A = await loadBaked(data, o.small); kb = Math.round(JSON.stringify(data).length / 1024); }
  return makeM7BeastNow(e, A, o, kb);
}
// after loadM7() (and the antlers' loadBaked), made at once
export function makeM7BeastNow(e, A, o = {}, kb = 0) {
  const m = e.m7src === 'coven' ? makeM7x(e.m7, 1) : makeM7(e.m7, 1);
  if (e.plan === 'm7walker') e = { ...e, P: { ...e.P, boneNames: Object.keys(m.bones) } };
  if (e.m7src === 'coven') kb += m.sh.kb;
  const U = { uCurse: { value: 1 }, uHit: { value: 0 }, uFree: { value: 0 }, uTime: CLOCK, uBright: { value: o.bright ?? 1 } };
  if (e.cut) m.mesh.geometry = cutGeo(m.mesh.geometry, 1.4);
  m.mesh.material = recolourMat(m.sh, e.palette, e.zones || {}, U);
  const inst = { root: new THREE.Group(), mesh: m.mesh, bones: m.bones, U };
  inst.root.add(m.mesh);
  if (e.jaw != null && m.bones.jaw) { m.bones.jaw.rotation.x += e.jaw; if (m.bones.jaw.userData.r0) m.bones.jaw.userData.r0.x += e.jaw; } // close the mouth
  for (const b of Object.values(m.bones)) b.userData.s0 = new THREE.Vector3(1, 1, 1);
  const subs = []; let extraTris = 0, hiTris = 0;
  if (A) {
    const a = makeBaked(A, { bright: o.bright });
    a.root.position.set(-HEAD[0], -HEAD[1], -HEAD[2]); m.bones.head.add(a.root); subs.push(a);
    extraTris = A.meta.tris; hiTris = A.meta.hiTris;
  }
  const geo = m.mesh.geometry, tris = geo.index.count / 3 + extraTris;
  const top = subs.length ? Math.max(1.49, subs[0].meta.box[4]) : e.cut ? 1.49 : m.sh.height;
  return wrapBeast(inst, e, { height: top * (e.scale || 1), tris, hiTris, kb }, subs);
}
