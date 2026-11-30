// Body plans and moves for the creatures of Frostcrown Peaks, the Red Mesas and the Glass Desert (slip creatures8).
// The shared plans live in common/anim.js (unchanged): this file only adds new plans and new one-shot moves to its
// tables (PLANS, ONE_SHOT, AFTER) when it is imported (catalog.js imports it). Same rules as anim.js: one function per
// body plan writes a pose for any move at any moment; moves cross-fade. Every beast has stand (idle), walk, run, attack,
// flinch, calmed, thanks (the thank-you) and wild (its own life); some have a move of their own.
import { PLANS, ONE_SHOT, AFTER, env } from './anim.js';
import * as M8 from './m7moves8.js';
const { sin, cos, abs, max, min, PI, round, floor } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const addNew = (o, tbl) => { for (const [k, v] of Object.entries(tbl)) if (!(k in o)) o[k] = v; };
// one-shot moves of this slip's own (seconds), and what follows them
addNew(ONE_SHOT, { rattle: 2.4, sound: 4.0, flash: 1.6, gnaw: 3.0, turn: 3.0, breath: 2.8, shake: 2.2, shell: 3.2, freeze: 2.6, spirit: 3.6, glint: 1.9, flare: 1.4 });
addNew(AFTER, { rattle: 'idle', sound: 'idle', flash: 'idle', gnaw: 'idle', turn: 'idle', breath: 'idle', shake: 'idle', shell: 'idle', freeze: 'idle', spirit: 'idle', glint: 'idle', flare: 'idle' });

