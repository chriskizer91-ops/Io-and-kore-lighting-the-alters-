// The wall kit's viewer page (kit-viewer.html): every piece on its own, and every place's wall on a sample region.
//   #pieces             all the pieces side by side
//   #piece-<name>       one piece, turning (thicket, thicket-drowned, trunk, ruinwall, rockface, rockface-red, deadfall,
//                       stumps, iceblock, seastack, pinewall)
//   #wall-<place>       that place's wall round a sample region with a shape that fits no circle (places.js ids)
//   Baked pieces (bake/): #piece-<name>-close (near model up close), #piece-<name>-clay (normal map and occlusion only,
//   no colour), #piece-<name>-maps (the baked maps). Options after a '?', joined by '&': game (the game's own
//   exposure, darker than this page's), a=<angle> (hold the camera still at that angle), r=, y=, ty= (-close and -clay:
//   the camera's distance, height and the height it looks at), rocks (wall views: look at a
//   rock face from 40 m, then turn round it; piece=<name> picks another baked piece).
import * as THREE from 'three';
import { World, U } from '../world.js';
import { PIECES, buildWall, shapeGround } from './wallkit.js';
import { PLACES } from './places.js';
import { makeRegion, borderDist } from './region.js';
import { WindFX } from './wind.js';
import { fbm, noise } from '../noise.js';
import { bakedMaterial, bakedTextures } from './bake/baked.js';

// ground colours for the sample regions (low, high), linear
const GROUND = {
  home: [[0.05, 0.12, 0.05], [0.12, 0.11, 0.15]], mirrormere: [[0.05, 0.1, 0.07], [0.1, 0.1, 0.13]], bogmire: [[0.06, 0.08, 0.04], [0.08, 0.09, 0.06]],
  heartwood: [[0.04, 0.09, 0.04], [0.07, 0.1, 0.06]], northwood: [[0.03, 0.07, 0.05], [0.08, 0.08, 0.1]], harvest: [[0.14, 0.12, 0.06], [0.16, 0.17, 0.12]],
  stormwall: [[0.1, 0.1, 0.09], [0.12, 0.12, 0.14]], frostcrown: [[0.5, 0.55, 0.65], [0.7, 0.74, 0.82]], mesas: [[0.22, 0.1, 0.06], [0.3, 0.14, 0.08]],
  glass: [[0.3, 0.25, 0.16], [0.36, 0.3, 0.2]], heartisle: [[0.08, 0.12, 0.06], [0.1, 0.12, 0.1]],
};

const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(W, H); renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const [hashMain, hashOpt = ''] = location.hash.slice(1).split('?'), OPT = Object.fromEntries(hashOpt.split('&').filter(Boolean).map(kv => { const [k, v = '1'] = kv.split('='); return [k, v]; }));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = OPT.game ? 1.15 : 2.0; /* brighter than the game's night, to see the shapes (?game: the game's own) */ document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#14112a');
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 4000);
const mat = World.prototype.propMaterial.call({});
U.uFogDensity.value = 0.0016;
const label = document.getElementById('label');
const hash = hashMain || 'pieces';
let tris = 0, orbit = { r: 20, y: 6, ty: 3, spin: 0.25, a: 0.6 };
const t0 = performance.now();

