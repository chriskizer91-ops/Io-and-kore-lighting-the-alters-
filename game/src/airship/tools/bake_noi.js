// Bake Coven's Grey Hat (r128, built by its own person kit) into plain data for this game's three.js.
window.BAKE = async function (weight) {
  const npc = await MF_NPC.make('grey-hat-captain', { weight });
  const root = npc.root; root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  const J = npc.model, bones = J.bones, bi = new Map(bones.map((b, i) => [b, i]));
  const b64 = (ta) => { const u = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const rest = bones.map((b) => ({ name: b.name, parent: bi.has(b.parent) ? bi.get(b.parent) : -1, p: b.position.toArray(), q: b.quaternion.toArray(), s: b.scale.toArray() }));
  const texs = {}, meshes = []; let tris = 0;
  const pic = (t) => { if (!t) return null; const id = t.uuid; if (texs[id]) return id; const im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); texs[id] = { url: c.toDataURL('image/webp', 0.86), flipY: t.flipY, w: im.width, h: im.height }; return id; };
  let skel = null;
  // Coven paints most of his clothes by where each point sits on him (front half and back half of one picture), and
  // gives every surface a faint sheen. Both are read off the material's own shader settings here.
  const shaderBits = (m) => { const f = m.onBeforeCompile; if (!f) return {}; const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <tonemapping_fragment>' };
    try { f.call(m, sh, {}); } catch (e) { return {}; } const U = sh.uniforms, v = (k) => (U[k] ? (U[k].value && U[k].value.toArray ? U[k].value.toArray() : U[k].value) : undefined);
    return { proj: /vBindP/.test(sh.fragmentShader) ? { front: v('uFront'), back: v('uBack'), seam: v('uSeam') } : null, sheen: U.uSheenC ? { c: v('uSheenC'), p: v('uSheenP'), k: v('uSheenK') } : null }; };
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.visible) return;
    if (o.name === 'p_glasses') return;                          // no glint where his eyes are: the face stays in shadow
    skel = o.skeleton; const g = o.geometry, P = g.attributes.position, n = P.count;
    // pack: positions int16 over the box, normals int8, uv float16-ish (uint16 over 0..1 with range), skin uint8
    const gc = (A, i, k) => A.array[i * A.itemSize + k];
    const bb = new THREE.Box3().setFromBufferAttribute(P), lo = bb.min.toArray(), span = bb.max.clone().sub(bb.min).toArray().map((v) => v || 1e-6);
    const pos = new Uint16Array(n * 3), nor = new Int8Array(n * 3), uv = new Uint16Array(n * 2), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    const N = g.attributes.normal, UV = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    let ulo = [0, 0], usp = [1, 1];
    if (UV) { let a = [1e9, 1e9], b = [-1e9, -1e9]; for (let i = 0; i < n; i++) { a[0] = Math.min(a[0], UV.getX(i)); a[1] = Math.min(a[1], UV.getY(i)); b[0] = Math.max(b[0], UV.getX(i)); b[1] = Math.max(b[1], UV.getY(i)); } ulo = a; usp = [b[0] - a[0] || 1, b[1] - a[1] || 1]; }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = Math.round((gc(P, i, k) - lo[k]) / span[k] * 65535);
      for (let k = 0; k < 3; k++) nor[i * 3 + k] = Math.round(gc(N, i, k) * 127);
      if (UV) { uv[i * 2] = Math.round((UV.getX(i) - ulo[0]) / usp[0] * 65535); uv[i * 2 + 1] = Math.round((UV.getY(i) - ulo[1]) / usp[1] * 65535); }
      const w = [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], ws = w.reduce((a, b) => a + b, 0) || 1, q = w.map((x) => Math.round(x / ws * 255)); { let big = 0; for (let j = 1; j < 4; j++) if (q[j] > q[big]) big = j; q[big] += 255 - q.reduce((a, b) => a + b, 0); }
      si.set([SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], i * 4); sw.set(q, i * 4);
    }
    const idx = g.index ? (n > 65535 ? new Uint32Array(g.index.array) : new Uint16Array(g.index.array)) : null;
    tris += (idx ? idx.length : n) / 3;
    const m = o.material;
    meshes.push({ name: o.name, n, lo, span, ulo, usp, pos: b64(pos), nor: b64(nor), uv: UV ? b64(uv) : null, si: b64(si), sw: b64(sw), idx: idx ? b64(idx) : null, wide: !!(idx && n > 65535),
      bind: o.bindMatrix.toArray(), local: o.matrix.toArray(),
      mat: { color: '#' + m.color.getHexString(), rough: m.roughness, metal: m.metalness, side: m.side, map: pic(m.map), name: o.name, ...shaderBits(m) } });
  });
  const inv = skel.boneInverses.map((x) => x.toArray()), sameOrder = skel.bones.every((b, i) => b === bones[i]);
  // the moves: sample every bone's local turn (and the hips' place) at 30 a second
  const FPS = 30, snap = () => bones.map((b) => [b.quaternion.toArray(), b.position.toArray()]);
  const clips = {};
  const settle = (s) => { for (let t = 0; t < s; t += 1 / FPS) npc.update(1 / FPS); };
  const record = (name, secs, before) => { const fr = []; for (let t = 0; t < secs; t += 1 / FPS) { npc.update(1 / FPS); fr.push(snap()); } clips[name] = fr; };
  // keep his fidgets from firing by themselves while recording: we play them on purpose instead
  npc.talk(false); settle(1.0);
  const quiet = () => { npc.talk(true); npc.talk(false); };    // resets his fidget timer to 5-11 s
  quiet(); record('idle', 4.0);
  for (const e of ['greet_bow', 'wave', 'beckon', 'nod', 'point', 'laugh']) {
    quiet(); settle(0.3); npc.emote(e); const fr = []; let t = 0; do { npc.update(1 / FPS); fr.push(snap()); t += 1 / FPS; } while ((npc.busy || t < 0.5) && t < 8); for (let k = 0; k < 8; k++) { npc.update(1 / FPS); fr.push(snap()); } clips[e] = fr; }
  for (const e of ['fidget_look', 'fidget_shift']) { quiet(); settle(0.3); npc.model.play('e_' + e, true); const fr = []; let t = 0; do { npc.update(1 / FPS); fr.push(snap()); t += 1 / FPS; } while (npc.busy && t < 8); clips[e] = fr; }
  quiet(); settle(0.5); npc.talk(true); record('talk', 7.0); npc.talk(false); settle(1);
  // walking: a long walk forward, recorded once he is in his stride
  npc.walkTo(0, 400); settle(2.0); record('walk', 3.0); npc.stop(); root.position.set(0, 0, 0);
  // pack the clips: which bones move, and their turns as int16
  const out = {};
  for (const [name, fr0] of Object.entries(clips)) {
    const fr = fr0.filter((_, i) => i % 2 === 0);
    const moving = []; for (let b = 0; b < bones.length; b++) { const q0 = fr[0][b][0]; if (fr.some((f) => f[b][0].some((v, k) => Math.abs(v - q0[k]) > 2e-3))) moving.push(b); }
    const q = new Int16Array(fr.length * moving.length * 4); let k = 0; for (const f of fr) for (const b of moving) for (const v of f[b][0]) q[k++] = Math.round(v * 32767);
    const hips = fr.map((f) => f[0][1]).flat();
    out[name] = { frames: fr.length, bones: moving, q: b64(q), hips: hips.map((v) => +v.toFixed(3)), rest: fr[0].map((f) => f[0].map((v) => +v.toFixed(4))) };
  }
  return JSON.stringify({ made: 'baked from Coven of the Moon Faire game/people/folk/greyhat_npc.js (' + weight + ')', scale: root.scale.x, fps: FPS / 2, tris, sameOrder, bones: rest, inv, meshes, texs, clips: out });
};
