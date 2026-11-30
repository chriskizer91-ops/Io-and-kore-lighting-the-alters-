// The four-legged kit of slip creatures5 (bake time only): one body builder in the manner of the deer body
// (common/deer.src.js), with every proportion given as data, so a lynx, a hare, a harvest mouse, the goats, the great ram
// and the horses are each a table of shapes plus a painting. Bones follow PLANS.quad (common/anim.js), so every quad
// move (and PLANS.quad5's new ones) works on all of them.
//
// S = {
//   name, atlas, edge (game model: one edge every so many metres), hiTris, veinK, aoDist, cavK,
//   torso: { zs, top, bot, hw (the top line, the under line and the half width by z), n (squareness), keel, belly },
//   neck:  { pts: [[y, z]...] from the chest into the head, rad: [[v, rx, ry]...], mane: 0..1 (a thicker, maned neck) },
//   head:  { at: [y, z] (the poll), dir: [dy, dz] (down the face), len, rad: [[v, rx, ry]...], cheek, bridge, brow, orbit,
//            eye: { v, th, r, iris, pupil: 'round' | 'bar' | 'slit' }, nose: 'pad' | 'cat' | 'hare' | 'horse' | 'goat', jaw: 0.8 },
//   ears:  { at: [x, y, z], dir: [x, y, z], open: [x, y, z], L, W, cup, tip (0 round .. 1 pointed) },
//   legF / legB: { pts: [[x, y, z]...] from the body to the ground, r: [[rx, ry]...] at each point, joints: [i_u, i_l, i_f]
//            (which points are the bones u, l, f), hock: 0..1 (the hamstring to the point of the hock) },
//   foot:  { kind: 'hoof1' | 'hoof2' | 'paw', r, L, toes, claws },
//   tail:  { pts, rad: [[v, rx, ry]...], kind: 'fur' | 'plume' | 'tuft', hair },
//   hair:  { len, kind: 'sleek' | 'soft' | 'shaggy', strokes: 'fur3' | 'fur2' | 'fur' | 'fur4', s (stroke scale), k },
//   paint(c, part) -> [r, g, b]   (parts: torso neck head jaw ear legF legB tail paw nose + any extra's names)
//   extra({ bones, parts, H, hp, hAx, P, hair, strokes, longStrokes }) -> more parts (horns, manes, beards, tufts, ruffs)
// }
import { B, mirrorBones, loft, blob, table, add, sub, mul, norm, cross, Path } from './model.js';
import { fur, sw, sst, n3, fbm, clamp, cell2 } from './paint.js';
import { hex, cmix, cmul } from './noise.js';
const { sin, cos, PI, abs, max, min, pow, hypot } = Math;