function plinth(r) { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#221c38' })); scene.add(m); }
const bakeOf = (P, kind) => P.bakedFor ? P.bakedFor(kind || undefined) : P.baked; // a piece may have one bake per kind (thicket)
function pieceMesh(name, kind, lod = 0, o = {}) { const P = PIECES[name], PB = bakeOf(P, kind); const g = P.build(lod, kind, 11).build(); tris += g.userData.tris;
  const m = PB && (o.clay || o.view) ? bakedMaterial(PB, { kind, ...o }) : (P.material && P.material(kind)) || mat; return { mesh: new THREE.Mesh(g, m), tris: g.userData.tris, P }; }
const fmt = n => n.toLocaleString('en-GB');
const NAMES = [['thicket', 'briar', 'Thicket (briar)'], ['thicket', 'drowned', 'Thicket (drowned)'], ['trunk', null, 'Ancient trunk'], ['ruinwall', null, 'Ruin wall'],
  ['rockface', null, 'Rock face'], ['rockface', 'red', 'Rock face (red)'], ['deadfall', null, 'Deadfall'], ['stumps', null, 'Drowned stumps'], ['iceblock', null, 'Ice blocks'],
  ['seastack', null, 'Sea stack'], ['pinewall', null, 'Dense pine (valley kit)']];

if (hash === 'pieces') {
  let x = 0; const rows = [];
  for (const [n, k, name] of NAMES) { if (n === 'trunk' || n === 'seastack') continue; const { mesh, tris: t } = pieceMesh(n, k); mesh.position.x = x; scene.add(mesh); rows.push(`${name}: ${t.toLocaleString()}`); x += 14; }
  plinth(90); orbit = { r: 78, y: 22, ty: 3, spin: 0, a: Math.PI / 2, cx: (x - 14) / 2 };
  label.innerHTML = `<b>The wall kit</b> (without the two giants)<br>${rows.join(' · ')} triangles`;
} else if (hash.startsWith('piece-')) {
  let id = hash.slice(6), mode = ''; for (const m of ['close', 'clay', 'maps']) if (id.endsWith('-' + m)) { mode = m; id = id.slice(0, -m.length - 1); }
  const e = NAMES.find(([n, k]) => (k ? n + '-' + k : n) === id) || NAMES[0], P0 = PIECES[e[0]], D = bakeOf(P0, e[1]);
  if (mode === 'maps' && D) { // the baked maps, flat: colour, normal, occlusion (red) with moss (green)
    const T = bakedTextures(D); scene.background = new THREE.Color('#0d0816'); renderer.toneMapping = THREE.NoToneMapping;
    [[T.col, 'colour'], [T.nrm, 'normal map'], [T.mask, 'occlusion (red) and moss (green)']].forEach(([t, n], i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShaderMaterial({ uniforms: { map: { value: t } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor=vec4(texture2D(map,vUv).rgb,1.); }' })); /* the stored values, as they are */ q.position.set((i - 1) * 10.6, 5, 0); scene.add(q); });
    orbit = { r: 21, y: 5, ty: 5, spin: 0, a: Math.PI / 2 }; // the planes face +z
    label.innerHTML = `<b>${e[2]}: the baked maps</b><br>colour ${D.meta.maps.col}² · normal map ${D.meta.maps.nx}² · occlusion and moss ${D.meta.maps.ao}² · ${D.meta.texelsPerMetre} texels a metre on the ${D.meta.maps.col}² maps`;
  } else {
    const o = mode === 'clay' ? { clay: true } : OPT.view ? { view: OPT.view } : {};
    const { mesh, tris: t, P } = pieceMesh(e[0], e[1], 0, o); scene.add(mesh); plinth(40);
    const tall = P.tall; orbit = { r: Math.max(14, tall * 1.6), y: tall * 0.55, ty: tall * 0.4, spin: 0.25, a: 0.5 };
    if (D) orbit = { ...orbit, a: -1.25, spin: 0.08 }; // baked pieces: start from the side that faces the region's middle (-z)
    for (const k of ['r', 'y', 'ty']) if (OPT[k]) orbit[k] = +OPT[k]; // (another distance and height, if asked)
    let farTxt = '';
    if (mode !== 'close' && mode !== 'clay') { const far = pieceMesh(e[0], e[1], 1, o); far.mesh.position.x = ((P.wide || 8) * 1.5 + 4) * (D ? -1 : 1); scene.add(far.mesh); orbit.cx = far.mesh.position.x / 2; farTxt = ` · far (right): ${fmt(far.tris)}`; }
    else { orbit = { r: +(OPT.r || 9.5), y: +(OPT.y || 4.2), ty: +(OPT.ty || 4.6), spin: 0.12, a: -Math.PI / 2 - 0.35 }; } // (r=, y=, ty=: another distance and height)
    label.innerHTML = `<b>${e[2]}${mode === 'clay' ? ' (clay: its normal map and occlusion only)' : mode === 'close' ? ' up close' : ''}</b><br>` +
      (D ? `source model: ${fmt(D.meta.hiTris)} triangles, baked onto near: ${fmt(t)}${farTxt}<br>` : `near: ${fmt(t)} triangles${farTxt}<br>`) + `stops you within about ${P.solid} m of its middle`;
  }
} else if (hash.startsWith('wall-')) {
  const place = PLACES[hash.slice(5)] || PLACES.mirrormere;
  // a sample region about 320 m across, its border wobbling the way a coast or ridge would
  const border = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, r = 160 * (1 + 0.16 * (fbm(Math.cos(a) * 1.3 + 4, Math.sin(a) * 1.3, 3) - 0.5) * 2); border.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const region = makeRegion({ id: place.id, border, style: place.style, walls: place.walls });
  const WL = 0, base = (x, z) => 2 + 3 * fbm(x * 0.01, z * 0.01, 3);
  const ground = shapeGround(region, base, WL);
  const G = new THREE.PlaneGeometry(520, 520, 260, 260); G.rotateX(-Math.PI / 2);
  const P = G.attributes.position, col = new Float32Array(P.count * 3), pal = GROUND[place.id] || GROUND.home;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), h = ground(x, z); P.setY(i, h);
    const t = Math.max(0, Math.min(1, (h - 4) / 60)), n = 0.8 + 0.4 * noise(x * 0.05, z * 0.05), c = [0, 1, 2].map(k => (pal[0][k] + (pal[1][k] - pal[0][k]) * t) * n);
    col.set(h < WL - 0.5 ? [0.02, 0.03, 0.04] : c, i * 3);
  }
  G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(P.count), 1)); G.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(P.count), 1));
  G.computeVertexNormals(); scene.add(new THREE.Mesh(G, mat)); tris += 260 * 260 * 2;
  if (place.walls.some(l => l.shape && /water|river|shore/.test(l.shape)) || place.walls.some(l => l.force === 'current')) {
    const wg = new THREE.PlaneGeometry(520, 520); wg.rotateX(-Math.PI / 2); const w = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: '#0b1424', transparent: true, opacity: 0.85 })); w.position.y = WL; scene.add(w);
  }
  const wall = buildWall(region, ground, mat, { waterLine: WL }); scene.add(wall.group); tris += wall.tris;
  const fx = new WindFX({ scene, region, U, groundAt: ground, count: 1200 }); window.__fx = fx;
  orbit = { r: 90, y: 34, ty: 14, spin: 0.05, a: 2.2, cx: 0, look: 150 };
  label.innerHTML = `<b>${place.n}. ${place.name}</b>: its wall on a sample region about 320 m across<br>` +
    place.walls.map(l => `${l.shape || l.piece || l.force}${l.kind ? ' (' + l.kind + ')' : ''}${l.note ? ': ' + l.note : ''}`).join('<br>') +
    `<br>${wall.items.map(i => `${i.n} ${i.piece}${i.hanging ? ` (${i.hanging} on a sheer edge)` : ''}`).join(', ')} · ${(wall.tris / 1e6).toFixed(2)} million triangles in the wall · wind: ${fx.style.label}`;
  window.__wallTick = (dt, t) => fx.update(dt, camera.position, t);
  if (OPT.rocks) { // stand 40 m in from one rock face and look at it
    const rm = wall.group.children.find(m => m.material.userData.baked && (!OPT.piece || m.material.userData.baked === OPT.piece)); if (rm) { // piece=<name>: that piece
      const m4 = new THREE.Matrix4(), p = new THREE.Vector3(); rm.getMatrixAt(+(OPT.i || 3) % rm.count, m4); p.setFromMatrixPosition(m4);
      const toMid = new THREE.Vector3(-p.x, 0, -p.z).normalize(), a = Math.atan2(toMid.z, toMid.x);
      const R = +(OPT.r || 40), gc = ground(p.x + Math.cos(a) * R, p.z + Math.sin(a) * R);
      orbit = { r: R, y: Math.max(p.y + +(OPT.up || 18), gc + 4), ty: p.y + 6, spin: 0, a: a + (+OPT.turn || 0), cx: p.x, cz: p.z, rocks: true };
      window.__rock = { rock: p.toArray().map(v => +v.toFixed(1)), ground: +gc.toFixed(1), orbit };
    }
  }
}
window.__tris = () => tris;

let last = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now; U.uTime.value = t;
  const a = (OPT.a !== undefined ? +OPT.a : orbit.a + t * orbit.spin), cx = orbit.cx || 0, cz = orbit.cz || 0;
  if (orbit.look && !orbit.rocks) { camera.position.set(Math.cos(a) * orbit.r * 0.2, orbit.y, Math.sin(a) * orbit.r * 0.2); camera.lookAt(Math.cos(a) * orbit.look, orbit.ty, Math.sin(a) * orbit.look); }
  else { camera.position.set(cx + Math.cos(a) * orbit.r, orbit.y, cz + Math.sin(a) * orbit.r); camera.lookAt(cx, orbit.ty, cz); }
  U.uCam.value.copy(camera.position);
  if (window.__wallTick) window.__wallTick(dt, t);
  renderer.render(scene, camera);
}
frame();
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
