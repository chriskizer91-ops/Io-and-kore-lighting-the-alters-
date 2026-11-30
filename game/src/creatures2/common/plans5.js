// Moves for the creatures of Northwood, Harvest Downs and the Stormwall (slip creatures5, November 29, 2026).
// Adds body plans to common/anim.js's PLANS without changing that file (it is imported once, by catalog.js):
//   perch  - the perching and flying birds: raven, crow, rook, gull, puffin, sea eagle, Nightwing the great owl
//   seal   - the grey seal (galumphing on the rocks)
//   crab   - the shore crab (sideways on eight legs, two claws)
//   quad5  - the four-legged kit's moves (PLANS.quad) plus the new ones: the goat's and ram's butt, the lynx's pounce,
//            the hare's boxing, the cat's wash, browsing, the horse's graze and buck, a sit-and-blink thank-you
// Same move names as every other creature: idle, walk, run, attack, flinch, calmed, thanks, wild.
import { PLANS, env } from './anim.js';
const { sin, cos, abs, max, min, PI } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// -------------------------------------------------------------------------------- perching and flying birds
// Bones: root hips chest neck head jaw tail | l_leg l_foot | l_wing0 l_wing1 l_wing2 (and r_).
// The wings are modelled open (for flight); P.fold folds them along the body: [wing0 x, y, z, wing1 y, wing2 y, wing1 z].
// The bones keep three.js's own order (XYZ), so the fold is worked out for it: x -PI/2 and z +PI/2 turn the open wing's
// span to point back and its leading edge up; y (beta) then tucks the trailing edge in under the body; a little more x
// drops the tips. P.foldP moves the folded wing's root out onto the side of the body [x, y, z] (metres); P.foldS shrinks the
// arm and the hand as they fold [wing0, wing1] (a rigid wing would reach far past the tail).
// P: { fold, foldP, hop (hops instead of walking), flyH (height in flight, in sizes), beat (wingbeats a second),
//      attack: 'peck' | 'swoop' | 'dive', wild: 'peck' | 'preen' | 'call' | 'watch', thanks: 'bow' | 'spread', size (metres) }
PLANS.perch = (o, m, t, P, st) => {
  const F = P.fold || [-1.72, 0.9, 1.5708, 0, 0, 0], FP = P.foldP || [0, 0, 0], FS = P.foldS || [0.8, 0.5], S = P.size || 0.4;
  const fold = (k, flap = 0, f2 = 0, spread = 0) => { // k = 1 folded, 0 open
    for (const [s, q] of [['l_', 1], ['r_', -1]]) {
      o.p(s + 'wing0', q * FP[0] * k, FP[1] * k, FP[2] * k); o.s(s + 'wing0', 1 + (FS[0] - 1) * k); o.s(s + 'wing1', 1 + (FS[1] - 1) * k); // a folded wing is shorter: the hand tucks under the arm
      o.r(s + 'wing0', F[0] * k, q * (F[1] * k - spread * 0.3), q * (F[2] * k + flap));
      o.r(s + 'wing1', 0, q * F[3] * k, q * (f2 * 0.4 + F[5] * k));
      o.r(s + 'wing2', 0, q * F[4] * k, q * f2 * 0.6);
    }
  };
  const look = (k = 1) => { const a = sin(t * 0.6 + st.seed) * 0.9 + sin(t * 1.7 + st.seed * 3) * 0.3; const snap = Math.round(a * 3) / 3; o.r('head', sin(t * 0.9 + st.seed) * 0.06 * k, snap * 0.55 * k, 0); };
  const legs = (a, b) => { o.r('l_leg', a, 0, 0); o.r('r_leg', b, 0, 0); o.r('l_foot', -a * 0.6, 0, 0); o.r('r_foot', -b * 0.6, 0, 0); };
  const beat = P.beat || 6;
  o.r('chest', sin(t * 2.2) * 0.015, 0, 0);
  if (m === 'idle') { fold(1); look(); o.r('tail', sin(t * 1.1 + st.seed) * 0.04, 0, 0); }
  else if (m === 'walk') {
    if (P.hop) { const c = (t * 1.8) % 1, hop = sin(PI * clamp(c / 0.45)); fold(0.95, 0.15 * hop); o.root.y = 0.25 * S * hop; legs(-0.5 * hop, -0.5 * hop); o.r('tail', 0.2 * hop, 0, 0); o.r('neck', -0.15 * hop, 0, 0); }
    else { const ph = t * (P.walkF || 6), s1 = sin(ph); fold(1); legs(0.45 * s1, -0.45 * s1); o.root.y = -abs(s1) * 0.02 * S; o.r('hips', 0, 0, s1 * 0.07); o.r('chest', 0, s1 * 0.05, 0); o.r('neck', sin(ph * 2) * 0.12, 0, 0); o.r('head', -sin(ph * 2) * 0.1, 0, 0); }
  } else if (m === 'run') { // flight
    const f = sin(t * beat * PI * 0.5 * 2); fold(0, f * 0.8, sin(t * beat * PI - 0.8)); o.root.y = (P.flyH ?? 0.4) * S + sin(t * beat * PI + 1) * 0.04 * S;
    o.r('hips', -0.12, 0, 0); legs(1.0, 1.0); o.r('tail', -0.12, 0, 0); o.r('neck', -0.15, 0, 0); o.r('head', 0.2, 0, 0);
  } else if (m === 'attack') {
    const style = P.attack || 'peck';
    if (style === 'peck') { // a jab of the bill with the wings half raised
      const wind = env(t, 0, 0.3, 0.38, 0.45), jab = env(t, 0.38, 0.5, 0.65, 0.95);
      fold(1 - 0.5 * wind - 0.3 * jab, 0.3 * wind); o.r('hips', -0.2 * wind + 0.45 * jab, 0, 0); o.r('neck', -0.4 * wind + 0.6 * jab, 0, 0); o.r('head', -0.2 * wind + 0.35 * jab, 0, 0);
      o.r('jaw', 0.45 * env(t, 0.42, 0.5, 0.6, 0.75), 0, 0); o.root.z = 0.35 * S * jab;
    } else { // a swoop or a dive: up, then down at the witches with the feet (or the bill) first
      const rise = env(t, 0, 0.25, 0.45, 0.55), strike = env(t, 0.45, 0.6, 0.8, 1.05), dive = style === 'dive';
      fold(0, 0.5 * rise + 0.9 * strike * sin(t * 20), 0.3 * rise); o.root.y = (0.9 * rise + 0.25 * (1 - strike)) * S; o.root.z = 0.5 * S * strike;
      o.r('hips', (dive ? 0.5 : -0.6) * strike, 0, 0); legs((dive ? 1.0 : -1.3) * strike + 0.8 * rise, (dive ? 1.0 : -1.3) * strike + 0.8 * rise); o.r('head', 0.3 * strike, 0, 0); o.r('jaw', dive ? 0.5 * strike : 0, 0, 0);
    }
  } else if (m === 'flinch') {
    const k = env(t, 0, 0.06, 0.2, 0.6); fold(1 - 0.45 * k, 0.4 * k); o.s('chest', 1 + 0.1 * k); o.r('neck', -0.3 * k, 0, 0); o.r('head', -0.25 * k, 0, 0.1 * k); o.root.z = -0.08 * S * k;
  } else if (m === 'calmed') { // ruffles and shakes, the wings droop, it settles down
    const shake = env(t, 0, 0.1, 0.9, 1.2) * sin(t * 32), down = env(t, 0.8, 1.5, 2.4, 3.2);
    fold(1 - 0.4 * env(t, 0, 0.1, 0.9, 1.2) - 0.15 * down, shake * 0.3); o.s('chest', 1 + 0.08 * down + 0.04 * abs(shake)); o.r('neck', 0.3 * down, 0, 0); o.r('head', 0.35 * down, shake * 0.2, 0); legs(-0.3 * down, -0.3 * down); o.root.y = -0.08 * S * down;
  } else if (m === 'thanks') { // a slow bow, the wings opened a little like a cloak; the head dips once
    const bow = env(t, 0.2, 0.9, 1.9, 2.7), dip = env(t, 1.0, 1.25, 1.5, 1.8), spread = P.thanks === 'spread' ? bow : 0;
    fold(1 - 0.25 * bow - 0.55 * spread, 0, 0, 0); o.r('hips', 0.3 * bow, 0, 0); o.r('neck', 0.35 * bow + 0.2 * dip, 0, 0); o.r('head', 0.3 * bow + 0.25 * dip, 0, 0.2 * dip);
  } else if (m === 'wild') {
    const g = P.wild || 'peck', T = 7, c = t % T;
    if (g === 'peck') { // looks about, pecks at the ground three times, looks up again
      fold(1); const down = env(c, 1.0, 1.4, 4.2, 4.7), pk = down * max(0, sin(c * 9)) ** 3;
      o.r('hips', 0.35 * down, 0, 0); o.r('neck', 0.5 * down + 0.3 * pk, 0, 0); o.r('head', 0.35 * down + 0.3 * pk, 0, 0); o.r('tail', -0.3 * down, 0, 0); if (c < 1 || c > 4.7) look(0.8);
    } else if (g === 'preen') { const pr = env(c, 1.5, 2.0, 4.6, 5.1); fold(1 - 0.15 * pr, 0, 0); o.r('neck', 0.5 * pr, 0.9 * pr, 0); o.r('head', 0.5 * pr + sin(c * 14) * 0.1 * pr, 0.7 * pr, 0); o.r('l_wing0', 0, -0.25 * pr, 0.35 * pr); if (pr < 0.1) look(); }
    else if (g === 'call') { // the gull's long call: the head down, then thrown back with the bill wide
      fold(1); const bend = env(c, 1.0, 1.3, 1.6, 1.8), throwB = env(c, 1.7, 1.9, 3.2, 3.6), cry = throwB * (0.6 + 0.4 * sin(c * 22));
      o.r('neck', 0.7 * bend - 0.8 * throwB, 0, 0); o.r('head', 0.4 * bend - 0.6 * throwB, 0, 0); o.r('jaw', 0.6 * cry, 0, 0); o.r('hips', 0.2 * bend, 0, 0); if (c > 4) look();
    } else { fold(1); look(1.3); o.r('tail', sin(c * 2) * 0.03, 0, 0); } // watch: still, looking about
  }
};