// ---- birds on the owl's bones: wings modelled open, folded along the body by these angles (the bones turn in the
// kit's own XYZ order: x a quarter turn back lays the trailing edge down the flank, z a quarter turn sweeps the span back)
function wings(o, P) {
  const F = P.fold || [-0.2, 1.45, -1.3, 0.22, 0.18, 0];
  return (k, flap = 0, f2 = 0, spread = 0) => { // k = 1 folded, 0 open; spread lifts the open wings up like a mantle
    for (const [s, q] of [['l_', 1], ['r_', -1]]) {
      o.r(s + 'wing0', F[0] * k, q * F[1] * k, q * (F[2] * k + flap + spread));
      o.r(s + 'wing1', 0, q * F[3] * k, q * (f2 * 0.4 + F[5] * k));
      o.r(s + 'wing2', 0, q * F[4] * k, q * f2 * 0.6);
    }
  };
}
// ---- the ptarmigan: a ground bird. Walks with a bob, pecks at the snow, bursts up whirring.
PLANS.fowl = (o, m, t, P, st) => {
  const fold = wings(o, P), look = () => { const a = sin(t * 0.6 + st.seed) * 0.9 + sin(t * 1.7) * 0.3; o.r('head', 0, round(a * 2) / 2 * 0.5, 0); };
  o.r('chest', sin(t * 2.4) * 0.012, 0, 0);
  if (m === 'idle') { fold(1); look(); o.r('tail', sin(t * 1.1) * 0.03, 0, 0); }
  else if (m === 'walk' || m === 'wild') {
    const ph = t * (m === 'wild' ? 3.2 : 4.4), c = t % 5, peck = m === 'wild' ? env(c, 1.2, 1.35, 1.5, 1.7) + env(c, 2.0, 2.15, 2.3, 2.5) + env(c, 3.4, 3.55, 3.7, 3.9) : 0, scratch = m === 'wild' ? env(c, 4.0, 4.1, 4.5, 4.7) * sin(c * 30) : 0;
    const walking = m === 'walk' ? 1 : 1 - sst(0.9, 1.1, c) * (1 - sst(3.9, 4.0, c));
    fold(1); o.r('l_leg', sin(ph) * 0.45 * walking + 0.4 * scratch, 0, 0); o.r('r_leg', -sin(ph) * 0.45 * walking, 0, 0); o.r('l_foot', -max(0, cos(ph)) * 0.5 * walking, 0, 0); o.r('r_foot', -max(0, -cos(ph)) * 0.5 * walking, 0, 0);
    o.r('hips', 0, 0, sin(ph) * 0.06 * walking); o.root.y = -abs(sin(ph)) * 0.006 * walking;
    const bob = sin(ph * 2) * 0.12 * walking; o.r('neck', bob + 0.9 * peck, 0, 0); o.r('head', -bob * 0.6 + 0.5 * peck, 0, 0); o.r('hips', 0.25 * peck, 0, 0); o.r('tail', -0.15 * peck, 0, 0);
  } else if (m === 'run') { // the burst of whirring flight
    const f = sin(t * 22); fold(0, f * 0.7, sin(t * 22 - 0.8)); o.root.y = 0.14 + sin(t * 3) * 0.02; o.r('hips', -0.12, 0, 0); o.r('l_leg', 1.0, 0, 0); o.r('r_leg', 1.0, 0, 0); o.r('tail', -0.2, 0, 0);
  } else if (m === 'attack') { // a fluttering jump and a peck
    const up = env(t, 0.1, 0.35, 0.55, 0.8), peck = env(t, 0.45, 0.55, 0.65, 0.85);
    fold(1 - up, sin(t * 30) * 0.6 * up, 0.3 * up); o.root.y = 0.06 * up; o.root.z = 0.08 * up; o.r('neck', 0.8 * peck, 0, 0); o.r('head', 0.4 * peck, 0, 0); o.r('l_leg', -0.7 * up, 0, 0); o.r('r_leg', -0.7 * up, 0, 0);
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); fold(1 - 0.3 * k, 0.3 * k); o.s('chest', 1 + 0.12 * k); o.r('head', -0.3 * k, 0, 0); o.root.z = -0.03 * k; }
  else if (m === 'calmed') { const sh = env(t, 0, 0.1, 0.9, 1.2) * sin(t * 32), down = env(t, 0.8, 1.5, 2.4, 3.2); fold(1 - 0.4 * env(t, 0, 0.1, 0.9, 1.2), sh * 0.3); o.s('chest', 1 + 0.1 * down); o.r('neck', 0.5 * down, 0, 0); o.r('head', 0.3 * down, 0, 0); o.root.y = -0.02 * down; }
  else if (m === 'thanks') { const bow = env(t, 0.2, 0.9, 1.9, 2.7), fan = env(t, 0.9, 1.2, 1.7, 2.1); fold(1 - 0.25 * fan); o.r('hips', 0.3 * bow, 0, 0); o.r('neck', 0.5 * bow, 0, 0); o.r('head', 0.3 * bow, 0, 0); o.r('tail', -0.5 * fan, 0, 0); o.s('chest', 1 + 0.06 * fan); }
};
// ---- the vulture: hunched on the ground, teetering on the air, and sunning with its wings held open
PLANS.raptor = (o, m, t, P, st) => {
  const fold = wings(o, P), look = (k = 1) => { const a = sin(t * 0.35 + st.seed) * 0.8; o.r('head', 0, a * 0.6 * k, sin(t * 0.5) * 0.1 * k); };
  o.r('chest', sin(t * 1.6) * 0.01, 0, 0);
  if (m === 'idle') { fold(1); look(); o.r('neck', 0.25, 0, 0); o.r('head', -0.2, 0, 0); }
  else if (m === 'walk') { // a heavy hopping walk, the wings a little open for balance
    const c = (t * 1.5) % 1, hop = sin(PI * clamp(c / 0.5)); fold(0.8, 0.25 * hop, 0, 0.1 * hop); o.root.y = 0.05 * hop; o.r('l_leg', -0.5 * hop, 0, 0); o.r('r_leg', -0.5 * hop, 0, 0); o.r('neck', 0.3 - 0.15 * hop, 0, 0);
  } else if (m === 'run') { // soaring: wings wide, now and then a slow beat, teetering side to side
    const beat = env(t % 4, 0, 0.3, 0.6, 0.9) * sin(t * 6); fold(0, beat * 0.5, 0, 0.18); o.root.y = 0.5 + sin(t * 0.8) * 0.03; o.root.rz = sin(t * 1.3) * 0.18; o.r('l_leg', 1.1, 0, 0); o.r('r_leg', 1.1, 0, 0); o.r('tail', -0.1, 0, 0); o.r('hips', -0.15, 0, 0);
  } else if (m === 'attack') { // the mantle: wings spread and raised, then a lunge with the bill
    const mant = env(t, 0, 0.3, 0.75, 1.05), lunge = env(t, 0.4, 0.55, 0.7, 0.95);
    fold(1 - mant, 0, 0, 0.5 * mant); o.r('neck', -0.2 * mant + 0.9 * lunge, 0, 0); o.r('head', 0.4 * lunge, 0, 0); o.r('hips', 0.25 * lunge, 0, 0); o.root.z = 0.12 * lunge;
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); fold(1 - 0.5 * k, 0.4 * k); o.r('neck', -0.4 * k, 0, 0); o.root.z = -0.05 * k; }
  else if (m === 'calmed') { const sh = env(t, 0, 0.1, 0.9, 1.2) * sin(t * 26), droop = env(t, 0.8, 1.5, 2.4, 3.2); fold(1 - 0.6 * droop, sh * 0.25, 0, -0.35 * droop); o.r('neck', 0.6 * droop, 0, 0); o.r('head', 0.4 * droop, 0, 0); o.root.y = -0.03 * droop; }
  else if (m === 'thanks') { const bow = env(t, 0.2, 1.0, 1.9, 2.8); fold(1 - 0.7 * bow, 0, 0, 0.2 * bow); o.r('hips', 0.35 * bow, 0, 0); o.r('neck', 0.6 * bow, 0, 0); o.r('head', 0.35 * bow, 0, 0); }
  else if (m === 'wild') { // sunning: it turns to the sun and holds its wings wide open, still; now and then it folds and looks round
    const c = t % 10, open = env(c, 0.5, 1.6, 7.5, 8.5); fold(1 - open, 0, 0, 0.12 * open); o.r('chest', -0.12 * open, 0, 0); o.r('neck', 0.25 * (1 - open), 0, 0); look(1 - 0.6 * open);
  }
};

