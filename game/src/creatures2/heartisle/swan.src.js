// Source models (slip heartisle): the swans of the Heartisle (Chapter XI), on the perching-bird kit of slip creatures5
// (common/bird5.src.js, its makeBird copied here and given a swan's neck: three bones in an S, rising from the front of
// the breast, back a little, up, and forward to the head; the original is unchanged):
//   swan:  the mute swan of the Hearthsea's shores: white, the long S of the neck, the orange bill with its black knob,
//          a long boat of a body that sits low on the water, short black legs with big webbed feet, wings 2.3 m across
//   hearth: the Hearth Swan, the great beast of the Heartisle, the First Coven's bird: the same swan made great, black,
//          its flight feathers white, its bill blood-red with a pale band, its eyes red; embers along its wings, in the
//          coverts and the trailing edge, that glow (they are its own fire: the curse's threads run under them; freed,
//          they burn gold). The game scales it up (the catalog's scale).
// Feathers: common/paint.js feathers(), painted with Chris's Wickstoat strokes (fur2), as the kit's other birds are.
import { B, mirrorBones, loft, blob, table, add, sub, mul, norm, cross } from '../common/model.js';
import { feathers, fur, scales, sw, swk, sst, n3, fbm, clamp, cell2 } from '../common/paint.js';
import { hex, cmix, cmul } from '../common/noise.js';
const { sin, cos, PI, abs, max, min, pow } = Math;