// -------------------------------------------------------------------------------- the grey seal
// Bones: root hips spine chest neck head jaw | l_fore l_hand (fore flipper) | l_hind (hind flipper) and r_.
PLANS.seal = (o, m, t, P, st) => {
  const L = P.len || 1.8;
  const breath = sin(t * 1.4) * 0.012; o.r('chest', breath, 0, 0);
  const flip = (a, b) => { o.r('l_fore', 0, 0, a); o.r('r_fore', 0, 0, -a); o.r('l_hand', b, 0, 0); o.r('r_hand', b, 0, 0); };
  if (m === 'idle') { o.r('neck', -0.15 + sin(t * 0.5 + st.seed) * 0.05, sin(t * 0.35) * 0.2, 0); o.r('head', 0.1, sin(t * 0.7 + 1) * 0.15, 0); o.r('l_hind', 0, sin(t * 0.8) * 0.1, 0); o.r('r_hind', 0, -sin(t * 0.8) * 0.1, 0); }
  else if (m === 'walk' || m === 'run') { // galumphing: the body humps from the chest back, the fore flippers prop it
    const f = m === 'run' ? 3.2 : 1.6, ph = t * f * PI * 2, hump = sin(ph);
    o.r('chest', -0.12 * hump, 0, 0); o.r('spine', 0.22 * hump, 0, 0); o.r('hips', -0.14 * hump, 0, 0); o.r('neck', -0.25 + 0.15 * hump, 0, 0); o.r('head', 0.1 - 0.1 * hump, 0, 0);
    o.root.y = max(0, hump) * 0.05 * L * (m === 'run' ? 1.6 : 1); o.root.z = 0; flip(0.35 * max(0, -hump), -0.4 * max(0, -hump));
    o.r('l_hind', 0.3 * hump, 0, 0); o.r('r_hind', 0.3 * hump, 0, 0);
  } else if (m === 'attack') { // rears its front, then lunges and bites
    const rear = env(t, 0, 0.3, 0.4, 0.5), lunge = env(t, 0.4, 0.55, 0.7, 1.0), bite = env(t, 0.45, 0.55, 0.65, 0.8);
    o.r('chest', -0.3 * rear + 0.2 * lunge, 0, 0); o.r('neck', -0.5 * rear + 0.5 * lunge, 0, 0); o.r('head', 0.2 * rear - 0.15 * lunge, 0, 0); o.r('jaw', 0.7 * bite, 0, 0); o.root.z = 0.25 * L * lunge; o.root.y = 0.05 * L * rear;
    flip(0.4 * rear, -0.3 * rear);
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); o.r('neck', 0.35 * k, 0.2 * k, 0); o.r('head', -0.25 * k, 0, 0); o.r('chest', 0.1 * k, 0, 0); o.root.z = -0.04 * L * k; flip(0.3 * k, 0); }
  else if (m === 'calmed') { const sh = env(t, 0, 0.1, 0.9, 1.2) * sin(t * 30) * 0.08, flop = env(t, 0.8, 1.5, 2.4, 3.2); o.r('chest', 0, sh, sh); o.r('hips', 0, -sh, 0); o.r('neck', 0.45 * flop, 0, 0); o.r('head', 0.2 * flop, 0, 0); o.root.y = -0.02 * L * flop; flip(-0.2 * flop, 0); }
  else if (m === 'thanks') { // rolls onto its side and waves a fore flipper, as seals do
    const roll = env(t, 0.2, 0.7, 2.2, 2.8), wave = env(t, 0.7, 0.9, 2.0, 2.3) * sin(t * 9);
    o.root.rz = 0.9 * roll; o.root.y = 0.03 * L * roll; o.r('l_fore', 0, 0, 0.9 * roll + 0.5 * wave); o.r('l_hand', 0.3 * wave, 0, 0); o.r('neck', -0.2 * roll, 0, 0); o.r('head', -0.1 * roll, 0, -0.3 * roll);
  } else if (m === 'wild') { // basking in a banana curve, head and tail up; now and then a scratch with a fore flipper
    const T = 8, c = t % T, curve = env(c, 0.5, 1.5, 5.0, 6.0), scr = env(c, 2.0, 2.3, 3.6, 4.0);
    o.r('chest', -0.12 * curve, 0, 0); o.r('neck', -0.4 * curve, 0, 0); o.r('hips', 0.15 * curve, 0, 0); o.r('l_hind', -0.5 * curve, 0.3 * curve, 0); o.r('r_hind', -0.5 * curve, -0.3 * curve, 0);
    o.r('l_fore', 0, 0, 0.6 * scr); o.r('l_hand', 0.4 * scr + sin(c * 16) * 0.3 * scr, 0, 0); o.r('head', 0.1 * curve, sin(c * 0.4) * 0.3, 0);
  }
};

