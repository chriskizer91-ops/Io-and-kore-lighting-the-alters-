// Moves for the creatures of the Heartisle (slip heartisle, November 30, 2026). Adds a body plan to common/anim.js's
// PLANS without changing that file (it is imported once, by catalog.js's heartisle block):
//   swan - the swans and the Hearth Swan: they live on the water (the move "walk" is swimming), fly with the neck
//          stretched out and slow deep wingbeats, and threaten as swans do: the wings raised and arched over the back,
//          the neck drawn back, then a lunge and a hiss. Bones: root hips chest neck neck2 neck3 head jaw tail |
//          l_leg l_foot | l_wing0 l_wing1 l_wing2 (and r_). The wings are modelled open, as the perching-bird kit's
//          are, and folded the same way (P.fold, P.foldP, P.foldS: common/plans5.js, PLANS.perch).
//          The Hearth Swan's own: 'carry' (Io's spirit: low and broad over the ground, both witches on its back, the
//          embers bright), and 'flare' (the cursed swan beats its wings and throws its embers).
// Same move names as every other creature: idle, walk, run, attack, flinch, calmed, thanks, wild.
import { PLANS, env, ONE_SHOT, AFTER } from '../common/anim.js';
const { sin, cos, abs, max, min, PI } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
if (!('flare' in ONE_SHOT)) { ONE_SHOT.flare = 2.4; AFTER.flare = 'idle'; }