// ---- snakes: a chain from the middle out (f0..f5 to the head, b0..b6 to the tail), so the head rises while the tail lies flat
PLANS.snake = (o, m, t, P, st) => {
  const NF = 6, NB = 7, V = !!P.viper;
  const bend = (f, amp, kap, ph0 = 0, k0 = 1) => { // a lateral S travelling down the body
    for (let k = 0; k < NF; k++) { const s = 0.5 + (k + 1) * 0.07; o.r('f' + k, 0, amp * sin(t * f - s * kap + ph0) * k0, 0); }
    for (let k = 0; k < NB; k++) { const s = 0.5 - (k + 1) * 0.06; o.r('b' + k, 0, -amp * sin(t * f - s * kap + ph0) * (0.7 + 0.04 * k), 0); }
  };
  const tongue = (k = 1) => { const c = (t + st.seed) % 2.2, fl = env(c, 0.0, 0.06, 0.18, 0.26) + env(c, 0.3, 0.36, 0.46, 0.54); o.p('tongue', 0, 0, 2.0 * (P.R || 0.03) * fl * k); o.r('tongue', sin(t * 60) * 0.25 * fl, 0, 0); };
  const raise = (k, hood = 0) => { // the front lifted in an S, the head held level
    o.r('f1', -0.32 * k, 0, 0); o.r('f2', -0.42 * k, 0, 0); o.r('f3', 0.18 * k, 0, 0); o.r('f4', 0.34 * k, 0, 0); o.r('f5', 0.24 * k, 0, 0); o.r('head', 0.05 * k - hood, 0, 0);
    o.r('f2', 0, 0.35 * k, 0); o.r('f3', 0, -0.55 * k, 0); o.r('f4', 0, 0.3 * k, 0);
  };
  const rattle = (k) => { o.r('b4', 0.18 * k, 0, 0); o.r('b5', 0.28 * k, 0, 0); o.r('b6', 0.32 * k, 0, 0); o.r('rattle', 0.1 * k, sin(t * 75) * 0.2 * k, 0); };
  const coil = (k) => { // a loose rest curve
    for (let i = 0; i < NB; i++) o.r('b' + i, 0, -0.42 * k, 0); for (let i = 0; i < 2; i++) o.r('f' + i, 0, 0.3 * k, 0); };
  if (m === 'idle') { coil(1); raise(V ? 0.35 : 1); bend(1.2, 0.03, 8); if (!V) rattle(0.6 + 0.4 * env(t % 6, 2, 2.2, 3.2, 3.6)); tongue(); }
  else if (m === 'walk') { bend(3.2, 0.32, 10); raise(0.15); tongue(0.5); }
  else if (m === 'run') { bend(6.5, 0.42, 10); raise(0.1); }
  else if (m === 'attack') { // the strike: the S tightens, then the front throws forward, jaw wide
    const load = env(t, 0, 0.35, 0.42, 0.5), go = env(t, 0.42, 0.52, 0.7, 1.0), bite = env(t, 0.48, 0.55, 0.68, 0.85);
    coil(1); raise(1 + 0.35 * load - 0.9 * go); o.r('f2', 0, 0.3 * load, 0); o.r('f3', 0, -0.4 * load, 0);
    for (let k = 1; k < NF; k++) o.r('f' + k, 0.06 * go, 0, 0); o.root.z = 0.35 * go * (P.len || 1); o.r('jaw', 0.9 * bite, 0, 0); o.r('head', -0.25 * bite, 0, 0); if (!V) rattle(1);
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); coil(1); raise(1 - 0.5 * k); o.r('f3', 0, 0.5 * k, 0); o.r('head', -0.3 * k, 0.3 * k, 0); o.root.z = -0.06 * k * (P.len || 1); if (!V) rattle(1); }
  else if (m === 'calmed') { // the rattle slows and stops, the front sinks, the body lies easy
    const fall = env(t, 0.6, 1.4, 2.5, 3.3); coil(1 - 0.5 * fall); raise(1 - fall); if (!V) rattle(1 - sst(0.2, 1.2, t)); bend(14, 0.04 * env(t, 0, 0.1, 0.8, 1.1), 12); o.r('head', 0.15 * fall, 0, 0);
  } else if (m === 'thanks') { // the head rises slowly, sways once to each side, and bows down to the sand
    const up = env(t, 0.2, 0.9, 1.9, 2.7), sway = env(t, 0.9, 1.1, 1.8, 2.0) * sin((t - 0.9) * PI * 1.4), bow = env(t, 1.8, 2.2, 2.5, 2.9);
    coil(0.6); raise(0.4 + 0.8 * up); o.r('f4', 0, 0.35 * sway, 0); o.r('head', 0.6 * bow, 0, 0); tongue(1);
  } else if (m === 'wild') {
    if (V) { // the viper shuffles into the sand until only its eyes and horns show, then rises again
      const c = t % 9, sink = env(c, 1.0, 2.6, 6.5, 7.6); coil(0.8); bend(5, 0.08 * env(c, 0.8, 1.0, 2.4, 2.7), 14); o.root.y = -0.85 * sink * (P.R || 0.03); o.r('head', -0.05 * sink, 0, 0); tongue(1 - sink);
    } else { // basking: a loose coil in the sun, the head turning, the tongue tasting the air
      const c = t % 7; coil(1); raise(0.45); o.r('head', 0, 0.4 * sin(c * 0.6), 0); bend(0.8, 0.04, 8); tongue(1);
    }
  } else if (m === 'rattle') { // the warning: up in its S, the tail high and buzzing
    const k = env(t, 0, 0.3, 2.0, 2.4); coil(1); raise(1 + 0.25 * k); rattle(1.2 * k + 0.4); o.r('head', 0, sin(t * 3) * 0.15 * k, 0); tongue(1);
  }
};

