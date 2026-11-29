// ship.js: Noi's airship, Coven's Skiff (skiff-data.js, baked by Coven's tools/flight-bake-ship.mjs), drawn with this
// game's three.js. Why the Skiff: the lore asks for a small, old, much-mended ship that needs only her captain and has
// room for two passengers. The Skiff is the smallest of Coven's six (8 m, a crew of four at most), the captain's first
// ship, and the one that out-climbs everything: right for a man who has been flying lower every year and hates it.
//
// Added here: she is much-mended (odd planks and patches painted into her hull), her bow lamp is always lit (he will not
// fly dark), her sunstone glows with the charge the great altars give her (ship.charge(0..10)), she sways and bobs as
// she hovers, her flag stirs, and she has a gangplank that lowers to the ground on her starboard side.
//
//   const ship = makeShip();  scene.add(ship.root);  ship.update(dt, t)
//   ship.root.position: her deck amidships.  ship.root.rotation.y: 0 = bow to +z.
//   ship.spot(x, y, z, out)  a point in her own measure (x to port, y up, z to the bow) in the world
//   ship.plank(k)  0 stowed .. 1 lowered;  ship.plankFoot(out) and ship.plankTop(out): its ends in the world
import * as THREE from 'three';
import D from './skiff-data.js';

const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export const SHIP = { length: D.length, beam: D.beam, keel: D.hull.keel, railH: D.hull.railH, tris: D.triangles };
// where things are aboard (her own measure): the wheel, the two witches' places at the rail, the gangplank's side
export const ABOARD = { wheel: [0, 0, -3.05], io: [0.55, 0, 1.0], kore: [-0.5, 0, 0.35], noiDeck: [0.3, 0, -2.6], plankZ: -0.9, plankSide: -1 };
export const HOVER = 0.55;              // how far her keel hangs above the landing ground

function picture(src, mend) {
  const t = new THREE.Texture(), im = new Image(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  im.onload = () => {
    if (!mend) { t.image = im; t.needsUpdate = true; return; }
    // much-mended: a few planks swapped for odd new ones, a tarred patch or two, and rows of nail heads
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const rowH = c.height / 4;
    for (let k = 0; k < 7; k++) {
      const row = Math.floor(r() * 4), x = r() * c.width, w = c.width * (0.12 + r() * 0.2), y = row * rowH + 1, h = rowH - 2;
      g.globalCompositeOperation = 'multiply'; g.fillStyle = ['#d8b890', '#b89a7a', '#9a8a78', '#c9a27a'][k % 4]; g.fillRect(x, y, w, h);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(30,20,12,.55)'; g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
      g.fillStyle = 'rgba(25,18,12,.8)'; for (let n = 2; n < h - 1; n += 4) { g.fillRect(x + 2, y + n, 1, 1); g.fillRect(x + w - 3, y + n, 1, 1); }
    }
    for (let k = 0; k < 2; k++) { g.fillStyle = 'rgba(20,16,14,.55)'; const x = r() * c.width, y = r() * c.height; g.beginPath(); g.ellipse(x, y, 9 + r() * 8, 4 + r() * 3, 0, 0, 7); g.fill(); }
    t.image = c; t.needsUpdate = true;
  };
  im.src = src; return t;
}

let looks = null;
function materials() {
  if (looks) return looks;
  const P = D.pics, tx = { planks: picture(P.planks, true), deck: picture(P.deck), band: picture(P.band), parts: picture(P.parts), plates: picture(P.plates) };
  tx.parts.wrapS = tx.parts.wrapT = THREE.ClampToEdgeWrapping;
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ side: THREE.DoubleSide, roughness: 0.82, metalness: 0 }, o));
  looks = {
    hull: M({ map: tx.planks }), plates: M({ map: tx.plates, color: 0xc8c8cc, metalness: 0.3, roughness: 0.6 }), deck: M({ map: tx.deck }),
    band: M({ map: tx.band, color: 0xd8d2cc, metalness: 0.45, roughness: 0.5 }), brass: M({ color: 0xb48c40, metalness: 0.8, roughness: 0.38 }),
    bronze: M({ color: 0x8a5e2c, metalness: 0.4, roughness: 0.55 }), wood: M({ map: tx.deck, color: 0xc49a74 }), rope: M({ color: 0x8a6a48, roughness: 0.95 }),
    dark: M({ color: 0x140b06 }), canvas: M({ map: tx.parts, roughness: 0.9 }), parts: M({ map: tx.parts, alphaTest: 0.45, emissiveMap: tx.parts, emissive: 0x000000 }),
    crystal: M({ color: 0xffa23a, emissive: 0xff8a20, emissiveIntensity: 0.3, roughness: 0.25 }), gem: M({ map: tx.parts, emissive: 0x4a2400 }),
    flag: M({ vertexColors: true, roughness: 0.9 }),
    lampGlass: new THREE.MeshBasicMaterial({ color: 0xffd08a }), iron: M({ color: 0x24201c, metalness: 0.6, roughness: 0.5 }),
  };
  return looks;
}