PLANS.swan = (o, m, t, P, st) => {
  const F = P.fold || [-1.7, 0.85, 1.5708, 0, 0, 0], FP = P.foldP || [0.03, 0, 0], FS = P.foldS || [0.78, 0.5], S = P.size || 1.4;
  const fold = (k, flap = 0, f2 = 0, arch = 0) => {
    for (const [s, q] of [['l_', 1], ['r_', -1]]) {
      o.p(s + 'wing0', q * FP[0] * k, FP[1] * k + arch * 0.08 * S * 0.1, FP[2] * k); o.s(s + 'wing0', 1 + (FS[0] - 1) * k); o.s(s + 'wing1', 1 + (FS[1] - 1) * k);
      // arch: the threat display, the folded wings lifted and opened a little over the back like sails
      o.r(s + 'wing0', F[0] * k + 0.55 * arch, q * (F[1] * k - 0.35 * arch), q * (F[2] * k + flap - 0.45 * arch));
      o.r(s + 'wing1', 0, q * (F[3] * k + 0.5 * arch), q * (f2 * 0.4 + F[5] * k));
      o.r(s + 'wing2', 0, q * F[4] * k, q * (f2 * 0.6 - 0.25 * arch));
    }
  };
  // the neck's S: n0 bends the base, n1 the middle, n2 the top (+ forward and down); straight: the flight's line
  const neck = (n0, n1, n2, head = 0, yaw = 0) => { o.r('neck', n0, yaw * 0.3, 0); o.r('neck2', n1, yaw * 0.3, 0); o.r('neck3', n2, yaw * 0.4, 0); o.r('head', head, yaw * 0.3, 0); };
  const look = (k = 1) => sin(t * 0.5 + st.seed) * 0.6 * k + sin(t * 1.3 + st.seed * 2) * 0.2 * k;
  const paddle = (f, amp = 0.5) => { const s1 = sin(t * f); o.r('l_leg', 0.9 + amp * s1, 0, 0); o.r('r_leg', 0.9 - amp * s1, 0, 0); o.r('l_foot', -0.8 - amp * s1, 0, 0); o.r('r_foot', -0.8 + amp * s1, 0, 0); };
  // on the water the body sits low in it (P.sink metres down), its legs out of sight below
  const float = (k = 1) => { o.root.y = -(P.sink ?? 0.2) + sin(t * 1.2 + st.seed) * 0.008 * S * k; o.r('hips', sin(t * 0.9 + st.seed) * 0.02 * k, 0, sin(t * 0.7) * 0.015 * k); };
  const beat = P.beat || 1.8;
  if (m === 'idle') { fold(1); float(); paddle(1.2, 0.15); neck(0, 0, 0, 0.05 * sin(t * 0.8 + st.seed), look()); o.r('tail', sin(t * 1.1 + st.seed) * 0.05, 0, 0); }
  else if (m === 'walk') { // swimming: the body glides, the feet paddle under it, the neck sways a little
    fold(1); float(0.6); paddle(4.2, 0.6); neck(0.05, -0.05, 0.03, 0.06 + 0.04 * sin(t * 2.1), look(0.4)); o.r('tail', sin(t * 4.2) * 0.04, 0, 0);
  } else if (m === 'run') { // flight: the neck stretched straight out ahead, slow deep beats, the feet trailing
    const ph = t * beat * PI * 2, f = sin(ph); fold(0, f * 0.85, sin(ph - 0.9)); o.root.y = (P.flyH ?? 0.9) * S + sin(ph + 1.2) * 0.03 * S;
    o.r('hips', -0.08, 0, 0); neck(1.25, 0.15, 0.05, -1.3); o.r('l_leg', 1.4, 0, 0); o.r('r_leg', 1.4, 0, 0); o.r('l_foot', 0.6, 0, 0); o.r('r_foot', 0.6, 0, 0); o.r('tail', -0.1, 0, 0);
  } else if (m === 'attack') { // the threat: wings arched up, neck drawn back into the shoulders, then the lunge and the hiss
    const up = env(t, 0, 0.3, 0.75, 1.05), back = env(t, 0.05, 0.3, 0.45, 0.55), lunge = env(t, 0.45, 0.6, 0.75, 1.05), hiss = env(t, 0.5, 0.58, 0.7, 0.85);
    fold(1 - 0.15 * up, 0, 0, up); float(0.3); paddle(6, 0.7 * lunge);
    neck(-0.5 * back + 0.75 * lunge, 0.55 * back - 0.55 * lunge, 0.15 * back - 0.25 * lunge, 0.25 * back + 0.15 * lunge); o.r('jaw', 0.5 * hiss, 0, 0);
    o.root.z = 0.35 * S * lunge; o.r('hips', -0.1 * back + 0.08 * lunge, 0, 0);
  } else if (m === 'flinch') {
    const k = env(t, 0, 0.06, 0.2, 0.6); fold(1 - 0.4 * k, 0.4 * k); neck(-0.3 * k, 0.3 * k, 0, -0.25 * k); o.root.z = -0.08 * S * k; o.s('chest', 1 + 0.06 * k);
  } else if (m === 'calmed') { // ruffles and shakes the water off, the wings settle, the neck curves down and the head bows
    const shake = env(t, 0, 0.1, 0.9, 1.2) * sin(t * 30), down = env(t, 0.8, 1.5, 2.5, 3.3);
    fold(1 - 0.35 * env(t, 0, 0.1, 0.9, 1.2), shake * 0.25); float(0.3); neck(0.35 * down, 0.2 * down + shake * 0.08, 0.35 * down, 0.45 * down); o.s('chest', 1 + 0.05 * down + 0.03 * abs(shake)); o.root.y = -0.02 * S * down;
  } else if (m === 'thanks') { // a slow bow, the neck bending low over the water, the wings lifted a little, then folded
    const bow = env(t, 0.2, 0.9, 1.9, 2.7), lift = env(t, 0.1, 0.6, 1.6, 2.4);
    fold(1, 0, 0, 0.45 * lift); float(0.4); neck(0.5 * bow, 0.35 * bow, 0.3 * bow, 0.35 * bow);
  } else if (m === 'wild') { // dabbling: the head and neck down under the water, the tail tipped up; then a preen
    const T = 9, c = t % T, dip = env(c, 1.0, 1.6, 3.6, 4.2), preen = env(c, 5.2, 5.7, 7.6, 8.1);
    fold(1 - 0.1 * preen); float(0.8); paddle(2.4, 0.35 + 0.3 * dip);
    o.r('hips', 0.55 * dip, 0, 0); o.r('tail', -0.4 * dip, 0, 0); neck(0.9 * dip, 0.2 * dip, 0.25 * dip, 0.3 * dip);
    if (preen > 0.01) { neck(0.3 * preen, 0.5 * preen, 0.2 * preen, 0.4 * preen + 0.1 * sin(c * 12) * preen, 1.6 * preen); o.r('l_wing0', 0, -0.2 * preen, 0.3 * preen); }
    if (dip < 0.05 && preen < 0.05) neck(0, 0, 0, 0, look());
  } else if (m === 'flare') { // the cursed Hearth Swan: rises on the water, beats its great wings, throws its embers
    const rise = env(t, 0, 0.35, 1.9, 2.4), beats = rise * sin(t * 9);
    fold(1 - rise, beats * 0.7, beats * 0.4); neck(-0.35 * rise, 0.45 * rise, 0.1 * rise, -0.2 * rise); o.r('hips', -0.35 * rise, 0, 0); o.root.y = -(P.sink ?? 0.2) * (1 - rise) + 0.12 * S * rise; paddle(9, 0.8 * rise); o.r('jaw', 0.4 * env(t, 0.6, 0.8, 1.6, 1.9), 0, 0);
  } else if (m === 'spirit' || m === 'carry') { // Io's spirit: low and broad over the ground, gliding with slow beats
    const ph = t * 1.1 * PI * 2, f = sin(ph) * 0.35; fold(0, f, sin(ph - 0.9) * 0.4); o.root.y = (P.carryH ?? 0.3) * S + sin(ph + 1) * 0.02 * S; neck(1.2, 0.15, 0.05, -1.25); o.r('l_leg', 1.4, 0, 0); o.r('r_leg', 1.4, 0, 0);
  }
};