// ---- the collared lizard: a sprawling trot, a sprint on its hind legs, push-ups to show itself
PLANS.lizard = (o, m, t, P, st) => {
  const legs = [['l_f', 0, 1, 1], ['r_b', 0, 0, -1], ['r_f', PI, 1, -1], ['l_b', PI, 0, 1]]; // diagonal pairs
  const tail = (f, a, ph = 0) => { for (let k = 0; k < 6; k++) o.r('tail' + k, 0, a * sin(t * f - k * 0.6 + ph), 0); };
  const trot = (f, amp) => {
    const ph = t * f;
    for (const [l, off, front, s] of legs) { const p = ph + off, sw = sin(p), up = max(0, cos(p));
      o.r(l + 'u', 0, s * sw * amp, s * up * 0.6 * amp); o.r(l + 'l', 0, 0, -s * up * 0.5 * amp); o.r(l + 'f', 0, -s * sw * amp * 0.5, 0); void front; }
    o.r('spine', 0, sin(ph) * 0.22 * amp, 0); o.r('chest', 0, -sin(ph) * 0.15 * amp, 0); o.r('hips', 0, -sin(ph) * 0.12 * amp, 0); tail(f, 0.22 * amp, PI / 2); o.r('head', 0, sin(ph) * 0.12 * amp, 0);
  };
  const pushups = (k, f = 7) => { const pu = max(0, sin(t * f)) * k; o.r('l_fl', 0, 0, -0.6 * pu); o.r('r_fl', 0, 0, 0.6 * pu); o.r('l_fu', 0, 0, -0.3 * pu); o.r('r_fu', 0, 0, 0.3 * pu); o.r('chest', -0.25 * pu, 0, 0); o.r('head', 0.15 * pu, 0, 0); o.root.y = 0.004 * pu; };
  if (m === 'idle') { o.r('neck', -0.15, 0, 0); o.r('head', 0.1, sin(t * 0.5 + st.seed) * 0.3, 0); tail(1, 0.05); o.r('chest', sin(t * 3) * 0.02, 0, 0); }
  else if (m === 'walk') trot(7, 0.6);
  else if (m === 'run') { // up on its hind legs, the forelegs tucked, the tail held up behind
    const ph = t * 16, up = 0.9; o.r('hips', -up * 0.6, 0, 0); o.root.y = 0.022 + abs(sin(ph)) * 0.006;
    for (const [l, s, off] of [['l_b', 1, 0], ['r_b', -1, PI]]) { const p = ph + off; o.r(l + 'u', sin(p) * 0.9, 0, s * 0.3); o.r(l + 'l', 0, 0, -s * max(0, cos(p)) * 0.6); }
    for (const [l, s] of [['l_f', 1], ['r_f', -1]]) { o.r(l + 'u', 0.7, -s * 0.6, s * 0.4); o.r(l + 'l', 0, 0, -s * 0.6); }
    o.r('tail0', 0.45, 0, 0); o.r('tail1', 0.15, 0, 0); tail(16, 0.1); o.r('neck', 0.35, 0, 0); o.r('head', 0.15, 0, 0);
  } else if (m === 'attack') { const crouch = env(t, 0, 0.3, 0.35, 0.45), go = env(t, 0.35, 0.5, 0.7, 1.0), bite = env(t, 0.42, 0.5, 0.7, 0.85);
    o.r('chest', 0.1 * crouch - 0.3 * go, 0, 0); o.r('neck', -0.2 * go, 0, 0); o.r('jaw', 0.8 * bite, 0, 0); o.root.z = 0.05 * go; o.root.y = 0.006 * go; tail(10, 0.2 * go);
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); o.r('chest', 0.2 * k, 0.3 * k, 0); o.r('head', -0.2 * k, 0, 0); o.root.z = -0.02 * k; tail(20, 0.2 * k); }
  else if (m === 'calmed') { const shiver = env(t, 0, 0.1, 0.8, 1.1) * sin(t * 30) * 0.08, flat = env(t, 0.7, 1.4, 2.4, 3.2); o.r('chest', shiver, 0, 0); o.root.y = -0.008 * flat;
    for (const [l, , , s] of legs) o.r(l + 'u', 0, 0, -s * 0.5 * flat); o.r('head', 0.15 * flat, 0, 0); o.r('neck', 0.1 * flat, 0, 0); }
  else if (m === 'thanks') { const k = env(t, 0.2, 0.4, 2.4, 2.8); pushups(k, 9); o.r('head', 0, 0.2 * env(t, 1.6, 1.8, 2.3, 2.6), 0); }
  else if (m === 'wild') { // basking on a warm rock: flat, still, then a run of push-ups and a look round
    const c = t % 8, bask = env(c, 0.2, 0.8, 4.0, 4.5), pu = env(c, 4.6, 4.8, 6.0, 6.3); o.root.y = -0.005 * bask; for (const [l, , , s] of legs) o.r(l + 'u', 0, 0, -s * 0.35 * bask);
    pushups(pu, 9); o.r('head', 0, 0.4 * sin(c * 0.5) * (1 - bask), 0);
  }
};