function makeSwanBody(Bd) {
  const L = Bd.L, b = Bd.body, nk = Bd.neck, hd = Bd.head, bl = Bd.bill, wg = Bd.wing, tl = Bd.tail, lg = Bd.leg;
  const hipY = Bd.standH, zT = -b.len * 0.55, zC = b.len * 0.45; // tail base and chest, along z
  const cy = hipY + b.ry * 0.35; // the body's centre line
  const top = cy + b.ry * 0.9;
  // the neck: an S, rising from the front of the breast, back a little, up, then forward to the head (three bones)
  const neckB = [0, cy + b.ry * 0.42, zC - b.rx * 0.05], NL = nk.len;
  const nb2 = add(neckB, [0, NL * 0.36, -NL * 0.06]), nb3 = add(neckB, [0, NL * 0.7, -NL * 0.02]), headJ = add(neckB, [0, NL * 0.86, NL * 0.18]);
  const shoulder = [b.rx * 0.62, cy + b.ry * 0.55, zC - b.len * 0.12];
  const S0 = wg.half, wArm = wg.arm ?? 0.36;
  const bones = mirrorBones([
    B('root', null, [0, 0, 0]), B('hips', 'root', [0, hipY, -b.len * 0.1]), B('chest', 'hips', [0, cy + b.ry * 0.2, zC * 0.6]),
    B('neck', 'chest', neckB), B('neck2', 'neck', nb2), B('neck3', 'neck2', nb3), B('head', 'neck3', headJ), B('jaw', 'head', add(headJ, [0, -hd.r * 0.25, hd.r * 0.6])), B('tail', 'hips', [0, cy - b.ry * 0.1, zT]),
    B('l_leg', 'hips', [b.rx * 0.42, hipY, 0.0]), B('l_foot', 'l_leg', [b.rx * 0.42, lg.r * 1.2, lg.toe * 0.25]),
    B('l_wing0', 'chest', shoulder), B('l_wing1', 'l_wing0', [shoulder[0] + S0 * wArm, shoulder[1] + S0 * 0.02, shoulder[2] - 0.01 * L]), B('l_wing2', 'l_wing1', [shoulder[0] + S0 * (wArm + 0.3), shoulder[1] + S0 * 0.03, shoulder[2] - 0.03 * L]),
  ]);
  const parts = [], F = Bd.feather ?? 0.022 * L / 0.6;
  const fp = (c, base, k = 1) => cmul(base, swk('fur2', c.a * 10 / L, c.l * 7 / L, 0.4 * k) * (0.92 + 0.14 * clamp(c.h / (0.002 * L / 0.6), -1, 1)));
  const P = part => c => fp(c, Bd.paint(c, part));
  // ---------------------------------------------------------------- body: an egg, the breast forward and full
  parts.push(loft({ name: 'body', path: [[0, cy - b.ry * 0.15, zT - b.len * 0.08], [0, cy - b.ry * 0.05, zT + b.len * 0.12], [0, cy, -b.len * 0.05], [0, cy + b.ry * 0.12, zC - b.len * 0.12], [0, cy + b.ry * 0.3, zC + b.rx * 0.2]],
    rad: table([[0, b.rx * 0.15, b.ry * 0.12], [0.15, b.rx * 0.6, b.ry * 0.55], [0.45, b.rx, b.ry], [0.75, b.rx * 0.98, b.ry * 0.98], [0.92, b.rx * 0.78, b.ry * 0.76], [1, b.rx * 0.45, b.ry * 0.45]]), ends: [0.05, 0],
    shape: (v, th) => 1 + (b.pot ?? 0.08) * max(0, -sin(th)) * sst(0.3, 0.8, v) - (b.back ?? 0.05) * max(0, sin(th)) ** 3,
    bind: { near: ['hips', 'chest', 'tail'], pow: 3 }, detail: c => feathers(c, F, F * 0.07), paint: P('body'), ...(Bd.glowBody ? { glow: c => Bd.glowBody(c) } : {}) }));
  // ---------------------------------------------------------------- neck and head
  const nr = nk.r;
  parts.push(loft({ name: 'neck', path: [add(neckB, [0, -nr * 1.2, -nr * 2.2]), neckB, add(neckB, [0, NL * 0.18, -NL * 0.05]), nb2, add(neckB, [0, NL * 0.54, -NL * 0.06]), nb3, add(neckB, [0, NL * 0.8, NL * 0.06]), add(headJ, [0, 0, hd.r * 0.2])], seam: PI / 2,
    rad: table([[0, nr * 2.0, nr * 2.1], [0.12, nr * 1.35, nr * 1.4], [0.35, nr * 1.05, nr * 1.1], [0.75, nr * 0.95, nr], [1, hd.r * 0.78, hd.r * 0.76]]), bind: [['chest', 0], ['neck', 0.12], ['neck2', 0.4], ['neck3', 0.7], ['head', 0.96]], blend: 0.1,
    detail: c => feathers(c, F * 0.6, F * 0.05) + (Bd.hackles ? 0.004 * L * sst(-0.2, -0.8, c.N[1]) * sst(0.2, 0.7, n3(c.x * 300 / L, c.y * 80 / L, c.z * 300 / L) * 0.5 + 0.5) : 0), paint: P('neck') }));
  const hc = add(headJ, [0, hd.r * 0.12, hd.r * 0.2]);
  parts.push(blob({ name: 'headB', c: hc, r: [hd.r * (hd.wide ?? 0.92), hd.r * (hd.flat ?? 0.9), hd.r * 1.12], axis: [0, -0.12, 1], bind: 'head', lo: [26, 18],
    shape: (v, th) => 1 + 0.08 * max(0, sin(th)) * sst(0.2, 0.5, v) * sst(0.85, 0.55, v) - 0.06 * max(0, cos(th)) ** 2 * sst(0.6, 0.95, v),
    detail: c => feathers(c, F * 0.42, F * 0.035), paint: P('head') }));
  // the bill: upper and lower, from the face forward; a hooked tip for the eagle, a deep triangle for the puffin
  const b0 = add(hc, [0, bl.kind === 'puffin' ? -hd.r * 0.05 : hd.r * 0.02, hd.r * 0.92]), BL = bl.len, BD = bl.depth, BW = bl.width ?? BD * 0.75;
  const hook = bl.hook ?? 0;
  parts.push(loft({ name: 'billUp', path: [add(b0, [0, BD * 0.2, -BL * 0.12]), add(b0, [0, BD * 0.12, BL * 0.3]), add(b0, [0, BD * 0.0 - hook * BD * 0.1, BL * 0.72]), add(b0, [0, -BD * 0.15 - hook * BD * 0.9, BL * (1 - hook * 0.06)])], mat: 'horn',
    rad: table([[0, BW * 0.7, BD * 0.55], [0.3, BW * 0.55, BD * 0.42], [0.75, BW * 0.32, BD * 0.26], [0.92, BW * 0.12, BD * 0.12], [1, BW * 0.01, BD * 0.01]]), off: (v, th) => [0, (bl.kind === 'puffin' ? 0.35 : 0.12) * BD * (1 - v) * max(0, sin(th)), 0],
    shape: (v, th) => 1 - 0.25 * max(0, -sin(th)), bind: 'head', lo: [14, 16], ends: [0.05, 0],
    detail: c => 0.0006 * L * n3(c.x * 900 / L, c.y * 900 / L, c.z * 300 / L) + (bl.kind === 'puffin' ? 0.04 * BD * sst(0.3, 0.9, abs(sin(c.l / BL * 14))) * sst(0.2, 0.7, c.v) : 0), paint: c => Bd.paint(c, 'bill'), veins: false }));
  parts.push(loft({ name: 'billLo', path: [add(b0, [0, -BD * 0.25, -BL * 0.1]), add(b0, [0, -BD * 0.32, BL * 0.35]), add(b0, [0, -BD * 0.3, BL * 0.7]), add(b0, [0, -BD * 0.28, BL * (0.92 - hook * 0.1)])], mat: 'horn',
    rad: table([[0, BW * 0.6, BD * 0.32], [0.4, BW * 0.45, BD * (bl.kind === 'puffin' ? 0.4 : 0.22)], [0.85, BW * 0.2, BD * 0.12], [1, BW * 0.02, BD * 0.02]]), bind: 'jaw', lo: [12, 12], ends: [0.05, 0],
    detail: c => 0.0005 * L * n3(c.x * 900 / L, c.y * 900 / L, c.z * 300 / L), paint: c => Bd.paint({ ...c, lower: true }, 'bill'), veins: false }));
  if (bl.cere) parts.push(blob({ name: 'cere', c: add(b0, [0, BD * 0.28, BL * 0.05]), r: [BW * 0.72, BD * 0.3, BL * 0.2], bind: 'head', lo: [12, 8], paint: c => Bd.paint(c, 'cere'), veins: false }));
  const eye = Bd.eye;
  for (const s of [1, -1]) {
    const ec = add(hc, [s * hd.r * (hd.eyeX ?? 0.7), hd.r * (hd.eyeY ?? 0.2), hd.r * (hd.eyeZ ?? 0.48)]), look = norm([s, 0.05, eye.fwd ?? 0.35]);
    parts.push(blob({ name: 'eye' + s, c: ec, r: [eye.r, eye.r, eye.r], axis: look, mat: 'eye', bind: 'head', lo: [14, 10], flat: true, veins: false,
      paint: c => c.v > 0.88 ? hex('#030203') : c.v > 0.6 ? cmix(hex(eye.iris), cmul(hex(eye.iris), 0.5), sst(0.6, 0.88, c.v)) : hex('#0c0a08') }));
    if (eye.ring) parts.push(loft({ name: 'ring' + s, path: ringPts(add(ec, mul(look, eye.r * 0.3)), look, eye.r * 1.08, 20), rad: [eye.r * 0.2, eye.r * 0.16], bind: 'head', lo: [6, 24], veins: false, paint: () => hex(eye.ring) }));
  }
  // ---------------------------------------------------------------- wings, open (the moves fold them)
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = (x, y, z) => [s * x, y, z], sh = shoulder;
    const ch = wg.chord, tip = wg.tip ?? 0.6;
    const pts = [X(sh[0] - 0.01 * L, sh[1], sh[2]), X(sh[0] + S0 * 0.3, sh[1] + S0 * 0.015, sh[2] - 0.005 * L), X(sh[0] + S0 * 0.62, sh[1] + S0 * 0.03, sh[2] - 0.02 * L), X(sh[0] + S0, sh[1] + S0 * 0.02, sh[2] - ch * 0.25 * tip)];
    parts.push(loft({ name: 'wing' + s, path: pts, side: [0, 0, 1], mir: s,
      rad: v => { const c0 = ch * (1 - (1 - (wg.tipChord ?? 0.25)) * pow(v, 1.6 - 0.8 * tip)); return [c0 * Math.sqrt(sst(0, 0.06, v)) * Math.sqrt(sst(1, 0.88 - 0.1 * tip, v)) * 0.5, 0.012 * L * (1 - 0.6 * v)]; },
      off: (v, th) => [-ch * 0.42 * (1 - 0.6 * v) + ch * 0.05 * v, 0, 0],
      shape: (v, th) => { let k = 1 + 0.07 * sin(v * 42) * sst(0.5, 1, -cos(th)) * sst(0.5, 0.95, v); if (wg.fingers) k *= 1 - 0.35 * max(0, -cos(th)) * sst(0.72, 0.9, v) * (0.5 + 0.5 * sin(v * 70)); return k; },
      bind: [[sd + 'wing0', 0], [sd + 'wing1', wArm - 0.04], [sd + 'wing2', wArm + 0.28]], blend: 0.07,
      detail: c => -cos(c.th) > 0.15 ? feathers({ ...c, a: c.a * 0.42 }, F * 2.6, F * 0.08, 1.2) : feathers(c, F * 0.7, F * 0.05),
      paint: c => fp(c, Bd.paint({ ...c, trail: sst(-0.15, -0.8, cos(c.th)) }, 'wing')), ...(Bd.glowWing ? { glow: c => Bd.glowWing({ ...c, trail: sst(-0.15, -0.8, cos(c.th)) }) } : {}) }));
  }
  // ---------------------------------------------------------------- tail
  const tb = [0, cy - b.ry * 0.05, zT - b.len * 0.02], tt = add(tb, [0, -tl.len * 0.18, -tl.len]);
  parts.push(loft({ name: 'tail', path: [add(tb, [0, 0.005 * L, 0.03 * L]), tb, add(tb, mul(sub(tt, tb), 0.5)), tt], side: [1, 0, 0],
    rad: v => { const w = tl.w * (tl.kind === 'wedge' ? (0.55 + 0.45 * sin(PI * min(1, v * 1.1))) : tl.kind === 'fan' ? (0.6 + 0.6 * v) : 0.7 + 0.3 * v) * (v > 0.9 ? Math.sqrt(sst(1.0, 0.9, v)) * (tl.kind === 'wedge' ? 0.6 : 1) + (tl.kind === 'wedge' ? 0 : 0) : 1); return [max(w, 0.002 * L), 0.008 * L * (1 - 0.5 * v)]; },
    ends: [0.04, 0.04], bind: 'tail', lo: [14, 10], shape: (v, th) => 1 + 0.06 * sin(c0(th) * 6) * sst(0.6, 1, v),
    detail: c => feathers({ ...c, a: c.a * 0.35 }, F * 2.2, F * 0.06), paint: P('tail') }));
  // ---------------------------------------------------------------- legs and feet
  for (const s of [1, -1]) {
    const sd = s > 0 ? 'l_' : 'r_', X = (x, y, z) => [s * x, y, z], lx = b.rx * 0.42;
    const knee = X(lx, hipY + 0.005 * L, 0.0), ank = X(lx, lg.tarsus, -lg.tarsus * 0.12), ft = X(lx, lg.r * 1.2, lg.toe * 0.25);
    parts.push(loft({ name: 'tibia' + s, path: [X(lx * 0.8, hipY + b.ry * 0.3, -0.01 * L), knee, add(mul(add(knee, ank), 0.5), [0, 0, 0.01 * L]), ank], mir: s, ends: [0.1, 0],
      rad: table([[0, lg.r * 2.6], [0.4, lg.r * (lg.feather ? 2.1 : 1.6)], [0.85, lg.r * (lg.feather ? 1.5 : 1.1)], [1, lg.r * 1.05]]), bind: [['hips', 0], [sd + 'leg', 0.35], [sd + 'foot', 1.0]], blend: 0.1,
      detail: c => lg.feather ? feathers(c, F * 0.45, F * 0.04) : feathers(c, F * 0.5, F * 0.04) * sst(0.6, 0.3, c.v) + scales(c, lg.r * 0.5, lg.r * 0.05) * sst(0.4, 0.7, c.v), paint: c => fp(c, Bd.paint({ ...c, upper: c.v < 0.55 || lg.feather }, 'leg')) }));
    parts.push(loft({ name: 'tarsus' + s, path: [add(ank, [0, 0.01 * L, 0]), ank, ft], mir: s, ends: [0.1, 0.05], rad: table([[0, lg.r * 1.15], [0.2, lg.r], [1, lg.r * 0.95]]), bind: [[sd + 'leg', 0], [sd + 'foot', 0.85]],
      detail: c => lg.feather ? feathers(c, F * 0.4, F * 0.035) : scales(c, lg.r * 0.55, lg.r * 0.06), paint: c => Bd.paint({ ...c, upper: !!lg.feather }, 'leg') }));
    // toes: three forward, one back (webbed for the gull and puffin, great talons for the eagle)
    const T = lg.toe, toes = [[-0.42, T], [0.0, T * 1.1], [0.42, T], [PI, T * 0.62]], tipP = [];
    toes.forEach(([ang, Lt], k) => {
      const dir = [sin(ang) * s, 0, cos(ang)], tip = add(ft, add(mul(dir, Lt), [0, -lg.r * 1.1, 0])), mid = add(ft, add(mul(dir, Lt * 0.55), [0, -lg.r * 0.9, 0])); tipP.push(tip);
      parts.push(loft({ name: `toe${s}_${k}`, path: [ft, mid, tip], mir: s, rad: table([[0, lg.r * 0.62], [0.85, lg.r * 0.38], [1, lg.r * 0.3]]), bind: sd + 'foot', lo: [8, 10], ends: [0, 0.1],
        detail: c => scales(c, lg.r * 0.4, lg.r * 0.05), paint: c => Bd.paint(c, 'foot'), veins: false }));
      const cl = lg.claw ?? lg.r * 0.9;
      parts.push(loft({ name: `claw${s}_${k}`, path: [add(tip, mul(dir, -cl * 0.2)), add(tip, add(mul(dir, cl * 0.5), [0, cl * 0.1, 0])), add(tip, add(mul(dir, cl), [0, -cl * 0.55, 0]))], mat: 'horn', rad: table([[0, lg.r * 0.32], [0.6, lg.r * 0.22], [1, lg.r * 0.02]]), bind: sd + 'foot', lo: [6, 8], paint: () => Bd.paint({}, 'claw'), veins: false }));
    });
    if (lg.feet === 'webbed') for (const [a, bq] of [[0, 1], [1, 2]]) { // the webs between the forward toes
      const p0 = ft, p1 = tipP[a], p2 = tipP[bq], m = mul(add(add(p0, p1), p2), 1 / 3);
      parts.push(loft({ name: `web${s}_${a}`, path: [add(p0, mul(sub(m, p0), 0.2)), m, add(mul(add(p1, p2), 0.5), [0, 0.001 * L, 0])], side: norm(sub(p2, p1)), rad: v => [mul(sub(p2, p1), 0.5).map(abs).reduce((x, y) => x + y) * 0.55 * (0.4 + 0.6 * v), lg.r * 0.12], bind: sd + 'foot', lo: [8, 6], ends: [0.05, 0.05],
        paint: c => cmul(Bd.paint(c, 'foot'), 0.92), veins: false }));
    }
  }
  if (Bd.extra) parts.push(...Bd.extra({ headJ, hc, b0, cy, zT, zC, F, fp, P }));
  return { name: Bd.name, bones, parts, atlas: Bd.atlas || [1024, 1024], edge: Bd.edge ?? 0.012 * L / 0.6, hiTris: Bd.hiTris || 1.4e6, veinK: Bd.veinK ?? 18 * 0.6 / L, aoDist: Bd.aoDist ?? 0.2 * L, cavK: 0.12 };
}
function ringPts(c, n, r, k) { const a = norm(cross(n, abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(n, a), out = []; for (let i = 0; i <= k; i++) { const t = (i / k) * 2 * PI; out.push(add(c, add(mul(a, cos(t) * r), mul(b, sin(t) * r)))); } return out; }
const c0 = th => th;

export function make(kind = 'swan') {
  const hearth = kind === 'hearth';
  const W = hex('#f4f2ec'), Wsh = hex('#d8d4cc'), Bk = hex('#151318'), Bk2 = hex('#2a2630'), ORANGE = hex('#e0782a'), KNOB = hex('#141010'), RED = hex('#b01e1e'), PALE = hex('#e8dcc8'), LEG = hex('#1a1818');
  const EMBER = hex('#ff7a2a'), EMBERL = hex('#ffc860');
  // the embers: scattered sparks along the wing (more toward the trailing edge and the tips), each a small hot spot
  // and the edges of the covert feathers smoulder: rows of scalloped lines across the wing, burning in some stretches,
  // dark in others, so the folded wing shows lines of fire along the swan's flank
  const ember = c => { const e = cell2(c.x * 38, c.z * 38 + c.y * 20), spots = sst(0.32, 0.08, e.d1) * sst(0.25, 0.75, n3(c.x * 9, c.y * 9, c.z * 9) * 0.5 + 0.5);
    if (c.th === undefined || c.v === undefined) return spots;
    const q = (1 - cos(c.th)) * 0.5 * 6 + 0.32 * abs(sin(c.v * PI * 17)), f = q - Math.floor(q), line = sst(0.74, 0.93, f) * sst(1.0, 0.955, f);
    return max(spots, line * sst(-0.35, 0.45, n3(c.x * 5, c.y * 5 + 1, c.z * 5)) * 0.9); };
  // where the wings lie folded along the back and flanks (they fold into the body), the same smouldering feather edges
  // are painted on the body itself, so the Hearth Swan on the water shows its embers
  const emberBack = c => { if (c.th === undefined) return 0; const area = sst(-0.2, 0.25, sin(c.th)) * sst(0.1, 0.3, c.v) * sst(0.88, 0.62, c.v);
    const q = (1 - c.v) * 9 + 0.3 * abs(sin(c.th * 9)), f = q - Math.floor(q), line = sst(0.74, 0.93, f) * sst(1.0, 0.955, f);
    return area * max(line * sst(-0.35, 0.45, n3(c.x * 5, c.y * 5 + 1, c.z * 5)) * 0.9, ember(c) * 0.6); };
  return makeSwanBody({
    name: hearth ? 'The Hearth Swan' : 'Swan', L: 1.5, standH: 0.3, atlas: hearth ? [2048, 2048] : [1024, 1024], edge: hearth ? 0.012 : 0.014, hiTris: hearth ? 4.2e6 : 1.8e6, feather: 0.03,
    body: { rx: 0.2, ry: 0.16, len: 0.8, pot: 0.12, back: 0.02 },
    neck: { len: 0.72, r: 0.034 }, head: { r: 0.052, flat: 0.85, wide: 0.8, eyeX: 0.62, eyeY: 0.18, eyeZ: 0.34 },
    bill: { len: 0.095, depth: 0.03, width: 0.036, hook: 0.04, cere: !hearth },
    wing: { half: 1.04, chord: 0.44, tip: 0.45, arm: 0.4, tipChord: 0.3 },
    tail: { len: 0.15, w: 0.11, kind: 'wedge' },
    leg: { tibia: 0.12, tarsus: 0.1, r: 0.013, feet: 'webbed', toe: 0.13, claw: 0.012 },
    eye: { r: 0.0072, iris: hearth ? '#c8201a' : '#3a2a1a', fwd: 0.25 },
    hackles: false,
    paint: (c, part) => {
      if (part === 'bill') { if (hearth) return c.lower ? cmul(RED, 0.8) : cmix(RED, PALE, sst(0.74, 0.8, c.v) * sst(0.88, 0.82, c.v)); return c.lower ? cmul(ORANGE, 0.75) : cmix(ORANGE, KNOB, sst(0.3, 0.1, c.v)); }
      if (part === 'cere') return KNOB;
      if (part === 'leg' || part === 'foot') return hearth ? Bk : LEG;
      if (part === 'claw') return hex('#0c0a0a');
      const g = fbm(c.x * 30, c.y * 30, c.z * 30, 3);
      if (hearth) {
        let col = cmix(Bk, Bk2, 0.3 + 0.3 * g);
        if (part === 'wing') { col = cmix(col, W, sst(-0.3, -0.85, cos(c.th)) * sst(0.35, 0.6, c.v) * 0.95); col = cmix(col, cmul(EMBER, 0.6), ember(c) * (0.35 + 0.65 * (c.trail || 0)) * 0.9); }
        if (part === 'body') col = cmix(col, cmul(EMBER, 0.6), emberBack(c) * 0.9);
        return col;
      }
      let col = cmix(W, Wsh, sst(0.2, 0.9, g * 0.5 + 0.5) * 0.35);
      if (part === 'neck' || part === 'head') col = cmix(col, hex('#efe6d6'), 0.25);   // the faint rust stain mute swans take from the water on the head and neck
      if (part === 'body') col = cmix(col, Wsh, sst(-0.2, -0.8, c.N[1]) * 0.25);
      return col;
    },
    glowWing: hearth ? c => ember(c) * (0.35 + 0.65 * (c.trail || 0)) : null,
    glowBody: hearth ? c => emberBack(c) : null,
  });
}
// which texels give light (the Hearth Swan's embers): the bake reads part.glow(c) for a glowing part
export const EMBERS = true;
