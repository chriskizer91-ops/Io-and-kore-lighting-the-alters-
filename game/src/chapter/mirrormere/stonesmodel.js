// The three standing stones of the Still Mere, for the game. When the bake is there (./bake/stones.baked.js and
// ./bake/plinths.baked.js, made by ./bake/bake.py from ./bake/pieces/: a source model of millions of triangles baked
// onto light game stones, painted from Chris's stone photos, the signs carved in the stone and inlaid with silver) the
// stones wear it, lit like the valley's props (the edges session's baked material), and their silver glows when the
// rite is answered. Each stone turns on its own pivot (stones[i].pivot); face k of a stone looks along +z after the
// pivot turns -k * 90°.
import * as THREE from 'three';
import STONES_BAKED from './bake/stones.baked.js';
import PLINTHS_BAKED from './bake/plinths.baked.js';
import { bakedGeometry, bakedMaterial } from '../../edges/bake/baked.js';
import { STONES, drawSign } from './glyphs.js';
import { fbm } from '../../noise.js';

const GAP = 2.7;
export function stonesModel(o = {}) {
  return STONES_BAKED ? bakedStones(o) : roughStones(o);
}

// ---- the baked stones: the near model cut in three (one per stone, each round its own upright axis)
function bakedStones(o) {
  const grp = new THREE.Group(), stones = [], lit = { value: o.glow || 0 };
  const base = bakedMaterial(STONES_BAKED), mat = base.clone();
  mat.uniforms = { ...base.uniforms, uLit: lit };
  // the silver inlay (the bake's moss plane) glows, softly, more when the rite is answered
  mat.fragmentShader = 'uniform float uLit;\n' + base.fragmentShader.replace('gl_FragColor=vec4(fogIt(col,vW),1.);',
    'col+=moss*vec3(0.55,0.85,1.0)*(0.05+1.6*uLit)*(0.85+0.15*sin(uTime*1.7));\n        gl_FragColor=vec4(fogIt(col,vW),1.);');
  mat.needsUpdate = true;
  const G = bakedGeometry(STONES_BAKED, 0), P = G.attributes.position, I = G.index.array, tris = I.length / 3;
  for (let s = 0; s < 3; s++) {
    const cx = (s - 1) * GAP, keep = [];
    for (let t = 0; t < tris; t++) { const x = P.getX(I[t * 3]); if (Math.abs(x - cx) < GAP / 2) keep.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); }
    const g = G.clone(); g.setIndex(keep); g.translate(-cx, 0, 0);
    const mesh = new THREE.Mesh(g, mat), pivot = new THREE.Group(); pivot.position.x = cx; pivot.add(mesh); grp.add(pivot);
    stones.push({ pivot, want: 0 });
  }
  let more = 0;
  if (PLINTHS_BAKED) { const pg = bakedGeometry(PLINTHS_BAKED, 0); grp.add(new THREE.Mesh(pg, bakedMaterial(PLINTHS_BAKED))); more = pg.index.count / 3; }
  return { grp, stones, tris: tris + more, baked: true, update(dt, t, l) { lit.value += (l - lit.value) * Math.min(1, dt); } };
}

// ---- a first, rough stand-in (used only until the bake is made)
function roughStones(o) {
  const grp = new THREE.Group(), stones = [], lit = { value: o.glow || 0 }; let tris = 0;
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#58706a', roughness: 0.95, flatShading: true });
  for (let i = 0; i < 3; i++) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    const img = g.createImageData(1024, 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 1024; x++) { const n = fbm(x * 0.02 + i * 9, y * 0.02, 4), k = (y * 1024 + x) * 4; img.data[k] = 92 + n * 60; img.data[k + 1] = 112 + n * 60; img.data[k + 2] = 106 + n * 56; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    const e = document.createElement('canvas'); e.width = 1024; e.height = 256; const ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 1024, 256);
    STONES[i].forEach((k, f) => { drawSign(g, k, f * 256 + 58, 70, 140, { stroke: '#2a3634', w: 12 }); drawSign(g, k, f * 256 + 58, 70, 140, { stroke: '#cfe6ee', w: 4 }); drawSign(ge, k, f * 256 + 58, 70, 140, { stroke: '#fff', w: 5 }); });
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const em = new THREE.CanvasTexture(e);
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: new THREE.Color('#bfeaff'), emissiveMap: em, emissiveIntensity: 0.1 });
    const h = 2.3 + i * 0.18 * (i === 1 ? 1.6 : 1), geo = new THREE.CylinderGeometry(0.42, 0.5, h, 4, 12, false); geo.rotateY(Math.PI / 4);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let v = 0; v < p.count; v++) { const x = p.getX(v), y = p.getY(v), z = p.getZ(v), r = Math.hypot(x, z) || 1, n = fbm(x * 3 + i, y * 2, 3) * 0.06; p.setX(v, x * (1 + n / r)); p.setZ(v, z * (1 + n / r)); if (y > h / 2 - 0.01) p.setY(v, y - 0.25 + Math.sin(x * 4 + i) * 0.1); }
    // the four sides in order, face 0 toward +z
    for (let v = 0; v < p.count; v++) { const a = (Math.atan2(p.getX(v), p.getZ(v)) / (Math.PI * 2) + 1.125) % 1; uv.setX(v, 1 - a); }
    geo.computeVertexNormals(); geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, mat), pivot = new THREE.Group(); pivot.position.set((i - 1) * GAP, 0.3, 0); pivot.add(mesh);
    const pl = new THREE.CylinderGeometry(0.85, 0.95, 0.35, 10); pl.translate((i - 1) * GAP, 0.12, 0); grp.add(new THREE.Mesh(pl, plinthMat));
    grp.add(pivot); stones.push({ pivot, want: 0, mat }); tris += geo.index.count / 3 + 40;
  }
  return { grp, stones, tris, update(dt, t, l) { lit.value += (l - lit.value) * Math.min(1, dt); for (const s of stones) s.mat.emissiveIntensity = 0.08 + 1.4 * lit.value; } };
}
export { GAP };