// ---- the glass scorpion: eight legs in two waves, the pincers before it, the sting over its back
PLANS.scorpion = (o, m, t, P, st) => {
  const legs = (f, amp) => { for (const [sd, q] of [['l_', 1], ['r_', -1]]) for (let k = 0; k < 4; k++) { const p = t * f + k * PI / 2 + (q > 0 ? 0 : PI), sw = sin(p), up = max(0, cos(p));
    o.r(`${sd}leg${k}a`, 0, q * sw * amp, -q * up * 0.35 * amp); o.r(`${sd}leg${k}b`, 0, 0, q * up * 0.25 * amp); } };
  const tailK = (k, sway = 0) => { for (let i = 0; i < 5; i++) o.r('tail' + i, -0.08 * k * (i + 1) / 5, sway * (i < 2 ? 1 : 0.3), 0); o.r('sting', -0.15 * k, 0, 0); };
  const claws = (open, reach = 0) => { for (const [sd, q] of [['l_', 1], ['r_', -1]]) { o.r(sd + 'arm0', 0, -q * 0.25 * reach, 0); o.r(sd + 'arm1', 0, q * 0.35 * reach, 0); o.r(sd + 'finger', 0, -q * 0.45 * open, 0); } };
  if (m === 'idle') { tailK(0.2 * sin(t * 1.1), 0.08 * sin(t * 0.7)); claws(0.3 + 0.3 * env(t % 4, 1, 1.1, 1.3, 1.5), 0); legs(0.0, 0); }
  else if (m === 'walk') { legs(9, 0.35); tailK(0, 0.05 * sin(t * 4.5)); claws(0.2, 0.1); }
  else if (m === 'run') { legs(17, 0.45); tailK(-0.4, 0.05 * sin(t * 8)); claws(0.1, 0.25); }
  else if (m === 'attack') { // the pincers grab, then the sting comes over its head
    const grab = env(t, 0, 0.2, 0.5, 0.8), sting = env(t, 0.35, 0.55, 0.65, 0.95), snap = env(t, 0.15, 0.22, 0.4, 0.55);
    claws(1 - snap, grab); for (let i = 0; i < 5; i++) o.r('tail' + i, 0.32 * sting, 0, 0); o.r('sting', 0.6 * sting, 0, 0); o.root.z = 0.012 * grab * (P.len || 1);
  } else if (m === 'flinch') { const k = env(t, 0, 0.06, 0.2, 0.6); tailK(-1.2 * k); claws(0.8 * k, -0.5 * k); o.root.z = -0.008 * k; o.root.y = 0.003 * k; }
  else if (m === 'calmed') { const lay = env(t, 0.6, 1.4, 2.5, 3.3); legs(25 * env(t, 0, 0.1, 0.7, 1.0), 0.12 * env(t, 0, 0.1, 0.7, 1.0)); tailK(-0.4 * env(t, 0, 0.2, 0.6, 1.0) + 1.6 * lay); claws(0, -0.4 * lay);
    o.root.y = -0.006 * lay; for (const [sd, q] of [['l_', 1], ['r_', -1]]) for (let k = 0; k < 4; k++) o.r(`${sd}leg${k}a`, 0, 0, q * 0.25 * lay); }
  else if (m === 'thanks') { // the pincers rise together, open, and lower slowly; the sting lies down behind it
    const up = env(t, 0.2, 0.8, 1.9, 2.7), open = env(t, 0.8, 1.1, 1.6, 2.0); claws(open, 0); for (const [sd] of [['l_'], ['r_']]) o.r(sd + 'arm0', -0.6 * up, 0, 0); tailK(1.2 * up); o.r('body', 0.1 * up, 0, 0);
  } else if (m === 'wild') { // stilting: up on its toes to let the night air under it, the pincers clacking now and then
    const c = t % 6, stilt = env(c, 0.3, 1.0, 4.5, 5.2), clack = env(c, 2.0, 2.05, 2.15, 2.2) + env(c, 2.4, 2.45, 2.55, 2.6);
    for (const [sd, q] of [['l_', 1], ['r_', -1]]) for (let k = 0; k < 4; k++) { o.r(`${sd}leg${k}a`, 0, 0, -q * 0.25 * stilt); o.r(`${sd}leg${k}b`, 0, 0, q * 0.35 * stilt); }
    o.root.y = 0.012 * stilt * (P.len || 1); claws(0.6 * (1 - clack), 0); tailK(0.3 * stilt, 0.06 * sin(c * 1.5));
  }
};