// -------------------------------------------------------------------------------- the shore crab
// Bones: root body | l_arm l_claw l_pinch (the moving finger) l_eye | l_leg0a l_leg0b ... l_leg3a l_leg3b (and r_).
PLANS.crab = (o, m, t, P, st) => {
  const W = P.width || 0.09;
  const legs = (ph, amp, lift) => { for (const [s, q] of [['l_', 1], ['r_', -1]]) for (let k = 0; k < 4; k++) { const p = ph + k * PI / 2 + (q < 0 ? PI : 0), sw = sin(p), up = max(0, cos(p)); o.r(`${s}leg${k}a`, sw * amp, 0, q * up * lift); o.r(`${s}leg${k}b`, 0, 0, -q * up * lift * 0.6); } };
  const claws = (a, open) => { for (const [s, q] of [['l_', 1], ['r_', -1]]) { o.r(s + 'arm', -a, 0, q * a * 0.3); o.r(s + 'claw', -a * 0.6, 0, 0); o.r(s + 'pinch', 0, -q * open, 0); } };
  const eyes = (k) => { o.r('l_eye', k, 0, 0); o.r('r_eye', k, 0, 0); };
  if (m === 'idle') { legs(0, 0, 0); claws(0.05 + sin(t * 1.3 + st.seed) * 0.05, 0.1 + 0.1 * max(0, sin(t * 2.2))); eyes(sin(t * 0.7) * 0.1); o.root.y = sin(t * 1.5) * 0.002; }
  else if (m === 'walk' || m === 'run') { // sideways, as crabs go
    const f = m === 'run' ? 14 : 7; legs(t * f, 0.35, 0.4); claws(0.15, 0.1); o.root.x = 0; o.root.y = abs(sin(t * f)) * 0.004; o.root.rz = sin(t * f) * 0.04; o.root.ry = PI / 2 * 0; eyes(-0.2);
  } else if (m === 'attack') { // both claws up and wide, then a snap
    const up = env(t, 0, 0.3, 0.6, 0.9), snap = env(t, 0.45, 0.52, 0.62, 0.8);
    claws(0.9 * up, 0.5 * up * (1 - snap)); o.root.y = 0.02 * W * 10 * up; o.r('body', -0.25 * up, 0, 0); o.root.z = 0.3 * W * snap * 10 * 0.1; eyes(-0.3 * up);
    for (const [s, q] of [['l_', 1], ['r_', -1]]) for (let k = 2; k < 4; k++) o.r(`${s}leg${k}a`, 0, 0, -q * 0.2 * up);
  } else if (m === 'flinch') { const k = env(t, 0, 0.05, 0.2, 0.6); claws(-0.3 * k, 0); o.root.y = -0.004 * k; eyes(0.6 * k); for (const [s, q] of [['l_', 1], ['r_', -1]]) for (let j = 0; j < 4; j++) o.r(`${s}leg${j}a`, 0, 0, q * 0.25 * k); }
  else if (m === 'calmed') { const shake = env(t, 0, 0.1, 0.8, 1.1) * sin(t * 40) * 0.1, tuck = env(t, 0.8, 1.4, 2.3, 3.2); o.r('body', 0, 0, shake); claws(-0.4 * tuck, 0); eyes(0.7 * tuck); o.root.y = -0.006 * tuck; for (const [s, q] of [['l_', 1], ['r_', -1]]) for (let j = 0; j < 4; j++) o.r(`${s}leg${j}a`, 0, 0, q * 0.3 * tuck); }
  else if (m === 'thanks') { // raises both claws, clicks them twice, a little side-step
    const up = env(t, 0.2, 0.6, 2.0, 2.6), click = env(t, 0.9, 1.0, 1.1, 1.2) + env(t, 1.4, 1.5, 1.6, 1.7); claws(0.7 * up, 0.4 * up * (1 - click)); eyes(-0.2 * up); legs(t * 6, 0.15 * env(t, 1.8, 2.0, 2.4, 2.7), 0.2);
  } else if (m === 'wild') { // picks at the rock with its claws and feeds, one claw then the other
    const c = t % 5, a = max(0, sin(c * 3)), b = max(0, sin(c * 3 + PI)); legs(0, 0, 0);
    o.r('l_arm', -0.25 + 0.35 * a, 0, 0.2 * a); o.r('l_claw', 0.4 * a, 0, 0); o.r('l_pinch', 0, -0.3 * (1 - a), 0); o.r('r_arm', -0.25 + 0.35 * b, 0, -0.2 * b); o.r('r_claw', 0.4 * b, 0, 0); o.r('r_pinch', 0, 0.3 * (1 - b), 0); eyes(sin(c) * 0.1);
  }
};

