// Chris's moves for the Hoarmantle (ox), the Wickstoat (stoat) and the Forge-Spark (spark), copied from Coven of the Moon
// Faire (commit 7bd10af, game/battle/models/m7/moves/ox.js, stoat.js and spark.js; Coven is only read). Made a module: the
// wrapper taken off and each set exported instead of handed to Coven's loader. Nothing else changed.
// Played through common/plans8.js (PLANS.m7ox, m7stoat, m7spark).
// ---------------------------------------------------------------- ox.js
// ox.js: the Hoarmantle's moves (Coven of the Moon Faire, the peak-creatures job, November 24, 2026). Made here, in the
// form of Aethermoor M7's moves files, so the shared loader (m7-foe.js) plays it as it plays theirs. Each move is a pure
// pose of u (0..1 through the move) and t (the clock). Bones only turn; the whole body may move.
// Bones (hoarmantle/rig.py): hips, spine, chest, neck, head, and for each leg fl / fr / bl / br: _upper, _lower, _paw.
// The legs stand in the hollow under the hair; the hair is the body's, so it sways only as the body sways.
// three.js axes: +Z forward, +Y up; rotation.x > 0 pitches a forward-pointing bone down and swings a hanging leg back.
const ox = (() => {

const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const bump = (x) => Math.sin(Math.max(0, Math.min(1, x)) * Math.PI);
const seg = (u, a, b) => ease((u - a) / (b - a));
const LEGS = ['fl', 'fr', 'bl', 'br'];
function rx(b, n, v) { if (b[n]) b[n].rotation.x += v; }
function ry(b, n, v) { if (b[n]) b[n].rotation.y += v; }
function rz(b, n, v) { if (b[n]) b[n].rotation.z += v; }
// one leg lifted and set down: k 0..1, how far forward (fw) it reaches
function step1(b, l, k, fw) {
  const front = l[0] === 'f';
  rx(b, l + '_upper', -fw * k); rx(b, l + '_lower', (front ? -0.2 : 0.2) * bump(k)); rx(b, l + '_paw', (front ? 0.18 : -0.15) * bump(k));
}
// head down, horns forward (k 0..1)
function headDown(b, k) { rx(b, 'neck', 0.03 * k); rx(b, 'head', 0.2 * k); }   // the head does it; the neck, buried in hair, barely moves

const ox = {
  list: [['idle', 'Breathe'], ['walk', 'Walk'], ['trample', 'Trample'], ['breath', 'Winter Breath'], ['shake', 'Shake the Mantle'], ['hurt', 'Hit'], ['ko', 'Fall']],
  dur: { trample: 2.6, breath: 2.8, shake: 2.2, hurt: 1.1, ko: 3.0 },
  get MOVES() { return this.list; }, get DUR() { return this.dur; }, LUNGE: 'trample',
  ALIAS: { bite: 'trample', strike: 'trample', swipe: 'trample', lunge: 'trample', charge: 'trample', cast: 'breath', roar: 'breath', stomp: 'shake' },
  pose(F, move, u, t, step) {
    const b = F.bones, B = F.body, H = F.height, br = Math.sin(t * 1.15);
    // breathing slow and deep: the barrel rises and falls, the hair sways with it
    rx(b, 'chest', 0.02 * br); rx(b, 'spine', -0.012 * br); rx(b, 'neck', -0.015 * br);
    B.rotation.z = 0.006 * Math.sin(t * 0.7);         // the hair sways with the whole body, never twisted along it
    if (move === 'idle') return;
    if (move === 'walk') {
      // a slow heavy walk: one leg at a time (left hind, left fore, right hind, right fore), the body rolling over it
      const s = step * 0.5;
      const ph = { bl: 0, fl: Math.PI / 2, br: Math.PI, fr: Math.PI * 1.5 };
      // the legs stand still inside the hair (moving them tore the hem beside the hooves in M7's stretch check):
      // the walk is the body's heavy roll and bob
      B.rotation.z = 0.02 * Math.sin(s);
      B.position.y = 0.008 * H * Math.abs(Math.sin(s)); rx(b, 'head', 0.03 * Math.sin(s * 2)); ry(b, 'head', 0.03 * Math.sin(s));
      return;
    }
    if (move === 'trample') {
      // head down; a fore hoof paws the ground twice; the charge at 0.7; it pulls up and backs to its place
      const down = seg(u, 0, 0.18) * (1 - seg(u, 0.86, 1)), paw = u < 0.55 ? bump(((u - 0.15) / 0.2) % 1) * (u > 0.15 ? 1 : 0) : 0;
      const run = seg(u, 0.56, 0.7) * (1 - seg(u, 0.78, 1)), hook = bump((u - 0.64) / 0.16);
      headDown(b, 0.6 * down); rx(b, 'head', -0.1 * hook);
      // (a pawing hoof tore the hem beside it in M7's stretch check: the wind-up is the head lowered and the body rocking back and dipping twice)
      B.position.y -= 0.012 * H * paw; B.rotation.x += 0.02 * paw;
      B.position.z = 1.1 * run - 0.1 * down * (1 - run); B.position.y = -0.03 * H * down + 0.03 * H * bump((u - 0.56) / 0.14);
      B.rotation.x = 0.05 * down - 0.04 * hook;
      return;
    }
    if (move === 'breath') {
      // it lifts its head and draws in (the hump rises), then lowers it and breathes out long and cold over all four
      const draw = seg(u, 0, 0.35) * (1 - seg(u, 0.42, 0.55)), blow = seg(u, 0.45, 0.58) * (1 - seg(u, 0.85, 1));
      rx(b, 'head', -0.05 * draw + 0.03 * blow); B.rotation.x = -0.02 * draw + 0.015 * blow; B.position.y = 0.015 * H * draw;
      ry(b, 'head', 0.03 * Math.sin((u - 0.5) * 6) * blow); B.rotation.y = 0.05 * Math.sin((u - 0.5) * 6) * blow;
      return;
    }
    if (move === 'shake') {
      // braced, it shakes its whole mantle: a shudder from the head back along the body; snow and icicles fall at 0.5
      const k = seg(u, 0.1, 0.3) * (1 - seg(u, 0.75, 0.95)), w = Math.sin(u * 50);
      rz(b, 'head', 0.04 * w * k); B.rotation.z = 0.035 * Math.sin(u * 50 - 0.5) * k; B.position.x = 0.03 * Math.sin(u * 50) * k; headDown(b, 0.4 * k);
      return;
    }
    if (move === 'hurt') {
      const a = bump(u * 1.5) * (1 - seg(u, 0.6, 1));
      B.position.z = -0.12 * a; rx(b, 'head', -0.04 * a); B.rotation.x = -0.03 * a;
      B.rotation.z = 0.02 * a;
      return;
    }
    if (move === 'ko') {
      // it lowers its head, weary, and settles back on its haunches a little
      const k = seg(u, 0, 0.6);
      headDown(b, 0.5 * k);
      for (const l of ['bl', 'br']) { rx(b, l + '_upper', -0.05 * k); rx(b, l + '_lower', 0.08 * k); }
      B.position.y = -0.03 * H * k;
      return;
    }
  },
};

return ox;
})();
// ---------------------------------------------------------------- stoat.js
// stoat.js: the Wickstoat's moves (Coven of the Moon Faire, the peak-creatures job, November 24, 2026). Made here, in
// the form of Aethermoor M7's moves files (moves/hound.js is M7's own), so the shared loader (m7-foe.js) plays it as it
// plays theirs. Each move is a pure pose of u (0..1 through the move) and t (the clock). Bones only turn: nothing is
// scaled or slid (M7's no-stretching rule); the whole body may move.
// Bones (sculpt/wickstoat/rig.py): hips, spine, chest, neck, head, tail, tail2, tail3, tail4, and for each leg
// fl / fr / bl / br: _upper, _lower, _paw (the helpers, _blade, _haunch, neck_base, tail_root, are the loader's).
// three.js axes: +Z forward, +Y up; rotation.x > 0 pitches a forward-pointing bone down and swings a hanging leg back.
const stoat = (() => {

const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const bump = (x) => Math.sin(Math.max(0, Math.min(1, x)) * Math.PI);
const seg = (u, a, b) => ease((u - a) / (b - a));
const FRONT = ['fl', 'fr'], HIND = ['bl', 'br'];
function rx(b, n, v) { if (b[n]) b[n].rotation.x += v; }
function ry(b, n, v) { if (b[n]) b[n].rotation.y += v; }
function rz(b, n, v) { if (b[n]) b[n].rotation.z += v; }
// the long tail: yaw and pitch spread down its four bones, more toward the tip
function tail(b, yaw, pitch, curl) { const w = [0.5, 0.8, 1.0, 1.1]; ['tail', 'tail2', 'tail3', 'tail4'].forEach((n, i) => { ry(b, n, yaw * w[i]); rx(b, n, pitch * w[i] + (curl || 0) * i * 0.4); }); }
// the back's arch, spread along it: k > 0 humps the back up (as a stoat bounds), k < 0 stretches it long and low
function arch(b, k) { rx(b, 'hips', -0.9 * k); rx(b, 'spine', 0.55 * k); rx(b, 'chest', 0.55 * k); rx(b, 'neck', -0.15 * k); }
// the body snakes sideways: an S down its length (k: how far, one way or the other)
function snake(b, k) { ry(b, 'hips', 0.22 * k); ry(b, 'spine', -0.3 * k); ry(b, 'chest', -0.2 * k); ry(b, 'neck', 0.3 * k); ry(b, 'head', 0.1 * k); tail(b, -0.35 * k, 0); }
function crouch(b, k) {
  // (the legs bend at the joints that show, below the fur: M7's rule for a limb buried in the body)
  for (const l of FRONT) { rx(b, l + '_upper', 0.05 * k); rx(b, l + '_lower', -0.22 * k); rx(b, l + '_paw', 0.3 * k); }
  for (const l of HIND) { rx(b, l + '_upper', -0.05 * k); rx(b, l + '_lower', 0.22 * k); rx(b, l + '_paw', -0.3 * k); }
}

const stoat = {
  list: [['idle', 'Breathe'], ['walk', 'Bound'], ['pinch', 'Pinch'], ['skitter', 'Skitter'], ['glint', 'Glint'], ['hurt', 'Hit'], ['ko', 'Fall']],
  dur: { pinch: 1.2, skitter: 1.4, glint: 1.9, hurt: 0.8, ko: 2.2 },
  get MOVES() { return this.list; }, get DUR() { return this.dur; }, LUNGE: 'pinch',
  ALIAS: { bite: 'pinch', strike: 'pinch', swipe: 'pinch', lunge: 'pinch', cast: 'glint', roar: 'glint' },
  pose(F, move, u, t, step) {
    const b = F.bones, B = F.body, br = Math.sin(t * 3.1), H = F.height;
    // breathing under everything, quick and shallow; the tail never quite still
    rx(b, 'spine', -0.012 * br); rx(b, 'chest', 0.016 * br); rx(b, 'head', 0.02 * br);
    tail(b, 0.06 * Math.sin(t * 1.3), 0.01 * br);
    if (move === 'idle') return;
    if (move === 'walk') {
      // the bound: the back humps as the hind feet land under it, then stretches long as the forefeet reach
      const s = Math.sin(step), c = Math.cos(step);
      arch(b, 0.05 * s);
      for (const l of FRONT) { rx(b, l + '_upper', 0.05 * s); rx(b, l + '_lower', 0.03 * s - 0.15 * Math.max(0, -c)); rx(b, l + '_paw', 0.2 * Math.max(0, -c)); }
      for (const l of HIND) { rx(b, l + '_upper', -0.07 * s); rx(b, l + '_lower', -0.1 * s + 0.22 * Math.max(0, c)); rx(b, l + '_paw', -0.3 * Math.max(0, c)); }
      B.position.y = 0.06 * H * Math.max(0, Math.sin(step + 0.6)); B.rotation.x = 0.05 * c;
      rx(b, 'head', -0.08 * s); tail(b, 0.05 * c, 0.12 * s);
      return;
    }
    if (move === 'pinch') {
      // wind-up: low and long, head drawn back, tail up and quivering; the dart; the nip at 0.5; back again
      const low = seg(u, 0, 0.32) * (1 - seg(u, 0.38, 0.46)), dart = seg(u, 0.36, 0.5) * (1 - seg(u, 0.62, 1)), nip = bump((u - 0.44) / 0.14);
      crouch(b, low * 0.8); arch(b, -0.12 * low + 0.1 * dart);
      B.position.y = -0.1 * H * low; B.position.z = -0.12 * H * low + 0.7 * H * dart;
      rx(b, 'neck', -0.12 * low + 0.1 * dart); rx(b, 'head', 0.08 * low + 0.14 * nip);
      tail(b, 0.06 * Math.sin(t * 30) * low, -0.16 * low + 0.06 * dart);
      for (const l of FRONT) { rx(b, l + '_upper', -0.06 * dart); rx(b, l + '_lower', -0.2 * dart); }
      for (const l of HIND) { rx(b, l + '_upper', 0.08 * dart); rx(b, l + '_lower', 0.3 * dart); }
      return;
    }
    if (move === 'skitter') {
      // a darting S this way and that, its body snaking, too quick to pin down; it ends where it began
      const k = bump(u), w = Math.sin(u * Math.PI * 3);
      snake(b, 0.6 * w * k);
      B.position.x = 0.45 * H * w * k; B.rotation.y = -0.35 * w * k; B.position.y = 0.03 * H * Math.abs(Math.sin(u * Math.PI * 6)) * k;
      crouch(b, 0.35 * k);
      for (const l of FRONT) rx(b, l + '_lower', 0.18 * Math.sin(u * 40) * k);
      for (const l of HIND) rx(b, l + '_lower', -0.18 * Math.sin(u * 40) * k);
      return;
    }
    if (move === 'glint') {
      // it stands up tall on its hind legs (as a stoat does to look round), the spines flash at 0.55, it drops
      const up = seg(u, 0, 0.35) * (1 - seg(u, 0.75, 1)), th = 0.5 * up, flash = bump((u - 0.45) / 0.25);
      const zp = -0.24, sn = Math.sin(th);
      B.rotation.x = -th; B.position.y = -zp * sn * 0.9; B.position.z = zp * (1 - Math.cos(th)) + 0.05 * H * up;
      // it turns up about its hind feet, so the hind legs lean with the body and the hips need not bend
      for (const l of HIND) { rx(b, l + '_upper', 0.05 * th); rx(b, l + '_lower', 0.05 * th); rx(b, l + '_paw', 0.6 * th); }
      for (const l of FRONT) { rx(b, l + '_upper', -0.05 * up); rx(b, l + '_lower', -0.15 * up); rx(b, l + '_paw', 0.3 * up); }
      rx(b, 'neck', 0.08 * up); rx(b, 'head', 0.12 * up - 0.04 * flash);
      arch(b, -0.15 * flash);
      tail(b, 0.04 * Math.sin(t * 9) * up, 0.18 * up, 0.03 * up);
      return;
    }
    if (move === 'hurt') {
      const a = bump(u * 1.6) * (1 - seg(u, 0.6, 1));
      B.position.z = -0.25 * H * a; B.position.y = 0.05 * H * a; arch(b, 0.12 * a); snake(b, 0.3 * a);
      rx(b, 'head', -0.12 * a); tail(b, 0.08 * Math.sin(u * 30) * a, -0.12 * a);
      return;
    }
    if (move === 'ko') {
      // it curls down small, head on its paws, tail round it
      const down = seg(u, 0, 0.5), curl = seg(u, 0.3, 0.9);
      crouch(b, 0.55 * down); B.position.y = -0.16 * H * down;
      snake(b, 0.35 * curl); rx(b, 'neck', 0.1 * curl); rx(b, 'head', 0.15 * curl);
      tail(b, 0.3 * curl, 0.05 * curl);
      return;
    }
  },
};

return stoat;
})();
// ---------------------------------------------------------------- spark.js
// Coven: copied from Aethermoor M7 (prototypes/foe-hd/kit/js/moves/spark.js, commit 2070b57) and made a script: the word `export` taken off each
// line, and the set handed to M7.addMoves at the end (both marked Coven). Nothing else changed.
const spark = (() => {

// Moves for something that floats (the foe kit, November 23: the marsh-light and the forge-spark), posed by bone name:
// body (the floating thing, a root of its own), top (its flame or crown, flickering), drops (a root: what falls from
// it), ground (a root: what lies under it, staying put), and l_fist / r_fist (roots: things floating at its sides).
// Floating parts move whole (roots may move; nothing stretches). Positions are offsets from each root's rest.
// Pure poses of u (0..1 through the move) and t (the clock).
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const bump = (x) => Math.sin(Math.max(0, Math.min(1, x)) * Math.PI);
const seg = (u, a, b) => ease((u - a) / (b - a));
const NOOP = { rotation: { x: 0, y: 0, z: 0, set() {} }, position: { x: 0, y: 0, z: 0, set() {}, copy() {} }, scale: { set() {} }, userData: { p0: { x: 0, y: 0, z: 0 } } };

const MOVES = [['idle', 'Hover'], ['walk', 'Drift'], ['dart', 'Dart'], ['flare', 'Flare'], ['lure', 'Lure'],
  ['flicker', 'Flicker'], ['hurt', 'Hit'], ['ko', 'Gutter']];
const DUR = { dart: 1.0, flare: 1.4, lure: 2.0, flicker: 1.2, hurt: 0.8, ko: 1.8 };
const LUNGE = 'dart';
const ALIAS = { strike: 'dart', bite: 'dart', swipe: 'dart', cast: 'flare', roar: 'flare', singe: 'dart',
  'cold-fire': 'dart', gutter: 'ko' };

function reset(B) {
  for (const b of Object.values(B.bones)) { b.rotation.set(0, 0, 0); b.position.copy(b.userData.p0); b.scale.set(1, 1, 1); }
  B.body.position.set(0, 0, 0); B.body.rotation.set(0, 0, 0);
}
// move a root by an offset (three.js: x left of the foe, y up, z forward)
function off(b, x, y, z) { const p = b.userData.p0; b.position.set(p.x + x, p.y + y, p.z + z); }
function pose(B, move, u, t, step = 0) {
  reset(B);
  const b = new Proxy(B.bones, { get: (o, k) => o[k] || NOOP }), H = B.height || 0.6;
  const bob = 0.04 * H * Math.sin(t * 2.1);
  // it hovers: bobbing, turning a little; its flame flickers; what floats at its sides bobs out of step; drops fall
  off(b.body, 0, bob, 0); b.body.rotation.y = 0.15 * Math.sin(t * 0.7);
  b.top.rotation.z = 0.035 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 11.1); b.top.rotation.x = 0.03 * Math.sin(t * 5.7);
  off(b.l_fist, 0, 0.05 * H * Math.sin(t * 2.1 + 1.3), 0); off(b.r_fist, 0, 0.05 * H * Math.sin(t * 2.1 + 2.6), 0);
  b.l_fist.rotation.y = 0.4 * Math.sin(t * 0.9); b.r_fist.rotation.y = -0.4 * Math.sin(t * 0.8);
  const fall = (t * 0.8) % 1;
  off(b.drops, 0, -0.1 * H * fall * fall + bob * 0.5, 0);
  const all = (x, y, z) => { for (const n of ['body', 'l_fist', 'r_fist']) { const p = b[n].position; p.set(p.x + x, p.y + y, p.z + z); } const d = b.drops.position; d.set(d.x + x, d.y + y, d.z + z); };
  if (move === 'idle') return;
  if (move === 'walk') { b.body.rotation.x = 0.15; all(0, 0.02 * H * Math.sin(step * 2), 0); return; }
  if (move === 'dart') {
    // it darts in, touches you, and darts back
    const go = seg(u, 0.1, 0.4) * (1 - seg(u, 0.55, 0.9));
    all(0, -0.05 * H * go, 0.7 * H * go); b.body.rotation.x = 0.35 * go; b.top.rotation.x += -0.1 * go;
    off(b.l_fist, 0.15 * H * go, 0, 0.9 * H * go); off(b.r_fist, -0.15 * H * go, 0, 0.9 * H * go);
    return;
  }
  if (move === 'flare') {
    // it rises and flares white-hot; what floats at its sides flies out
    const k = seg(u, 0, 0.35) * (1 - seg(u, 0.75, 1)), shake = Math.sin(u * 70) * 0.04 * k;
    all(0, 0.12 * H * k, 0); b.top.rotation.z += shake; b.body.rotation.z = shake * 2;
    off(b.l_fist, 0.25 * H * k, 0.12 * H * k, 0); off(b.r_fist, -0.25 * H * k, 0.12 * H * k, 0);
    return;
  }
  if (move === 'lure') {
    // it bobs away over the water, slow and inviting, and back
    const away = bump(u);
    all(0.12 * H * Math.sin(u * Math.PI * 2), 0.06 * H * Math.sin(u * Math.PI * 4), -0.45 * H * away);
    b.body.rotation.y += 0.6 * Math.sin(u * Math.PI * 2);
    return;
  }
  if (move === 'flicker') {
    // it gutters down, and lights again a step away
    const out = seg(u, 0, 0.35) * (1 - seg(u, 0.4, 0.45)), back = seg(u, 0.45, 0.8);
    all(0.25 * H * back, -0.3 * H * out + 0.0 * back, 0);
    b.body.rotation.x = 0.5 * out; b.top.rotation.x += 0.1 * out;
    return;
  }
  if (move === 'hurt') {
    const a = bump(u * 1.6) * (1 - seg(u, 0.6, 1));
    all(0, 0.03 * H * a, -0.18 * H * a); b.body.rotation.x = -0.4 * a; b.top.rotation.z += 0.07 * Math.sin(u * 40) * a;
    return;
  }
  if (move === 'ko') {
    // it gutters and sinks to the ground, tipping over
    const k = seg(u, 0, 0.8);
    all(0, -0.42 * H * k, 0); b.body.rotation.z = 1.2 * seg(u, 0.4, 1); b.top.rotation.x += 0.12 * k;
    off(b.l_fist, 0.1 * H * k, -0.4 * H * k, 0); off(b.r_fist, -0.1 * H * k, -0.4 * H * k, 0);
  }
}

return { MOVES, DUR, LUNGE, ALIAS, pose };
})();
export { ox, stoat, spark };