// ---- Old Shellback, the mesa tortoise: slow, heavy, the head and legs drawn into the shell
PLANS.tortoise = (o, m, t, P, st) => {
  const legs = [['l_f', 0, 1], ['r_b', PI * 0.5, 0], ['r_f', PI, 1], ['l_b', PI * 1.5, 0]];
  const step = (f, amp) => { for (const [l, off, front] of legs) { const p = t * f + off, sw = sin(p), up = max(0, cos(p));
    o.r(l + 'u', -sw * amp, 0, 0); o.r(l + 'l', (front ? -0.35 : 0.3) * up * amp * 2, 0, 0); o.r(l + 'f', (front ? 0.3 : -0.25) * up * amp * 2, 0, 0); }
    o.r('body', 0, 0, sin(t * f) * 0.02); o.root.y = -abs(sin(t * f)) * 0.006; o.r('neck0', 0, sin(t * f) * 0.06, 0); };
  const withdraw = k => { o.p('neck0', 0, -0.06 * k, -0.42 * k); o.r('neck0', 0.4 * k, 0, 0); o.r('neck1', -0.5 * k, 0, 0); o.r('head', 0.2 * k, 0, 0);
    for (const [l, , front] of legs) { o.r(l + 'u', (front ? 0.4 : -0.4) * k, 0, (l[0] === 'l' ? -0.5 : 0.5) * k); o.r(l + 'l', (front ? 0.5 : -0.5) * k, 0, 0); } o.root.y = -0.32 * k; };
  o.s('body', 1 + 0.004 * sin(t * 0.9));
  if (m === 'idle') { o.r('neck0', sin(t * 0.3 + st.seed) * 0.05, sin(t * 0.25) * 0.2, 0); o.r('head', sin(t * 0.4) * 0.05, sin(t * 0.33 + 1) * 0.15, 0); }
  else if (m === 'walk') step(1.5, 0.22);
  else if (m === 'run') { step(2.6, 0.3); o.r('neck0', -0.15, 0, 0); }
  else if (m === 'attack') { // it rears its front up and brings it down: the ground shakes; then the beak snaps
    const rear = env(t, 0, 0.45, 0.55, 0.65), slam = env(t, 0.55, 0.65, 0.7, 1.05), snap = env(t, 0.7, 0.8, 0.9, 1.05);
    o.root.rx = -0.22 * rear; o.root.y = 0.12 * rear; for (const l of ['l_f', 'r_f']) { o.r(l + 'u', -0.55 * rear, 0, 0); o.r(l + 'l', 0.3 * rear, 0, 0); } for (const l of ['l_b', 'r_b']) o.r(l + 'u', 0.2 * rear, 0, 0);
    o.root.z = 0.05 * slam; o.r('neck0', -0.3 * rear + 0.25 * snap, 0, 0); o.r('jaw', 0.5 * snap, 0, 0);
  } else if (m === 'flinch') { withdraw(env(t, 0, 0.1, 0.3, 0.7) * 0.55); }
  else if (m === 'calmed') { // into the shell, a long still moment, then out again
    const k = env(t, 0.2, 0.8, 2.5, 3.3); withdraw(k); o.r('body', 0, 0, sin(t * 20) * 0.01 * env(t, 0, 0.1, 0.5, 0.8));
  } else if (m === 'thanks') { const nod = env(t, 0.3, 1.0, 1.8, 2.6), blink = env(t, 1.0, 1.15, 1.35, 1.5); o.r('neck0', 0.3 * nod, 0, 0); o.r('neck1', 0.2 * nod, 0, 0); o.r('head', 0.35 * nod + 0.1 * blink, 0, 0); o.r('jaw', 0.1 * nod, 0, 0); o.p('neck0', 0, 0, 0.1 * nod); }
  else if (m === 'wild') { // grazing the flowers at its feet: the long neck reaches down, the beak works
    const c = t % 8, down = env(c, 0.5, 1.6, 5.5, 6.5), chew = abs(sin(c * 4)) * down; o.r('neck0', 0.55 * down, sin(c * 0.4) * 0.15 * down, 0); o.r('neck1', 0.35 * down, 0, 0); o.r('head', 0.2 * down, 0, 0); o.r('jaw', 0.25 * chew, 0, 0); o.p('neck0', 0, 0, 0.12 * down);
  } else if (m === 'shell') { // the spirit's shield: it draws in and the shell rises over the witches
    const k = env(t, 0.1, 0.6, 2.6, 3.2); withdraw(k); o.root.y = -0.32 * k + 0.6 * env(t, 0.6, 1.2, 2.4, 3.0);
  }
};