// a ship's lantern: an iron cap and frame round a lit glass, on a short post
function lantern(L, post) {
  const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.2, 10), L.lampGlass);
  glass.position.y = post + 0.12; g.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.1, 10), L.iron); cap.position.y = post + 0.27; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 12), L.iron); ring.position.y = post + 0.34; g.add(ring);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.03, 10), L.iron); base.position.y = post + 0.01; g.add(base);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.012), L.iron), a = k * Math.PI / 2 + Math.PI / 4; b.position.set(Math.cos(a) * 0.085, post + 0.12, Math.sin(a) * 0.085); g.add(b); }
  if (post > 0) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, post, 8), L.wood); p.position.y = post / 2; g.add(p); }
  return { g, glass };
}

export function makeShip(o = {}) {
  const L = materials(), root = new THREE.Group(); root.name = 'airship';
  const body = new THREE.Group(); root.add(body);                      // sways and bobs inside root
  const k = D.reach / 32767; let tris = 0, flag = null;
  for (const [key, P] of Object.entries(D.parts)) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(new Int16Array(bytes(P.pos))); for (let i = 0; i < pos.length; i++) pos[i] *= k;
    const n8 = new Int8Array(bytes(P.nor)), nor = new Float32Array(P.corners * 3); for (let i = 0; i < P.corners; i++) { nor[i * 3] = n8[i * 4] / 127; nor[i * 3 + 1] = n8[i * 4 + 1] / 127; nor[i * 3 + 2] = n8[i * 4 + 2] / 127; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bytes(P.uv)), 2));
    if (P.col) { const c8 = new Uint8Array(bytes(P.col)), col = new Float32Array(c8.length); for (let i = 0; i < c8.length; i++) col[i] = c8[i] / 255; g.setAttribute('color', new THREE.BufferAttribute(col, 4)); }
    g.setIndex(new THREE.BufferAttribute(P.wide ? new Uint32Array(bytes(P.idx)) : new Uint16Array(bytes(P.idx)), 1));
    const m = new THREE.Mesh(g, L[key] || L.wood); m.name = 'ship_' + key; body.add(m); tris += g.index.count / 3;
    if (key === 'flag') { flag = m; flag.userData.rest = pos.slice(); }
  }
  // her lanterns: the bow lamp (always lit, with the only light she carries), the stern lamp and two at her sides
  const lamps = [];
  for (const [at, post] of [[[0, D.hull.railH - 0.02, 3.0], 0.5], [[0, 0.42, -3.92], 0.42], [[1.18, 0.02, 0.75], 0.4], [[-1.18, 0.02, 0.75], 0.4]]) {
    const l = lantern(L, post); l.g.position.fromArray(at); body.add(l.g); lamps.push(l);
  }
  const bowLight = new THREE.PointLight(0xffc27a, 6, 16, 1.6); bowLight.position.set(0, D.hull.railH + 0.62, 3.0); body.add(bowLight);
  // the sunstone's glow: soft halos over her crystals (dim at the start; brighter with every great altar lit)
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
  const glows = D.glows.map((q) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: new THREE.Color(q[4], q[5], q[6]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(q[0], q[1], q[2]); s.userData.size = q[3]; body.add(s); return s; });
  const lampHalos = lamps.map((l) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffb860, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })); s.scale.setScalar(0.9); l.glass.add(s); return s; });
  // the gangplank: boards between two rails, hinged at her starboard rail; it swings out and down to the ground
  const plank = new THREE.Group(), PL = 4.2, PW = 0.62; plank.name = 'gangplank';
  { const boards = new THREE.Mesh(new THREE.BoxGeometry(PW, 0.05, PL), L.wood); boards.position.z = PL / 2; plank.add(boards);
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.02, 0.03, 0.05), L.dark); c.position.set(0, 0.035, 0.25 + i * 0.45); plank.add(c); }
    for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, PL, 6), L.rope); r.rotation.x = Math.PI / 2; r.position.set(sx * PW / 2, 0.42, PL / 2); plank.add(r);
      for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.42, 6), L.wood); st.position.set(sx * PW / 2, 0.21, 0.2 + i * 1.25); plank.add(st); } } }
  const hingeX = ABOARD.plankSide * (D.beam / 2 - 0.05), hinge = new THREE.Group(); hinge.position.set(hingeX, D.hull.railH - 0.06, ABOARD.plankZ); hinge.add(plank); body.add(hinge);
  hinge.rotation.y = ABOARD.plankSide < 0 ? -Math.PI / 2 : Math.PI / 2;  // the plank points out of her side
  const S = { charge: 0, plank: 0, plankDrop: 0.6, t: 0, sway: 1 };
  const ship = {
    root, body, tris: tris + 200, lamps, bowLight,
    spot(x, y, z, out) { return (out || new THREE.Vector3()).set(x, y, z).applyMatrix4(body.matrixWorld); },
    // the angle the plank must drop to reach the ground below its hinge
    setPlankDrop(groundY) { root.updateMatrixWorld(true); const h = new THREE.Vector3(); hinge.getWorldPosition(h); const d = Math.max(0.2, h.y - groundY); S.plankDrop = Math.asin(Math.min(0.95, d / PL)); },
    plank(kk) { S.plank = kk; plank.rotation.x = kk * S.plankDrop + (1 - kk) * -Math.PI / 2 * 0.98; plank.visible = kk > 0.01; },
    plankFoot(out) { root.updateMatrixWorld(true); return plank.localToWorld((out || new THREE.Vector3()).set(0, 0.03, PL - 0.15)); },
    plankTop(out) { root.updateMatrixWorld(true); return plank.localToWorld((out || new THREE.Vector3()).set(0, 0.03, 0.2)); },
    plankPoint(f, out) { root.updateMatrixWorld(true); return plank.localToWorld((out || new THREE.Vector3()).set(0, 0.03, 0.2 + f * (PL - 0.35))); },
    charge(n) { S.charge = Math.max(0, Math.min(10, n)); },             // how many great altars are lit (0 to 10)
    sway(k) { S.sway = k; },
    update(dt, t) {
      S.t += dt; const sw = S.sway;
      body.position.y = Math.sin(S.t * 0.9) * 0.07 * sw; body.rotation.z = Math.sin(S.t * 0.7) * 0.022 * sw; body.rotation.x = Math.sin(S.t * 0.53 + 1) * 0.012 * sw;
      const c = 0.25 + S.charge * 0.075;                                 // sunstone: 0.25 at the start, 1 with all ten lit
      L.crystal.emissiveIntensity = 0.25 + c * 1.1 + Math.sin(S.t * 1.7) * 0.05;
      for (const g of glows) { const s = g.userData.size * (1.2 + c * 1.6) * (1 + Math.sin(S.t * 2.1) * 0.04); g.scale.set(s, s, s); g.material.opacity = 0.25 + c * 0.6; }
      const fl = 1 + Math.sin(S.t * 13) * 0.05 + Math.sin(S.t * 31) * 0.03; bowLight.intensity = 6 * fl; for (const h of lampHalos) h.material.opacity = 0.65 + 0.15 * fl;
      if (flag) { const p = flag.geometry.attributes.position, r = flag.userData.rest; for (let i = 0; i < p.count; i++) { const z = r[i * 3 + 2], y = r[i * 3 + 1]; p.array[i * 3] = r[i * 3] + Math.sin(S.t * 4 + z * 3 + y) * 0.05 * Math.max(0, -z - 2.5 + 1.5); } p.needsUpdate = true; }
    },
  };
  ship.plank(0); ship.update(0, 0);
  return ship;
}