// -------------------------------------------------------------------------------- the four-legged kit, with new moves
// P.attack: 'butt' (goats, the ram: up on the hind legs, then down with the horns), 'pounce' (the lynx), 'box' (the hare),
//   'buck' (the horse: a kick with both hind legs), or any of PLANS.quad's ('lunge', 'toss', 'rear', 'strike').
// P.wild: 'wash' (a cat licks a forepaw and wipes its face), 'browse' (a goat reaches up into a bush), 'stretch' (the
//   lynx), or any of PLANS.quad's. P.thanks: 'sit' (sits and slowly blinks: the lynx), or any of PLANS.quad's.
PLANS.quad5 = (o, m, t, P, st) => {
  const H = P.height || 0.5;
  const ears = (k) => { o.r('ear_l', 0, 0, k); o.r('ear_r', 0, 0, -k); };
  if (m === 'attack' && P.attack === 'butt') {
    const rear = env(t, 0.0, 0.35, 0.45, 0.6), drop = env(t, 0.45, 0.6, 0.72, 1.05);
    o.r('hips', -0.5 * rear + 0.1 * drop, 0, 0); o.r('spine', -0.1 * rear, 0, 0);
    for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 0.5 * rear, 0, 0); o.r(l + 'l', -0.3 * rear, 0, 0); o.r(l + 'f', 0.25 * rear, 0, 0); }
    for (const l of ['l_f', 'r_f']) { o.r(l + 'u', -0.6 * rear, 0, 0); o.r(l + 'l', -0.8 * rear, 0, 0); o.r(l + 'f', 1.0 * rear, 0, 0); }
    o.r('neck0', -0.3 * rear + 0.55 * drop, 0, 0); o.r('head', 0.35 * rear + 0.45 * drop, 0, 0); o.root.z = 0.35 * drop * H; ears(-0.4);
    return;
  }
  if (m === 'attack' && P.attack === 'pounce') {
    const crouch = env(t, 0, 0.3, 0.38, 0.45), leap = env(t, 0.38, 0.55, 0.7, 1.0), swipe = env(t, 0.55, 0.62, 0.7, 0.85);
    o.root.y = -0.15 * crouch * H + 0.3 * leap * H * sin(PI * clamp((t - 0.38) / 0.5)); o.root.z = 0.6 * leap * H;
    for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 0.5 * crouch - 0.5 * leap, 0, 0); o.r(l + 'l', -0.7 * crouch + 0.5 * leap, 0, 0); o.r(l + 'f', 0.4 * crouch, 0, 0); }
    for (const [l, q] of [['l_f', 1], ['r_f', -1]]) { o.r(l + 'u', 0.3 * crouch - 1.1 * leap, 0, q * 0.15 * leap); o.r(l + 'l', -0.4 * crouch + 0.4 * leap - 0.6 * swipe, 0, 0); o.r(l + 'f', 0.5 * swipe, 0, 0); }
    o.r('hips', 0.1 * crouch - 0.15 * leap, 0, 0); o.r('neck0', -0.2 * crouch, 0, 0); o.r('head', 0.15 * crouch, 0, 0); o.r('jaw', 0.5 * swipe, 0, 0); ears(-0.6); o.r('tail0', -0.3 - 0.3 * leap, 0, 0);
    return;
  }
  if (m === 'attack' && P.attack === 'box') { // the hare stands up and boxes with its forepaws
    const up = env(t, 0, 0.25, 0.85, 1.05), jab = up * sin(t * 22);
    o.r('hips', -1.0 * up, 0, 0); o.r('spine', -0.2 * up, 0, 0); o.r('neck0', 0.55 * up, 0, 0); o.r('head', 0.5 * up, 0, 0); ears(-0.3 * up);
    for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 0.9 * up, 0, 0); o.r(l + 'l', -0.4 * up, 0, 0); o.r(l + 'f', -0.5 * up, 0, 0); }
    o.r('l_fu', -1.1 * up - 0.5 * max(0, jab), 0, 0); o.r('r_fu', -1.1 * up - 0.5 * max(0, -jab), 0, 0); o.r('l_fl', -0.4 * up, 0, 0); o.r('r_fl', -0.4 * up, 0, 0); o.root.y = 0.03 * up * H;
    return;
  }
  if (m === 'attack' && P.attack === 'buck') { // the horse: weight forward, both hind legs kick out behind
    const load = env(t, 0, 0.3, 0.35, 0.45), kick = env(t, 0.38, 0.5, 0.65, 1.0);
    o.r('hips', 0.35 * kick - 0.05 * load, 0, 0); o.r('spine', 0.1 * kick, 0, 0); o.r('neck0', 0.4 * kick, 0, 0); o.r('head', 0.3 * kick, 0, 0);
    for (const l of ['l_b', 'r_b']) { o.r(l + 'u', -0.15 * load - 0.9 * kick, 0, 0); o.r(l + 'l', 0.4 * load + 0.5 * kick, 0, 0); o.r(l + 'f', 0.3 * load + 0.4 * kick, 0, 0); }
    for (const l of ['l_f', 'r_f']) o.r(l + 'u', 0.25 * kick, 0, 0); o.root.y = 0.04 * kick * H; ears(-0.6); o.r('tail0', 0.6 * kick, 0, 0);
    return;
  }
  if (m === 'wild' && P.wild === 'wash') { // the cat licks a forepaw and wipes its face, then looks about
    const T = 6, c = t % T, k = env(c, 0.4, 0.8, 4.2, 4.8), lick = sin(c * 7);
    o.r('hips', 0.1 * k, 0, 0); o.r('l_fu', -1.0 * k, 0, -0.25 * k); o.r('l_fl', -1.2 * k, 0, 0); o.r('l_ff', 0.6 * k + 0.2 * lick * k, 0, 0);
    o.r('neck0', 0.2 * k, 0.15 * k, 0); o.r('head', 0.3 * k + 0.15 * lick * k, 0.25 * k, 0.2 * k); o.r('jaw', 0.15 * max(0, lick) * k, 0, 0); ears(0.1 * k);
    o.r('tail0', 0, sin(c * 1.3) * 0.2, 0); o.r('tail1', 0, sin(c * 1.3 - 0.6) * 0.3, 0);
    return;
  }
  if (m === 'wild' && P.wild === 'browse') { // the goat rears to reach into a bush, nibbles, comes down
    const T = 7, c = t % T, k = env(c, 0.8, 1.6, 4.4, 5.2), nib = sin(c * 8) * 0.06 * k;
    o.r('hips', -0.55 * k, 0, 0); for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 0.55 * k, 0, 0); o.r(l + 'l', -0.25 * k, 0, 0); o.r(l + 'f', 0.2 * k, 0, 0); }
    for (const l of ['l_f', 'r_f']) { o.r(l + 'u', -0.7 * k, 0, 0); o.r(l + 'l', -0.6 * k, 0, 0); o.r(l + 'f', 0.8 * k, 0, 0); }
    o.r('neck0', -0.25 * k, 0, 0); o.r('head', -0.2 * k + nib, sin(c * 0.8) * 0.15 * k, 0); o.r('jaw', abs(sin(c * 8)) * 0.1 * k, 0, 0); ears(0.15);
    o.r('tail0', 0, 0, sin(c * 9) * 0.3);
    return;
  }
  if (m === 'wild' && P.wild === 'stretch') { // the lynx: a long stretch, forelegs out, rump up; then sits and looks about
    const T = 8, c = t % T, k = env(c, 0.5, 1.4, 2.6, 3.4), sit = env(c, 3.6, 4.4, 6.8, 7.6);
    for (const l of ['l_f', 'r_f']) { o.r(l + 'u', -0.9 * k, 0, 0); o.r(l + 'l', 0.4 * k, 0, 0); o.r(l + 'f', 0.2 * k, 0, 0); }
    o.r('hips', 0.15 * k - 0.55 * sit, 0, 0); o.r('spine', 0.1 * k, 0, 0); o.root.y = -0.12 * k * H; o.r('neck0', -0.2 * k + 0.35 * sit, sin(c * 0.6) * 0.3 * sit, 0); o.r('head', 0.25 * k + 0.2 * sit, sin(c * 0.9) * 0.2 * sit, 0); o.r('jaw', 0.35 * env(c, 1.0, 1.3, 1.9, 2.3), 0, 0);
    for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 0.9 * sit, 0, 0); o.r(l + 'l', -1.4 * sit, 0, 0); o.r(l + 'f', 0.7 * sit, 0, 0); }
    for (const l of ['l_f', 'r_f']) o.r(l + 'u', 0.3 * sit, 0, 0);
    o.root.y += -0.22 * sit * H; ears(0); o.r('tail0', -0.5 * sit, 0, 0);
    return;
  }
  if (m === 'thanks' && P.thanks === 'sit') { // sits down, slowly closes its eyes and dips its head (a cat's thank-you)
    const sit = env(t, 0.2, 0.8, 2.3, 2.9), blink = env(t, 1.1, 1.3, 1.6, 1.8);
    o.r('hips', -0.38 * sit, 0, 0); for (const l of ['l_b', 'r_b']) { o.r(l + 'u', 1.05 * sit, 0, 0); o.r(l + 'l', -1.75 * sit, 0, 0); o.r(l + 'f', 0.95 * sit, 0, 0); }
    for (const l of ['l_f', 'r_f']) { o.r(l + 'u', 0.32 * sit, 0, 0); o.r(l + 'l', 0.05 * sit, 0, 0); } o.root.y = -0.2 * sit * H; o.root.z = -0.08 * sit * H;
    o.r('neck0', 0.35 * sit, 0, 0); o.r('head', 0.15 * sit + 0.35 * blink, 0, 0.15 * blink); ears(0.1 * sit); o.r('tail0', -0.4 * sit, 0, 0); o.r('tail1', 0, 0.3 * sit, 0);
    return;
  }
  PLANS.quad(o, m, t, P, st);
};