// ---- Old Sounding, the sand whale: under the sand, rising, breaching, singing. P.sink: how deep it swims (model metres)
PLANS.whale = (o, m, t, P, st) => {
  const N = 7, sink = P.sink ?? 0.75;
  const flex = (f, amp, ph = 0) => { for (let k = 0; k < N; k++) o.r('s' + k, amp * (0.25 + 0.75 * (k + 1) / N) * sin(t * f - k * 0.55 + ph), 0, 0); o.r('fluke', amp * 1.4 * sin(t * f - N * 0.55 + ph), 0, 0); };
  const fins = (k, f = 0.8) => { o.r('l_fin', 0, 0, sin(t * f) * 0.12 * k); o.r('r_fin', 0, 0, -sin(t * f) * 0.12 * k); };
  if (m === 'idle') { o.root.y = -0.3 + 0.04 * sin(t * 0.5); flex(0.5, 0.03); fins(1); } // resting on the sand, most of it showing
  else if (m === 'walk') { o.root.y = -sink - 0.1 + 0.05 * sin(t * 0.9); flex(0.9, 0.08); fins(0.6, 1); }
  else if (m === 'run') { const arc = sin(t * 1.1); o.root.y = -sink - 0.2 + 0.5 * max(0, arc); o.root.rx = -0.18 * cos(t * 1.1); flex(1.6, 0.12); fins(0.4, 1.6); }
  else if (m === 'attack') { // the breach: up out of the sand, then crashing down
    const rise = env(t, 0.1, 1.0, 1.25, 1.8), fall = sst(1.25, 2.2, t) * (1 - sst(2.4, 3.0, t));
    o.root.y = -sink + 1.6 * rise - 0.2 * fall; o.root.rx = -0.75 * rise + 0.25 * fall; o.root.z = 0.6 * rise; flex(2, 0.1 * rise); o.r('jaw', 0.25 * env(t, 0.8, 1.0, 1.3, 1.6), 0, 0);
    o.r('l_fin', 0, 0, 0.6 * rise); o.r('r_fin', 0, 0, -0.6 * rise);
  } else if (m === 'flinch') { const k = env(t, 0, 0.1, 0.3, 0.8); o.root.y = -sink - 0.35 * k; o.root.rz = 0.25 * k; flex(3, 0.06 * k); }
  else if (m === 'calmed') { // it rolls on its side, its flipper in the air, and lets the sand take it
    const roll = env(t, 0.5, 1.6, 3.0, 4.2); o.root.y = -sink + 0.15 * roll - 0.1 * sst(3.2, 4.2, t); o.root.rz = 1.25 * roll; flex(0.6, 0.04); o.r('l_fin', 0, 0, 0.5 * roll);
  } else if (m === 'thanks') { // it rises gently, rolls to show a long pale flipper and waves it, and sounds
    const up = env(t, 0.2, 1.0, 2.8, 3.6), wave = env(t, 0.9, 1.2, 2.4, 2.8) * sin((t - 0.9) * 5); o.root.y = -sink + 0.35 * up; o.root.rz = 0.55 * up; o.r('l_fin', 0, 0.2 * wave, 0.5 * up + 0.35 * wave); o.r('jaw', 0.12 * env(t, 1.8, 2.1, 2.6, 3.0), 0, 0); flex(0.5, 0.04);
  } else if (m === 'wild' || m === 'sound') { // sounding at night: the head lifts out of the sand, the throat swells, a slow song
    const T = m === 'sound' ? ONE_SHOT.sound : 9, c = t % T, lift = env(c, 0.3, 1.5, T - 1.8, T - 0.4), song = env(c, 1.2, 1.6, T - 2.0, T - 1.0);
    o.root.y = -sink + 0.2 * lift; o.r('head', -0.22 * lift, 0, 0); o.r('s0', 0.12 * lift, 0, 0); o.r('s1', 0.08 * lift, 0, 0); o.r('jaw', (0.06 + 0.05 * sin(c * 3)) * song, 0, 0); o.s('jaw', 1 + 0.04 * song * sin(c * 2.2)); flex(0.4, 0.03); fins(0.6, 0.5);
  }
};

