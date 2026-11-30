// The source model (the bake's million-plus triangles) drawn as clay, for the proof pictures (tests/proof.py). It reads
// src/props/.cache/<piece>/ (left there by the bake: meta.json, hi<i>_pos.f32, hi<i>_nrm.i8), so it only works after a
// bake on this machine, opened with file access: source.html#<piece>?r=&y=&ty=&a=&cx=&cz= (the viewer's camera numbers).
import * as THREE from 'three';
import { U, GLSL } from '../../world.js';
const [name, opt = ''] = location.hash.slice(1).split('?'), O = Object.fromEntries(opt.split('&').filter(Boolean).map(kv => kv.split('=')));
const W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.9; document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14112a');
const camera = new THREE.PerspectiveCamera(45, W / H, 0.05, 2000);
const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: GLSL + 'varying vec3 vN; void main(){ vN=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: GLSL + 'varying vec3 vN; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 c=vec3(0.11)*(hemi(n)*2.2+MOON*max(dot(n,uMoonDir),0.)*1.5); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', side: THREE.DoubleSide });
const base = `../.cache/${name}/`, get = f => fetch(base + f).then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); });
const meta = await (await fetch(base + 'meta.json')).json(); let tris = 0;
const groups = O.only ? new Set(O.only.split(',')) : null;
for (let i = 0; i < meta.hiParts.length; i++) {
  const P = meta.hiParts[i]; if (groups && !groups.has(P.group)) continue;
  const pos = new Float32Array(await get(`hi${i}_pos.f32`)), nr = new Int8Array(await get(`hi${i}_nrm.i8`)), Wd = P.nu + 1, idx = new Uint32Array(P.nu * P.nv * 6); let t = 0;
  for (let j = 0; j < P.nv; j++) for (let k = 0; k < P.nu; k++) { const a = j * Wd + k, b = a + 1, c = a + Wd, d = c + 1; idx[t++] = a; idx[t++] = b; idx[t++] = d; idx[t++] = a; idx[t++] = d; idx[t++] = c; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  scene.add(new THREE.Mesh(g, mat)); tris += P.nu * P.nv * 2;
}
const r = +O.r || 3, y = +O.y || 1.5, ty = +O.ty || 0.8, a = +(O.a || 0.7), cx = +(O.cx || 0), cz = +(O.cz || 0);
camera.position.set(cx + Math.cos(a) * r, y, cz - Math.sin(a) * r); camera.lookAt(cx, ty, cz); U.uCam.value.copy(camera.position);
renderer.render(scene, camera);
document.getElementById('label').innerHTML = `<b>${meta.title}: the source model</b><br>${tris.toLocaleString('en-GB')} triangles, as clay (what the bake reads from)`;
window.DONE = true;
