// A stretch of Hearthstone Keep's curtain wall (the ring wall between two of the ten towers; layout.mjs RING): 57 m of
// dressed pale stone, 3.1 m thick at the foot and battered in, 10.2 m to the wall walk, the outer parapet and its
// merlons on top. Five hundred years of the Dimming: the walk broken down to 8 m along one stretch (its parapet gone,
// blocks fallen both sides), the parapet gapped, merlons lost, the mortar washed out, moss on every ledge, lichen on
// the sea side, ivy creeping up the inside. Its own frame: x along the wall, the ground at y = 0, the outside toward -z.
// The ends run 1.5 m into the towers. `gate: true` (curtain_gate.mjs) leaves the middle open for the gate.
import { sectionPart } from '../../../edges/bake/lib_stone.mjs';
import { tubePart } from '../../../edges/bake/lib_wood.mjs';
import { displace, paint, fallen, heap, COMMON } from '../masonry.mjs';

export function curtain(o = {}) {
  const L = 28.5, T = 1.55, YW = 10.2, GND = -3.2, PAR = { z: -0.92, t: 0.33, yb: 9.95, yt: 11.25 }, MER = { yt: 12.55, len: 1.3, every: 2.55 };
  const PARTS = [];
  const weather = (p, n) => (n[2] < -0.3 ? 1 : 0.35);
  const mason = (face, extra = {}) => ({ kind: 'wall', face, ivy: 5.5, ivySide: (p, n) => (n[2] > 0.4 ? 1 : 0.25), weather, rim: 1.3, dressed: true, ...extra });
  // the wall's body in stretches, each with its own top: whole to the walk, or broken down
  const stretches = o.variant === 'b' ? [[-L, -16.0, YW, []], [-16.0, -10.4, YW - 0.7, [[-13.0, YW - 0.7, 0.3, 0.04]]], [-10.4, L, YW, [[12.0, YW, -0.5, 0.02]]]] : o.gate
    ? [[-L, -9.2, YW, []], [-9.2, -4.2, YW - 0.4, [[-6.0, YW - 0.4, 0.35, 0.04]]], [4.2, 9.5, YW, [[7.4, YW, -0.45, 0.03]]], [9.5, L, YW, []]]
    : [[-L, -8.2, YW, []], [-8.2, -5.0, 8.9, [[-6.4, 8.9, 0.45, 0.05], [-7.8, 9.9, -0.8, -0.03]]], [-5.0, -1.2, 6.6, [[-3.0, 6.6, 0.3, 0.07], [-4.6, 7.4, -0.5, -0.04]]],
       [-1.2, 2.6, 5.6, [[0.7, 5.6, -0.35, 0.06], [2.2, 6.2, 0.4, 0.02]]], [2.6, 5.4, 7.6, [[4.0, 7.6, -0.45, 0.05], [5.1, 8.6, 0.7, -0.02]]], [5.4, L, YW, [[6.6, YW, -0.8, 0.02]]]];
  // where a stretch is broken down, its ends lean back (the stones fell from the top first), so the breach steps down
  stretches.forEach(([x0, x1, yt, tops], i) => {
    const prev = stretches[i - 1], next = stretches[i + 1], dl = prev ? prev[2] - yt : 0, dr = next ? next[2] - yt : 0;
    const tilt = [[0, dl < -0.3 ? 0.07 : 0], [0, dr < -0.3 ? -0.07 : 0]];
    const p = sectionPart({ name: 'wall ' + (i + 1), x0: x0 - (i ? 0.02 : 0), x1: x1 + 0.02, yb: GND, yt, t: T, rt: 0.06, rb: 0.5, batter: 0.17, warp: 0.035, seed: 3 + i, tops, tilt });
    p.mason = mason(i, { topAt: () => yt }); PARTS.push(p);
  });
  // the gate: two great piers standing out from the wall both ways, the passage 6 m wide between them; the arch over it
  // has half fallen (its left half still springs from the left pier, broken off short of the crown; the rest lies in the
  // passage), the right pier broken lower
  if (o.gate) {
    const GT = 2.5, gp = (name, x0, x1, yt, tops, face) => { const p = sectionPart({ name, x0, x1, yb: GND, yt, t: GT, rt: 0.06, rb: 0.5, batter: 0.08, warp: 0.03, seed: 61 + face, tops }); p.mason = mason(60 + face, { topAt: () => yt, ivy: 7 }); PARTS.push(p); };
    gp('gate pier left', -7.6, -3.0, 15.6, [[-5.0, 15.6, 0.3, 0.05], [-3.6, 15.0, -0.5, 0]], 0);
    gp('gate pier right', 3.0, 7.6, 12.4, [[4.4, 12.4, -0.45, 0.06], [6.8, 13.4, 0.5, -0.04]], 1);
    const span = 6.0, r = span + 0.45, cx = 3.0, a0 = Math.PI, a1 = Math.acos(-cx / r) + 0.12, pts = [];
    for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; pts.push([cx + Math.cos(a) * r, 8.4 + Math.sin(a) * r, 0]); }
    pts[0][1] -= 0.3;
    const arc = tubePart({ name: 'gate arch (its left half)', points: pts, up: [0, 0, 1], radius: () => GT + 0.02, ends: [0.25, 0.55], seed: 67,
      split: a => 0.35 * Math.sin(a * 3 + 1) + 0.2 * Math.sin(a * 7),
      section: a => { const B = 0.45 / (GT + 0.02), c = Math.abs(Math.cos(a)), d = Math.abs(Math.sin(a)) / B; return 1 / Math.pow(Math.pow(c, 6) + Math.pow(d, 6), 1 / 6); } });
    arc.mason = { kind: 'arch', face: 66, dressed: true }; PARTS.push(arc);
    PARTS.push(heap('the fallen half of the arch', [1.6, 0, 0.4], 1.7, [2.6, 3.0], 68, 0.3));
  }
  // the parapet: along the outer edge of the walk, broken off over the breach and here and there
  const parGaps = o.variant === 'b' ? [[-17.0, -9.6], [6.6, 8.4], [21.8, 23.0]] : o.gate ? [[-4.2, 4.2]] : [[-8.6, 5.4], [17.2, 19.1]];
  let px = -L + 0.05; const parRuns = [];
  for (const [g0, g1] of [...parGaps, [L - 0.05, L]]) { if (g0 - px > 0.8) parRuns.push([px, g0]); px = g1; }
  parRuns.forEach(([x0, x1], i) => {
    const brk = [[x1 - 0.4, PAR.yt - 0.3, 0.6, 0.02], [x0 + 0.4, PAR.yt - 0.35, -0.55, -0.02]].filter((_, k) => !(k === 0 && x1 > L - 1) && !(k === 1 && x0 < -L + 1));
    const p = sectionPart({ name: 'parapet ' + (i + 1), x0, x1, yb: PAR.yb, yt: PAR.yt, t: PAR.t, rt: 0.04, rb: 0.03, batter: 0.02, warp: 0.02, seed: 21 + i, at: [0, 0, PAR.z], tops: brk });
    p.mason = mason(10 + i, { ivy: 0, topAt: () => PAR.yt }); PARTS.push(p);
    // its merlons, every 2.55 m, one in four or so lost
    for (let x = x0 + 0.9; x < x1 - 0.9; x += MER.every) {
      const k = Math.round((x + 40) * 7.3), lost = ((k * 2654435761) >>> 0) % 100 < 22; if (lost) continue;
      const broken = ((k * 40503) >>> 0) % 100 < 30;
      const m = sectionPart({ name: 'merlon ' + x.toFixed(1), x0: x - MER.len / 2, x1: x + MER.len / 2, yb: PAR.yt - 0.05, yt: MER.yt, t: PAR.t + 0.01, rt: 0.05, rb: 0.02, batter: 0, warp: 0.015, seed: k % 97,
        at: [0, 0, PAR.z], tops: broken ? [[x, MER.yt - 0.45, ((k % 7) - 3) * 0.22, 0.05]] : [] });
      m.mason = mason(30 + (k % 50), { ivy: 0, topAt: () => MER.yt }); PARTS.push(m);
    }
  });
  // what fell: blocks off the walk and the parapet, outside and in, and rubble banked against the foot of the breach
  const F = o.variant === 'b' ? [[[-13.5, 0, -4.6], 1.1, 0.5, 0.32, [0.15, 0.2], 0.4], [[-11.2, 0, -5.8], 0.9, 0.45, 0.3, [-0.2, 0.1], 1.3], [[7.4, 0, 3.6], 1.0, 0.42, 0.3, [0.25, -0.1], -0.7], [[22.5, 0, -4.1], 0.8, 0.4, 0.28, [-0.1, 0.25], 2.2]] : o.gate
    ? [[[-3.2, 0, -4.6], 1.1, 0.5, 0.32, [0.15, 0.2], 0.4], [[5.6, 0, -5.4], 0.9, 0.45, 0.3, [-0.2, 0.1], 1.3], [[-12.5, 0, 3.4], 1.0, 0.42, 0.3, [0.25, -0.1], -0.7]]
    : [[[-3.5, 0, -5.2], 1.1, 0.5, 0.32, [0.12, 0.2], 0.4], [[2.2, 0, -6.4], 0.9, 0.45, 0.3, [-0.2, 0.1], 1.3], [[0.6, 0, 5.0], 1.0, 0.42, 0.3, [0.25, -0.1], -0.7],
       [[-6.0, 0, 4.4], 0.8, 0.4, 0.28, [-0.1, 0.25], 2.2], [[18.5, 0, -3.9], 0.9, 0.45, 0.33, [0.1, -0.2], 0.9], [[-15.5, 0, -3.6], 0.7, 0.4, 0.26, [0.2, 0.15], -1.4]];
  F.forEach(([at, len, h, t, lean, yaw], i) => PARTS.push(fallen(sectionPart, 'fallen block ' + (i + 1), at, len, h, t, lean, yaw, 41 + i)));
  if (o.variant === 'b') PARTS.push(heap('rubble outside', [-13.0, 0, -3.3], 1.0, [3.4, 1.5], 54, 0.1));
  if (!o.gate && o.variant !== 'b') { PARTS.push(heap('rubble outside', [0.3, 0, -3.6], 2.6, [6.4, 2.6], 51, 0.08)); PARTS.push(heap('rubble inside', [-0.8, 0, 3.4], 2.0, [5.6, 2.2], 52, -0.1)); PARTS.push(heap('rubble spill', [3.4, 0, -6.4], 0.9, [3.0, 1.8], 53, 0.6)); }
  PARTS.forEach((p, i) => { p.index = i; });
  return {
    title: o.gate ? 'Curtain wall, the gate stretch' : o.variant === 'b' ? 'Curtain wall (its walk whole)' : 'Curtain wall',
    atlas: 2048,
    maps: { col: 2048, nx: 2048, ny: 2048, ao: 1024, moss: 1024 },
    budget: o.gate ? { near: 2800, far: 520 } : { near: 3400, far: 600 },
    maxEdge: { near: 3.5, far: 12 },
    uvTol: { near: 0.12, far: 0.45 },
    spacing: o.spacing || 0.03,
    ...COMMON,
    weight: p => (p.mason.kind === 'heap' ? 0.4 : p.mason.kind === 'block' ? 0.7 : 1),
    parts: PARTS,
    displace, paint,
  };
}
export default curtain();