// ---- Chris's Hoarmantle and Forge-Spark (copied from Coven, with Chris's own moves, common/m7moves8.js):
// their moves files pose a stand-in skeleton and a body; this hands that over as a pose, like PLANS.m7walker.
// The moves Chris did not make (calmed, thank-you, wild life) are made here from his.
const mock = () => { const v = () => ({ x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; }, copy(p) { this.x = p.x; this.y = p.y; this.z = p.z; return this; } }); return { rotation: v(), position: v(), scale: v(), userData: { p0: { x: 0, y: 0, z: 0 } } }; };
function m7pose(o, st, P, fill) {
  if (!st.F) { const bones = {}; for (const n of P.boneNames) bones[n] = mock(); st.F = { bones, body: { position: mock().position, rotation: mock().rotation }, height: P.H || 1 }; }
  const F = st.F; for (const b of Object.values(F.bones)) { b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); } F.body.position.set(0, 0, 0); F.body.rotation.set(0, 0, 0);
  fill(F);
  for (const n of P.boneNames) { const r = F.bones[n].rotation, p = F.bones[n].position; if (r.x || r.y || r.z) o.r(n, r.x, r.y, r.z); if (p.x || p.y || p.z) o.p(n, p.x, p.y, p.z); }
  const bp = F.body.position, br = F.body.rotation; o.root.x += bp.x; o.root.y += bp.y; o.root.z += bp.z; o.root.rx += br.x; o.root.ry += br.y; o.root.rz += br.z;
  return F;
}
PLANS.m7ox = (o, m, t, P, st) => {
  const ox = M8.ox, H = P.H || 2.1, k1 = d => min(1, t / d), DUR = ox.dur;
  const F = m7pose(o, st, P, F => {
    if (m === 'walk') ox.pose(F, 'walk', 0, t, t * 2.2);
    else if (m === 'run') { ox.pose(F, 'walk', 0, t, t * 4.2); F.body.rotation.x += 0.03; }
    else if (m === 'attack') ox.pose(F, 'trample', k1(DUR.trample), t, 0);
    else if (m === 'breath') ox.pose(F, 'breath', k1(DUR.breath), t, 0);
    else if (m === 'shake') ox.pose(F, 'shake', k1(DUR.shake), t, 0);
    else if (m === 'flinch') ox.pose(F, 'hurt', k1(0.7), t, 0);
    else if (m === 'calmed') { if (t < 1.1) ox.pose(F, 'shake', min(1, t / 1.1) * 0.8, t, 0); else ox.pose(F, 'ko', min(1, (t - 1.1) / 2.0), t, 0); }
    else if (m === 'thanks') { ox.pose(F, 'idle', 0, t, 0); const b = env(t, 0.3, 1.1, 2.0, 2.8); F.bones.head.rotation.x += 0.3 * b; F.bones.neck.rotation.x += 0.05 * b; F.body.rotation.x += 0.03 * b; F.body.position.y -= 0.02 * H * b; }
    else if (m === 'wild') { // it browses the frozen moss, its breath smoking, and now and then shakes the snow from its mantle
      const c = t % 9; if (c > 6.5) ox.pose(F, 'shake', (c - 6.5) / 2.2, t, 0); else { ox.pose(F, 'idle', 0, t, 0); const d = env(c, 0.4, 1.4, 5.0, 6.0); F.bones.head.rotation.x += 0.35 * d; F.bones.neck.rotation.x += 0.04 * d; F.bones.head.rotation.y += 0.08 * sin(c * 0.8) * d; F.body.position.y -= 0.01 * H * d; } }
    else ox.pose(F, 'idle', 0, t, 0);
  });
  void F;
};
PLANS.m7stoat = (o, m, t, P, st) => {
  const sto = M8.stoat, H = P.H || 0.61, k1 = d => min(1, t / d), DUR = sto.dur;
  m7pose(o, st, P, F => {
    if (m === 'walk') sto.pose(F, 'walk', 0, t, t * 5.5);
    else if (m === 'run') sto.pose(F, 'walk', 0, t, t * 10);
    else if (m === 'attack') sto.pose(F, 'pinch', k1(DUR.pinch), t, 0);
    else if (m === 'glint') sto.pose(F, 'glint', k1(DUR.glint), t, 0);
    else if (m === 'flinch') sto.pose(F, 'hurt', k1(0.7), t, 0);
    else if (m === 'calmed') { if (t < 0.9) sto.pose(F, 'hurt', min(1, t / 0.9), t, 0); else sto.pose(F, 'ko', min(1, (t - 0.9) / 2.2) * 0.7, t, 0); }
    else if (m === 'thanks') { // up on its hind legs, as in its Glint, but slow and soft: a look at the witches, a dip of the head
      sto.pose(F, 'glint', 0.5 * env(t, 0.2, 1.0, 2.0, 2.8), t, 0); const nod = env(t, 1.1, 1.3, 1.5, 1.8); F.bones.head.rotation.x += 0.3 * nod; }
    else if (m === 'wild') { const c = t % 7; if (c < 1.4) sto.pose(F, 'skitter', c / 1.4, t, 0); else { sto.pose(F, 'idle', 0, t, 0); const sn = env(c, 2, 2.4, 5.6, 6.2); F.bones.head.rotation.x += 0.35 * sn; F.bones.neck.rotation.x += 0.2 * sn; F.bones.head.rotation.y += 0.25 * sin(c * 2) * sn; } }
    else sto.pose(F, 'idle', 0, t, 0);
    void H;
  });
};
PLANS.m7spark = (o, m, t, P, st) => {
  const sp = M8.spark, k1 = d => min(1, t / d), DUR = sp.DUR;
  m7pose(o, st, P, F => {
    if (m === 'walk') sp.pose(F, 'walk', 0, t, t * 2);
    else if (m === 'run') { sp.pose(F, 'lure', (t % DUR.lure) / DUR.lure, t, 0); }
    else if (m === 'attack') sp.pose(F, 'dart', k1(DUR.dart), t, 0);
    else if (m === 'flare') sp.pose(F, 'flare', k1(DUR.flare), t, 0);
    else if (m === 'flinch') sp.pose(F, 'hurt', k1(0.7), t, 0);
    else if (m === 'calmed') { if (t < 1.2) sp.pose(F, 'flicker', min(1, t / 1.2), t, 0); else sp.pose(F, 'ko', min(1, (t - 1.2) / 2.2) * 0.45, t, 0); }
    else if (m === 'thanks') { sp.pose(F, 'idle', 0, t, 0); const b = env(t, 0.2, 0.8, 1.8, 2.6); F.bones.body.rotation.x += 0.45 * b; F.bones.top.rotation.x += 0.2 * b; F.bones.l_fist.position.y -= 0.05 * b; F.bones.r_fist.position.y -= 0.05 * b; }
    else if (m === 'wild') sp.pose(F, (t % 7) < 4.5 ? 'idle' : 'lure', (t % 7) < 4.5 ? 0 : ((t % 7) - 4.5) / 2.5, t, 0);
    else sp.pose(F, 'idle', 0, t, 0);
  });
};

export { PLANS };
