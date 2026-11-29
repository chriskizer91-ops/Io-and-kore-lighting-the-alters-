// landing.js: a landing spot: a weathered mooring post with iron bands and a carved ten-pointed star on its cap, a coil
// of rope at its foot, and an iron arm with a lamp that stays lit, so Noi can find the place from the air.
// One stands at every place's landing spot (places.js). About 3,000 triangles.
import * as THREE from 'three';

let mats = null;
function looks() {
  if (mats) return mats;
  // weathered wood, drawn in code: grain, cracks and grey sun-bleach
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#5a4634'; g.fillRect(0, 0, 128, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) { const x = r() * 128; g.strokeStyle = `rgba(${30 + r() * 40},${22 + r() * 30},${16 + r() * 20},${0.25 + r() * 0.4})`; g.lineWidth = 0.5 + r() * 1.5; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 2, y); g.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * 128, y = r() * 256; g.strokeStyle = 'rgba(15,10,8,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 20 + r() * 30); g.stroke(); }
  g.fillStyle = 'rgba(150,150,140,.18)'; g.fillRect(0, 0, 128, 256);
  const wood = new THREE.CanvasTexture(c); wood.colorSpace = THREE.SRGBColorSpace; wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  mats = {
    wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.92 }), iron: new THREE.MeshStandardMaterial({ color: 0x2a2622, metalness: 0.55, roughness: 0.55 }),
    rope: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.95 }), glass: new THREE.MeshBasicMaterial({ color: 0xffcf85 }),
    star: new THREE.MeshStandardMaterial({ color: 0xc9a050, metalness: 0.7, roughness: 0.35, emissive: 0x3a2808 }),
  };
  return mats;
}
function haloTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

export function makeLanding() {
  const M = looks(), root = new THREE.Group(); root.name = 'landing'; let tris = 0;
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); root.add(m); tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return m; };
  // the post: slightly crooked, thicker at the foot, with a worn rope groove near the top
  const post = new THREE.LatheGeometry([[0.001, -0.3], [0.17, -0.3], [0.16, 0.2], [0.145, 1.0], [0.14, 1.55], [0.115, 1.62], [0.13, 1.7], [0.14, 1.95], [0.15, 2.02], [0.11, 2.1], [0.001, 2.12]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  { const p = post.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 1.3) * 0.02); p.setZ(i, p.getZ(i) + y * 0.012); } post.computeVertexNormals(); }
  add(post, M.wood);
  for (const y of [0.35, 1.3, 1.92]) { const b = add(new THREE.TorusGeometry(0.152 - (y > 1.5 ? 0.005 : 0), 0.018, 6, 24), M.iron, 0, y, y * 0.012); b.rotation.x = Math.PI / 2; }
  // the cap's ten-pointed star
  { const sh = new THREE.Shape(); for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, rr = k % 2 ? 0.05 : 0.12; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; k ? sh.lineTo(x, y) : sh.moveTo(x, y); }
    const st = add(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), M.star, 0, 2.125, 0.025); st.rotation.x = -Math.PI / 2; }
  // rope wound in the groove, and a coil on the ground
  for (let k = 0; k < 3; k++) { const t = add(new THREE.TorusGeometry(0.128, 0.022, 6, 20), M.rope, 0, 1.6 + k * 0.035, 0.02); t.rotation.x = Math.PI / 2; }
  for (let k = 0; k < 4; k++) { const t = add(new THREE.TorusGeometry(0.28 - k * 0.04, 0.03, 6, 22), M.rope, 0.5, 0.03 + k * 0.045, 0.15); t.rotation.x = Math.PI / 2; }
  { const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 1.6, 0.02), new THREE.Vector3(0.3, 0.9, 0.12), new THREE.Vector3(0.42, 0.25, 0.16), new THREE.Vector3(0.5, 0.2, 0.15)]);
    add(new THREE.TubeGeometry(curve, 20, 0.022, 6), M.rope); }
  // the lamp arm: an iron bracket out of the post, a hook, and a lit lamp hanging from it
  { const arm = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.75, 0.13), new THREE.Vector3(0.0, 1.85, 0.42), new THREE.Vector3(0, 1.82, 0.62)]); add(new THREE.TubeGeometry(arm, 12, 0.018, 6), M.iron);
    const brace = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.4, 0.14), new THREE.Vector3(0, 1.62, 0.35), new THREE.Vector3(0, 1.82, 0.5)]); add(new THREE.TubeGeometry(brace, 10, 0.012, 5), M.iron);
    add(new THREE.TorusGeometry(0.03, 0.006, 5, 12), M.iron, 0, 1.79, 0.62); }
  const lampY = 1.55, lz = 0.62;
  add(new THREE.CylinderGeometry(0.07, 0.08, 0.18, 10), M.glass, 0, lampY, lz);
  add(new THREE.ConeGeometry(0.11, 0.1, 10), M.iron, 0, lampY + 0.14, lz);
  add(new THREE.CylinderGeometry(0.09, 0.085, 0.03, 10), M.iron, 0, lampY - 0.1, lz);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; add(new THREE.BoxGeometry(0.012, 0.2, 0.012), M.iron, Math.cos(a) * 0.078, lampY, lz + Math.sin(a) * 0.078); }
  add(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 4), M.iron, 0, lampY + 0.24, lz);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: 0xffb860, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 }));
  halo.scale.setScalar(1.1); halo.position.set(0, lampY, lz); root.add(halo);
  const light = new THREE.PointLight(0xffc27a, 3, 10, 1.6); light.position.set(0, lampY, lz + 0.05); root.add(light);
  let t = 0;
  return { root, tris: Math.round(tris), light, update(dt) { t += dt; const f = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 27) * 0.03; light.intensity = 3 * f; halo.material.opacity = 0.7 + 0.15 * f; } };
}