export function makeBody(S) {
  const T = S.torso, N = S.neck, Hd = S.head, E = S.ears, LF = S.legF, LB = S.legB, Ft = S.foot, Tl = S.tail, Hr = S.hair || {};
  const HJ = [0, Hd.at[0], Hd.at[1]], hAx = norm([0, Hd.dir[0], Hd.dir[1]]);
  const zs = T.zs, lookup = (arr, z) => { if (z <= zs[0]) return arr[0]; for (let i = 1; i < zs.length; i++) if (z <= zs[i]) { const t = (z - zs[i - 1]) / (zs[i] - zs[i - 1]), s = t * t * (3 - 2 * t); return arr[i - 1] + (arr[i] - arr[i - 1]) * (0.5 * t + 0.5 * s); } return arr[arr.length - 1]; };
  const zMid = (zs[0] + zs[zs.length - 1]) / 2, zLen = zs[zs.length - 1] - zs[0];
  const zHip = T.zHip ?? zs[0] + zLen * 0.25, zChest = T.zChest ?? zs[0] + zLen * 0.75;
  const yAt = z => (lookup(T.top, z) + lookup(T.bot, z)) / 2;
  // ---------------------------------------------------------------- the skeleton (the kit's quad bones)
  const F = LF.pts, Bk = LB.pts, [fu, fl, ff] = LF.joints, [bu, bl, bf] = LB.joints;
  const nP = N.pts.map(([y, z]) => [0, y, z]);
  const n0 = nP[1], n1 = nP[Math.min(nP.length - 2, 2)];
  const tP = Tl.pts;
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]),
    B('hips', 'root', [0, yAt(zHip), zHip]), B('spine', 'hips', [0, yAt(zMid), zMid]), B('chest', 'spine', [0, yAt(zChest), zChest]),
    B('neck0', 'chest', n0), B('neck1', 'neck0', n1), B('head', 'neck1', HJ), B('jaw', 'head', add(HJ, mul(hAx, Hd.len * 0.3))),
    B('ear_l', 'head', E.at),
    B('tail0', 'hips', tP[1]), B('tail1', 'tail0', tP[Math.min(tP.length - 1, 2)]), B('tail2', 'tail1', tP[Math.min(tP.length - 1, 3)]),
    B('l_fu', 'chest', F[fu]), B('l_fl', 'l_fu', F[fl]), B('l_ff', 'l_fl', F[ff]),
    B('l_bu', 'hips', Bk[bu]), B('l_bl', 'l_bu', Bk[bl]), B('l_bf', 'l_bl', Bk[bf]),
  ]);
  bones.push(B('ear_r', 'head', [-E.at[0], E.at[1], E.at[2]]));
  const parts = [];

  // ---------------------------------------------------------------- the coat: hair and brush strokes
  const brush = (name, c, s, sl, k) => { const w = 0.45 * fbm(c.x * 4 + 7, c.y * 4, c.z * 4, 2);
    return 1 + k * (0.5 * (sw(name, c.a * s + w, c.l * sl + 0.6 * w) + sw(name, c.a * s * 0.71 + 3.7 - w, c.l * sl * 0.77 + 1.3 + 0.4 * w)) - 0.62); };
  const SS = (Hr.s ?? 7) / max(0.4, (S.scaleRef ?? 1)), strokes = (c, s = SS, k = Hr.k ?? 0.32) => brush(Hr.strokes || 'fur3', c, s, s * 0.55, k);
  const longStrokes = (c, s = 4, k = 0.4) => brush('fur4', c, s, s * 0.45, k);
  const HL = Hr.len ?? 0.0028, fine = Hr.fine ?? 1;
  const hair = (c, L = HL) => { const a = c.a * fine, l = c.l * fine; // sleek hair lying along the part, in soft locks
    let h = L * 0.45 * (0.55 * n3(a * 1500, l * 110, c.u * 3) + 0.3 * n3(a * 2900, l * 240, 7) + 0.45 * n3(a * 70, l * 9, 3) + 0.2 * n3(a * 220, l * 26, 11));
    if (Hr.kind === 'soft') h += L * 0.35 * n3(a * 420, l * 60, 5);
    if (Hr.kind === 'shaggy') { const lk = cell2(a * 60 + 0.6 * n3(a * 20, l * 20, 1), l * 16); h += L * 0.55 * (sst(0.0, 0.6, lk.d2 - lk.d1) - 0.4) + L * 0.25 * n3(a * 300, l * 30, 9) + L * 0.2 * n3(a * 900, l * 60, 2); }
    return h; };
  const P = part => c => cmul(S.paint(c, part), strokes(c));

  // ---------------------------------------------------------------- torso
  const tPts = zs.map(z => [0, yAt(z), z]), tPath = new Path(tPts), n = T.n ?? 2.35;
  parts.push(loft({
    name: 'torso', path: tPts, ends: T.ends || [0.13, 0.08],
    rad: v => { const z = tPath.at(v).p[2]; return [lookup(T.hw, z), (lookup(T.top, z) - lookup(T.bot, z)) / 2]; },
    shape: (v, th) => { const c = cos(th), s = sin(th), z = tPath.at(v).p[2];
      let k = pow(pow(abs(c), n) + pow(abs(s), n), -1 / n);
      k *= 1 - (T.keel ?? 0.2) * max(0, -s) ** 2 * sst(zMid - zLen * 0.05, zChest, z) * abs(c) ** 0.5;   // the narrow keel at the brisket
      k *= 1 + (T.belly ?? 0.05) * max(0, -s) * sst(zs[0] + zLen * 0.25, zMid, z) * sst(zChest, zMid, z); // the belly
      k *= 1 - 0.07 * max(0, s) ** 4 * sst(zHip, zMid, z);                                                // a firm back
      k *= 1 + (T.haunch ?? 0.07) * c * c * max(0, 1 - abs(s + 0.25)) * sst(zMid, zHip - zLen * 0.1, z);  // the haunches
      k *= 1 + (T.shoulder ?? 0.04) * c * c * max(0, 1 - abs(s + 0.1)) * sst(zMid, zChest, z) * sst(zs[zs.length - 1], zChest, z); // the shoulders
      return k; },
    off: (v, th) => { const z = tPath.at(v).p[2]; return [0, (T.withers ?? 0.012) * max(0, sin(th)) ** 8 * sst(zMid, zChest, z) * sst(zs[zs.length - 1], zChest, z), 0]; },
    bind: { near: ['hips', 'spine', 'chest', 'tail0', 'neck0'], pow: 3 },
    detail: c => hair(c) + 0.0005 * (strokes(c, SS, 1) - 1),
    paint: P('torso'),
  }));

  // ---------------------------------------------------------------- neck
  const nRad = table(N.rad), MANE = N.mane ?? 0, maneV = v => sst(0.08, 0.45, v) * sst(1.02, 0.72, v);
  parts.push(loft({
    name: 'neck', path: nP, ends: [0, 0.06], lo: N.lo,
    rad: v => { const [rx, ry] = nRad(v), m = MANE * maneV(v); return [rx * (1 + 0.25 * m), ry * (1 + 0.18 * m)]; },
    off: (v, th) => { const s = sin(th), thr = max(0, -s) ** 2; return [0, -thr * ((N.dewlap ?? 0.01) + 0.04 * MANE * maneV(v)), 0]; },
    shape: (v, th) => 1 - 0.08 * max(0, sin(th)) ** 6 * sst(0.4, 0.9, v),
    bind: [['chest', 0], ['neck0', 0.22], ['neck1', 0.55], ['head', 0.96]], blend: 0.14,
    detail: c => hair(c, HL * (1 + (N.hairK ?? 0) * sst(0.1, -0.6, c.sn))),
    paint: P('neck'),
  }));

  // ---------------------------------------------------------------- head: along its own axis from the poll to the nose
  const hp = v => add(HJ, add(mul(hAx, -Hd.len * 0.12 + Hd.len * v), [0, (Hd.arch ?? 0.035) * Hd.len * sin(PI * v) + 0.05 * Hd.len * (1 - v) ** 2, -0.08 * Hd.len * (1 - v) ** 2]));
  const hPts = [0, 0.15, 0.3, 0.5, 0.7, 0.86, 1].map(hp), hRad = table(Hd.rad);
  const eye = Hd.eye, eyeC = [];
  const head = loft({
    name: 'head', path: hPts, ends: Hd.ends || [0.08, 0.05], rad: hRad,
    shape: (v, th) => { const c = cos(th), s = sin(th);
      let k = 1 + (Hd.cheek ?? 0.1) * c * c * sst(0.32, 0.5, v) * sst(0.75, 0.52, v) * max(0, -s + 0.3);
      k *= 1 - (Hd.bridge ?? 0.12) * max(0, s) ** 2 * c * c * sst(0.45, 0.8, v);
      k *= 1 + (Hd.brow ?? 0.06) * max(0, s) * sst(0.0, 0.15, v) * sst(0.4, 0.2, v);
      k *= 1 + (Hd.orbit ?? 0.07) * sst(0.5, 0.95, c * c) * max(0, 1 - abs(s - 0.35) * 2.2) * sst(eye.v - 0.12, eye.v, v) * sst(eye.v + 0.13, eye.v + 0.01, v);
      if (Hd.whiskerPad) k *= 1 + Hd.whiskerPad * c * c * max(0, -s + 0.4) * sst(0.7, 0.88, v) * sst(1.0, 0.92, v);
      return k; },
    off: (v, th) => [0, -(Hd.lip ?? 0.008) * max(0, -sin(th)) * sst(0.6, 0.95, v), 0],
    bind: 'head',
    detail: c => hair(c, HL * (Hd.hairK ?? 0.6) * (1 - 0.8 * sst(0.85, 0.98, c.v))),
    paint: c => cmul(S.paint(c, 'head'), strokes(c, SS * 1.4, 0.22)),
  });
  parts.push(head);
  // the lower jaw
  const jw = Hd.jaw ?? 0.8, jr = Hd.rad[2] || Hd.rad[0];
  parts.push(loft({ name: 'jawLo', path: [add(hp(0.14), mul([0, -jr[2] * 0.75, -0.04 * Hd.len], 1)), add(hp(0.4), [0, -jr[2] * 0.8 * jw, 0]), add(hp(0.7), [0, -hRad(0.7)[1] * 0.8 * jw, 0.01 * Hd.len]), add(hp(0.95), [0, -hRad(0.95)[1] * 0.65, 0.01 * Hd.len])],
    rad: table([[0, jr[1] * 0.8, jr[2] * 0.62], [0.3, jr[1] * 0.85, jr[2] * 0.5], [0.65, hRad(0.7)[0] * 0.75, hRad(0.7)[1] * 0.35], [1, hRad(0.95)[0] * 0.45, hRad(0.95)[1] * 0.25]]), ends: [0.15, 0.25], bind: 'jaw', lo: Hd.jawLo || [16, 10],
    detail: c => hair(c, HL * 0.6), paint: c => cmul(S.paint(c, 'jaw'), strokes(c, SS * 1.4, 0.2)) }));
  // the nose: a pad (deer, goat), a small cat's nose, a hare's split lip, or a horse's soft muzzle with big nostrils
  const nk = Hd.nose || 'pad', nP0 = hp(1), rN = hRad(1);
  if (nk === 'pad' || nk === 'cat' || nk === 'hare') {
    const r = nk === 'cat' ? [rN[0] * 0.55, rN[1] * 0.4, rN[1] * 0.3] : nk === 'hare' ? [rN[0] * 0.5, rN[1] * 0.45, rN[1] * 0.3] : [rN[0] * 0.95, rN[1] * 0.68, rN[1] * 0.42];
    parts.push(blob({ name: 'nose', c: add(nP0, [0, rN[1] * (nk === 'pad' ? -0.15 : 0.15), -rN[1] * 0.3]), r, axis: norm(add(hAx, [0, -0.25, 0])), mat: 'wet', bind: 'head', lo: [16, 10], veins: false,
      shape: nk === 'cat' ? ((v, th) => 1 - 0.35 * max(0, -sin(th)) * sst(0.4, 1, v)) : undefined,
      detail: c => 0.0007 * (rN[0] / 0.03) * sst(0.3, 0.9, abs(n3(c.x * 700, c.y * 700, c.z * 700))) - 0.25 * r[0] * sst(0.25 * r[0], 0.0, abs(c.x) - 0.45 * r[0]) * sst(0.4, 0.7, c.v) * sst(0.0, 0.3, c.sn + 0.2),
      paint: c => S.paint(c, 'nose') }));
  } else { // the horse's and the great ram's nostrils: two soft pits in the muzzle (painted into the head's own end)
    const nb = hp(0.94), rb = hRad(0.94);
    for (const s of [1, -1]) { const o = norm(add(mul(hAx, 0.55), [s * 0.8, 0.25, 0])), cN = add(nb, add(mul(o, rb[0] * 0.62), [0, rb[1] * 0.25, 0])); // a soft flared ring set into the muzzle, dark inside
      parts.push(blob({ name: 'nostril' + s, c: cN, r: [rb[0] * 0.32, rb[1] * 0.42, rb[0] * 0.22], axis: o, bind: 'head', lo: [14, 10], veins: false, pow: 0.9,
        detail: c => -rb[0] * 0.35 * sst(0.72, 0.98, c.v) * sst(0.75, 0.2, abs(c.cs)), paint: c => cmix(S.paint(c, 'nose'), hex('#0c0808'), sst(0.75, 0.97, c.v) * 0.85) })); }
  }
  // the eyes: set into the head at (eye.v, eye.th), looking out and a little forward; a dark lid round each
  for (const s of [1, -1]) {
    const th = s > 0 ? eye.th : PI - eye.th, u = (((th - 1.5 * PI) / (2 * PI)) % 1 + 1) % 1;
    const e = head.eval(u, eye.v), out = norm(sub(e.P, e.fr.p)), look = norm(add(out, mul(hAx, eye.fwd ?? 0.35)));
    const R = eye.r, ec = add(e.P, mul(out, -R * 0.42)); eyeC.push(ec);
    const pupil = eye.pupil || 'round';
    parts.push(blob({ name: 'eye' + s, c: ec, r: [R, R * 0.85, R], axis: look, mat: 'eye', bind: 'head', lo: [16, 10], flat: true, veins: false,
      paint: c => { const v = c.v; if (v < 0.55) return hex('#0e0a08');
        const iris = eye.iris ? hex(eye.iris) : hex('#2a1608'), y = sin(c.th), x = cos(c.th), r2 = (1 - v) / 0.45; // 1 at the iris edge, 0 at the centre
        const inP = pupil === 'bar' ? abs(y * r2) < 0.32 && abs(x * r2) < 0.75 : pupil === 'slit' ? abs(x * r2) < 0.18 : r2 < 0.45;
        return inP ? hex('#030203') : cmix(iris, cmul(iris, 0.45), sst(0.5, 1, r2)); } }));
    parts.push(loft({ name: 'lid' + s, path: ring(add(ec, mul(look, R * 0.3)), look, R * 1.0, 20), rad: [R * 0.2, R * 0.16], bind: 'head', lo: [6, 26], veins: false,
      detail: c => 0.02 * R * n3(c.x * 800, c.y * 800, c.z * 800), paint: c => S.paint(c, 'lid') }));
  }
  // ---------------------------------------------------------------- ears: cupped, held out, open forward
  for (const s of [1, -1]) {
    const eb = [s * E.at[0], E.at[1], E.at[2]], t = norm([s * E.dir[0], E.dir[1], E.dir[2]]), open = norm([s * E.open[0], E.open[1], E.open[2]]), L = E.L, W = E.W;
    const side = norm(cross(open, t)), et = add(eb, mul(t, L)), tip = E.tip ?? 0.5;
    parts.push(loft({ name: 'ear' + s, path: [add(eb, mul(t, -0.18 * L)), eb, add(eb, mul(t, L * 0.45)), add(eb, mul(t, L * 0.82)), et], side, mir: s,
      rad: table([[0, W * 0.45, W * 0.32], [0.15, W * 0.56, W * 0.24], [0.4, W, W * 0.16], [0.68, W * (0.92 - 0.25 * tip), W * 0.12], [0.9, W * (0.5 - 0.3 * tip), W * 0.1], [1, W * 0.08, W * 0.06]]), lo: E.lo || [14, 10],
      off: (v, th) => [0, -(E.cup ?? 0.6) * W * (1 - cos(th) ** 2) * sst(0.1, 0.4, v) * sst(1.0, 0.7, v), 0],
      bind: s > 0 ? 'ear_l' : 'ear_r',
      detail: c => { const inner = sst(-0.2, 0.4, c.sn); return hair(c, HL * (0.45 + 1.4 * inner * sst(0.2, 0.5, c.v) * sst(0.0, 0.25, 1 - abs(c.cs)))); },
      paint: c => cmul(S.paint(c, 'ear'), strokes(c, SS * 1.7, 0.18)) }));
  }
  // ---------------------------------------------------------------- legs and feet
  for (const s of [1, -1]) {
    const X = p => [s * p[0], p[1], p[2]], side = s > 0 ? 'l_' : 'r_';
    for (const [fb, Lg, bn] of [['F', LF, ['chest', 'fu', 'fl', 'ff']], ['B', LB, ['hips', 'bu', 'bl', 'bf']]]) {
      const pts = Lg.pts.map(X), vs = knots(pts), rr = Lg.r;
      const R = v => { let i = 1; while (i < vs.length - 1 && v > vs[i]) i++; const t = clamp((v - vs[i - 1]) / (vs[i] - vs[i - 1] || 1)), k = t * t * (3 - 2 * t); return [rr[i - 1][0] + (rr[i][0] - rr[i - 1][0]) * k, rr[i - 1][1] + (rr[i][1] - rr[i - 1][1]) * k]; };
      const [iu, il, iff] = Lg.joints, hk = Lg.hock ?? 0;
      parts.push(loft({ name: 'leg' + fb + s, path: pts, mir: s, minU: 14, ends: [0.05, Ft.kind === 'paw' ? 0.04 : 0], rad: R,
        off: hk ? ((v, th) => { const back = max(0, -sin(th)); return [0, -(back ** 3) * hk * sst(vs[il], vs[iff] - 0.02, v) * sst(vs[iff] + 0.03, vs[iff] - 0.005, v), 0]; }) : undefined,
        bind: [[bn[0], 0], [side + bn[1], vs[iu] * 0.75], [side + bn[2], vs[il]], [side + bn[3], vs[iff] - 0.01]], blend: 0.05,
        detail: c => hair(c, HL * (Lg.hairK ?? 1) * (1 - 0.5 * sst(vs[iff], 1, c.v))) + 0.0004 * (strokes(c, SS * 1.1, 1) - 1) * sst(vs[iff], vs[il], c.v),
        paint: P(fb === 'F' ? 'legF' : 'legB') }));
      const end = pts[pts.length - 1], dirE = norm(sub(end, pts[pts.length - 2]));
      foot(end, dirE, side + bn[3], s, fb);
    }
  }
  // ---------------------------------------------------------------- tail
  const tRad = table(Tl.rad);
  parts.push(loft({ name: 'tail', path: tP, seam: PI / 2, rad: v => tRad(v), ends: Tl.ends || [0, 0.2], lo: Tl.lo,
    bind: [['hips', 0], ['tail0', 0.15], ['tail1', 0.45], ['tail2', 0.75]], blend: 0.12,
    shape: Tl.kind === 'plume' ? ((v, th) => 1 + 0.12 * sin(th * 9 + 4 * sin(v * 7)) * sst(0.2, 0.6, v)) : undefined,
    detail: c => Tl.kind === 'plume' ? HL * 3 * (longStrokes(c, 3, 1) - 1) + 0.006 * Tl.hair * sin(c.a * 180 / Tl.hair + 3 * n3(c.x * 30, c.y * 10, c.z * 30)) * sst(0.1, 0.3, c.v) : hair(c, HL * (Tl.hairK ?? 1.4)),
    paint: c => cmul(S.paint(c, 'tail'), Tl.kind === 'plume' ? longStrokes(c, 3, 0.5) : strokes(c)) }));

  if (S.extra) parts.push(...S.extra({ bones, parts, HJ, hp, hAx, hRad, P, hair, strokes, longStrokes, eyeC }));

  function foot(at, dir, bone, s, fb) {
    if (Ft.kind === 'hoof1') { // one round hoof, its wall sloping, the frog under it
      const r = Ft.r * (fb === 'B' ? 0.95 : 1), L = Ft.L, top = add(at, [0, -0.002, 0]), base = add(at, [0, -L, r * 0.25]);
      parts.push(loft({ name: 'hoof' + fb + s, path: [add(top, [0, L * 0.15, -r * 0.1]), top, add(top, [0, -L * 0.5, r * 0.12]), base, add(base, [0, -L * 0.04, 0.0])], mat: 'horn', bind: bone, lo: [18, 8], veins: false,
        rad: table([[0, r * 0.82, r * 0.8], [0.2, r * 0.9, r * 0.85], [0.75, r * 1.02, r * 1.08], [0.92, r * 1.05, r * 1.12], [1, r * 0.4, r * 0.4]]), ends: [0, 0.08],
        shape: (v, th) => 1 - 0.18 * max(0, -sin(th)) ** 2 * sst(0.3, 0.9, v), off: (v, th) => [0, 0, 0.12 * r * max(0, sin(th + PI / 2)) * 0],
        detail: c => 0.0006 * sin(c.l * 900 + 3 * n3(c.x * 200, c.y * 200, c.z * 200)) + 0.0005 * n3(c.x * 600, c.y * 600, c.z * 600),
        paint: c => cmix(S.paint(c, 'hoof'), cmul(S.paint(c, 'hoof'), 1.4), 0.4 * sst(0.2, 0.9, n3(c.x * 90, c.y * 300, c.z * 90))) }));
      // the coronet's band of hair over the hoof
      parts.push(loft({ name: 'coronet' + fb + s, path: [add(top, [0, 0.03 * L / 0.06 * 0.06, 0]), add(top, [0, -L * 0.08, r * 0.02])], rad: [r * 0.98, r * 0.95], ends: [0, 0], bind: bone, lo: [18, 3], veins: false,
        detail: c => hair(c, HL * 1.5), paint: P(fb === 'F' ? 'legF' : 'legB') }));
    } else if (Ft.kind === 'hoof2') { // two pointed halves, a little apart at the front (and dewclaws behind)
      const r = Ft.r, L = Ft.L;
      for (const d of [1, -1]) {
        const c = add(at, [d * r * 0.52, -0.014 * L / 0.068, L * 0.1]);
        parts.push(loft({ name: `hoof${fb}${s}${d}`, path: [add(c, [0, 0.022 * L / 0.068, -L * 0.42]), add(c, [0, 0.008 * L / 0.068, -L * 0.1]), add(c, [d * r * 0.08, -0.016 * L / 0.068, L * 0.32]), add(c, [d * r * 0.18, -0.034 * L / 0.068, L * 0.55])],
          rad: table([[0, r * 0.56, r * 0.5], [0.4, r * 0.6, r * 0.62], [0.8, r * 0.4, r * 0.42], [1, r * 0.06, r * 0.05]]), ends: [0.2, 0.06], shape: (v, th) => 1 - 0.25 * max(0, -sin(th)) ** 2,
          mat: 'horn', bind: bone, lo: [12, 8], veins: false,
          detail: c => 0.0005 * sin(c.l * 900 + 3 * n3(c.x * 200, c.y * 200, c.z * 200)) + 0.0004 * n3(c.x * 600, c.y * 600, c.z * 600),
          paint: c => cmix(S.paint(c, 'hoof'), cmul(S.paint(c, 'hoof'), 1.5), 0.4 * sst(0.2, 0.9, n3(c.x * 90, c.y * 300, c.z * 90)) + 0.2 * sst(0.7, 1, c.v)) }));
        parts.push(blob({ name: `dew${fb}${s}${d}`, c: add(at, [d * r * 0.4, 0.03 * L / 0.068, -L * 0.25]), r: [r * 0.24, r * 0.42, r * 0.28], axis: [0, -0.8, -0.6], mat: 'horn', bind: bone, lo: [8, 6], veins: false, paint: c => S.paint(c, 'hoof') }));
      }
    } else { // a paw: a soft round foot, the toes as lobes, claws (or none: a cat's are drawn in)
      const r = Ft.r * (fb === 'B' ? (Ft.backK ?? 1) : 1), L = Ft.L * (fb === 'B' ? (Ft.backL ?? 1) : 1), c0 = add(at, [0, r * 0.15 - (Ft.drop ?? 0), L * 0.32]);
      parts.push(blob({ name: 'paw' + fb + s, c: c0, r: [r, r * (Ft.h ?? 0.62), L * 0.55], axis: [0, -0.15, 1], bind: bone, lo: [20, 14],
        shape: (v, th) => 1 + (Ft.lobes ?? 0.06) * max(0, sin(th * 4 + PI / 2)) * sst(0.6, 0.95, v) * max(0, cos(th + PI / 2)) - 0.25 * max(0, -sin(th)) ** 3,
        detail: c => hair(c, HL * (Ft.hairK ?? 1.2)), paint: c => cmul(S.paint(c, 'paw'), strokes(c, SS * 1.6, 0.25)) }));
      if (Ft.claws) for (let k = 0; k < 4; k++) {
        const cx = (k - 1.5) * r * 0.48, cb = add(c0, [cx, -r * 0.25, L * 0.48]), cl = Ft.claws;
        parts.push(loft({ name: `claw${fb}${s}${k}`, path: [add(cb, [0, r * 0.05, -cl * 0.4]), add(cb, [0, 0, cl * 0.4]), add(cb, [cx * 0.1, -r * 0.3, cl])], mat: 'horn', bind: bone, lo: [6, 6],
          rad: table([[0, r * 0.14, r * 0.12], [0.5, r * 0.1, r * 0.11], [1, r * 0.01, r * 0.01]]), paint: c => S.paint(c, 'claw'), veins: false }));
      }
    }
  }
  return { name: S.name, bones, parts, atlas: S.atlas || [1024, 1024], edge: S.edge ?? 0.017, hiTris: S.hiTris || 1.5e6, veinK: S.veinK ?? 9, aoDist: S.aoDist ?? 0.35, cavK: S.cavK ?? 0.1 };
}
// arc-length fraction at each control point (to bind the legs to the right bones at the right joints)
export function knots(pts) { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + hypot(...sub(pts[i], pts[i - 1]))); return d.map(x => x / d[d.length - 1]); }
export function ring(c, n, r, k) { const a = norm(cross(n, abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(n, a), out = []; for (let i = 0; i <= k; i++) { const t = (i / k) * 2 * PI; out.push(add(c, add(mul(a, cos(t) * r), mul(b, sin(t) * r)))); } return out; }
export { hex, cmix, cmul, sst, n3, fbm, clamp, cell2, fur, sw, loft, blob, table, add, sub, mul, norm, cross, Path };
