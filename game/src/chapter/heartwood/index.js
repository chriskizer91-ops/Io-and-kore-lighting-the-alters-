// Chapter IV, The Tolling: the Heartwood, played (docs/slips/chapter4.md; the lore: docs/lore/2-chapters.md IV,
// 3-places.md 4, 4-things-to-find.md, 5-encounters.md, 6-grey-hat.md). The game's own main.js runs it; this module
// hands main.js the place: its land (the regionkit's Heartwood, lakes at four levels, four ruin sites), its beasts and
// Gnaw (the creatures session's), the Knell in its fallen belfry inside the ring of the oldest trees, the great altar
// by the ruined chapel, the lesser altars, the Rite of the Rings (teaching Rootway), the things to find, the edge
// (the wall of ancient trunks, the wind, the far land) and the story's short lines.
//
// The chapter as it plays:
//   arrive with Noi by a green lake (or find him waiting there) · the title card, "Chapter IV / The Tolling"
//   far off, a bell rings by itself: every stroke sends a ring of corruption out through the trees, and every cursed
//   beast it passes turns (calm them between tolls) · deer, owls, badgers, boar, martens and Sapwights under the
//   trees; snarls in the chapel's handbells and candlesticks; Rotwardens walking the ruined town
//   the fallen belfry is closed in by the oldest trees, trunk to trunk: the way in is the high root arch, opened by
//   Vinecall (or Rootway, from the rite, comes up inside) · the Elder Hart in the belfry's clearing charges at every
//   toll (calm it; never hurt) · then the Knell wakes, and is cut loose in three parts (blades, spells, great rituals)
//   · the great altar by the ruined chapel lights, rests and saves; the sunstone takes a charge; Noi comes · the Rite of
//   the Rings at the cut trunk teaches Rootway: step into an old tree's roots, come up out of another.
import * as THREE from 'three';
import DATA from '../../regions/heartwood.js';
import PLACE from '../../regions/places/heartwood.js';
import { RegionWorld } from '../../regions/region.js';
import { HeartEdge } from './edge.js';
import { Beasts } from '../beasts.js';
import { Gnaw } from '../gnaw.js';
import { ChapterMap } from '../map.js';
import { runBenchAt } from '../bench.js';
import { titleCard, Lines, ChapterSave } from '../story.js';
import { openPanel, riteIsOpen } from '../rite.js';
import { Finds } from '../finds.js';
import { clearProps } from '../land.js';
import { findSites, RING_R } from './sites.js';
import { BEASTS, SMALL } from './kinds.js';
import { RootRing } from './ring.js';
import { Knell } from './knell.js';
import { Landmarks } from './landmarks.js';
import { RiteOfRings } from './rings.js';
import { Rootway, ROOTWAY } from './rootway.js';
import { CLOCK } from '../../creatures2/index.js';
import { PLACES } from '../../airship/places.js';
import { readTravel, writeTravel } from '../../airship/travel.js';
import { COL } from '../../magic.js';
import { loadProgress } from '../../rites.js';

const ID = 'heartwood', GREAT = 'great-heartwood';
const KEYS = ['deerhind', 'deerstag', 'owl', 'badger', 'oldbadger', 'boar', 'marten', 'sapwight', 'elderhart'];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const CHAPTER = {
  id: ID, n: 4, numeral: 'IV', title: 'The Tolling', name: 'The Heartwood',
  makeWorld: (scene, Q) => new RegionWorld(scene, Q, DATA, PLACE),
  start,
};

// the story's lines (short, the way the home valley tells it; Noi's are in airship/places.js)
const SAY = {
  open: 'The Heartwood. The trees grew enormous while its altar burned, and the towns did not. The forest closed over them.',
  open2: 'Far off under the trees, a bell is ringing by itself. With every stroke the corruption spreads a little further.',
  firstToll: 'The bell tolls. A ring of violet runs out through the trees, and every cursed beast it passes turns.',
  belfryNear: 'The fallen belfry is closed in by the oldest trees in the world, trunk to trunk. There is one way in: the high root arch.',
  archVine: 'A curtain of living vine hangs in the high root arch. The old oak\'s vines might answer a vine: cast Vinecall at its foot.',
  archNoVine: 'A curtain of living vine hangs in the high root arch, too thick to pass. Vinecall (the Alderroot Rite, in the home valley) would open it; or the Rite of the Rings, by the chapel, teaches a way under the trees.',
  archOpen: 'The old oak\'s vines answer the vine. The curtain in the high root arch draws back.',
  inside: 'Inside the ring of the oldest trees. The Elder Hart stands in the belfry\'s clearing, and the bell hangs behind it.',
  hartNear: 'The Elder Hart charges at every toll. It cannot be hurt: dodge it, hold it with Root, and calm it.',
  hartFree: 'The Elder Hart kneels to Io, the grove in its antlers full of birds again. When the time comes, Io will be able to call it.',
  knellCut: 'The Knell drops out of its timbers and rings once, warm. The violet goes out of the trees.',
  lit: 'By the ruined chapel, among the oldest oak\'s roots, the Heartwood\'s great altar burns again. The curse lets go of the forest.',
  rite: 'A great oak cut flat in the chapel yard. The years in it have slid out of order.',
  rootway: 'Rootway: the old trees\' roots are linked under the forest. Step into one\'s roots, come up out of another. The Rootway trees glow now.',
  noi: 'Noi waits by the green lake. When you are ready, talk to him.',
  replay: 'The straylight in the chapel remembers: the great bell poured in the yard, hooded figures hauling it up into the belfry, its first stroke.',
  warden: 'Armour from the town walls, with nobody in it. Spells only scratch a Rotwarden: cut the threads that walk it (C, or the Blade button).',
};

async function start(G) {
  const { scene, world: W, U, WL, parts, bolts, solids, prog, preset } = G;
  await prog('Finding the fallen belfry', 0.8);
  const S = findSites(W), save = new ChapterSave(ID), lines = new Lines(G.toast), wlAt = (x, z) => W.wlAt(x, z);
  // clear the trees and rocks from where the chapter's things stand (the ruins stay)
  const ringSpots = []; for (let a = 0; a < Math.PI * 2; a += 8 / RING_R) ringSpots.push({ x: S.ring.x + Math.cos(a) * RING_R, z: S.ring.z + Math.sin(a) * RING_R, r: 6 });
  clearProps(W, [{ ...S.landing, r: 22 }, { ...S.spawn, r: 9 }, { ...S.great, r: 9 }, { ...S.oak, r: 9 }, { ...S.rings, r: 4 }, { ...S.gate, r: 7 }, { ...S.hollow, r: 18 }, { ...S.arch.foot, r: 10 }, { ...S.knell, r: 8 }, { ...S.tower, r: 7 },
    ...ringSpots, ...S.trees.map(t => ({ ...t, r: t.r + 3 })), ...S.lesser.map(l => ({ ...l, r: 8 })), ...(S.bridge ? [{ ...S.bridge.a, r: 5 }, { ...S.bridge.b, r: 5 }] : [])]);
  // the edge: the wall of ancient trunks, the wind, the far land, the call
  const edges = new HeartEdge({ scene, world: W, U, quality: preset, place: PLACE, camera: G.camera });
  await edges.build(prog); W.stats.wall = edges.wallTris; W.stats.world += edges.tris;
  // the ring of the oldest trees round the belfry, and the places to find
  await prog('Growing the oldest trees', 0.84);
  const ring = new RootRing({ scene, world: W, at: S.ring, arch: S.arch, quality: preset });
  if (save.done('arch')) ring.open(true);
  edges.onView.push((cam, fr) => ring.updateView(cam, fr)); edges.occluder = ring;
  const marks = new Landmarks({ scene, solids, world: W, S });
  for (const m of marks.marks) if (save.found('place:' + m.name)) marks.found.add(m.name);
  marks.onFound = m => { save.find('place:' + m.name); if (m.name === 'The fallen belfry' && save.once('belfry')) lines.say(SAY.belfryNear, 4200); };
  marks.onReplay = () => lines.now(SAY.replay, 5600);
  const rite = new RiteOfRings({ scene, solids, world: W, at: S.rings, save });
  if (rite.solved || save.s.learned.includes('rootway')) marks.setRootGlow(1);
  W.stats.world += marks.tris + ring.tris + rite.tris;
  // the beasts
  await prog('Waking the creatures of the Heartwood', 0.86);
  const beasts = new Beasts({ scene, world: W, parts, WL, preset, wlAt, kinds: BEASTS, fence: (c, x, z) => ring.fence(c.x, c.z, x, z) });
  await beasts.load(KEYS);
  // on a phone fewer beasts are awake at once here than in the valley (the deer bodies are heavier than its creatures)
  if (preset === 'phone') { const up = beasts.update.bind(beasts); beasts.update = (dt, t, ctx) => up(dt, t, { ...ctx, maxCreatures: Math.min(ctx.maxCreatures, 10) }); }
  const freedAll = save.done('knell'), phone = preset === 'phone';
  const put = (sp, x, z, cursed, home) => beasts.spawn(sp, x, z, cursed && !freedAll, home);
  for (const h of S.herds) { put('deerstag', h.x, h.z, true); for (let k = 0; k < (phone ? 2 : 3); k++) { const a = k * 2.1 + h.x, r = 6 + k * 3; put('deerhind', h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, true, { x: h.x, z: h.z }); } }
  S.owls.slice(0, phone ? 6 : 8).forEach((p, i) => put('owl', p.x, p.z, i % 4 !== 3));
  S.badgers.slice(0, phone ? 4 : 6).forEach((p, i) => put('badger', p.x, p.z, i % 3 !== 2));
  for (const p of S.boars) for (let k = 0; k < (phone ? 1 : 2); k++) put('boar', p.x + k * 3, p.z - k * 2, true, { x: p.x, z: p.z });
  S.martens.slice(0, phone ? 4 : 6).forEach(p => put('marten', p.x, p.z, true));
  S.sapwights.slice(0, phone ? 3 : 4).forEach(p => put('sapwight', p.x, p.z, true));
  const oldBadger = put('oldbadger', S.oldBadger.x, S.oldBadger.z, true);
  S.calm.forEach((p, i) => beasts.spawn(['deerhind', 'badger', 'boar', 'deerhind'][i % 4], p.x, p.z, false));
  const hart = beasts.spawn('elderhart', S.hart.x, S.hart.z, !save.done('hart'));
  // the Gnaw: snarls in the chapel's things and the town street, Rotwardens in the town, the Knell in its belfry
  await prog('Something tolls under the trees', 0.88);
  const gnaw = new Gnaw({ scene, world: W, parts, bolts, WL, wlAt, kinds: SMALL, fence: (g, x, z) => ring.fence(g.pos.x, g.pos.z, x, z) });
  gnaw.onHint = (g, why) => { if (why === 'hide') lines.say('The Rotwarden hides behind its bark. Wait for it, then cut its threads.', 3000); else lines.say(SAY.warden, 3800); };
  const knell = new Knell({ scene, parts, bolts, world: W, camera: G.camera, at: S.knell, lines, wakeOk: () => !hart.cursed, hidden: (c, x, y, z, d) => ring.hides(c, x, y, z, d) });
  await knell.load(); gnaw.add(knell);
  if (freedAll) { knell.state = 'gone'; knell.model.setLook(false); }
  else { S.snarls.slice(0, phone ? 5 : 8).forEach(p => gnaw.spawn('snarls_heart', p.x, p.z)); S.wardens.slice(0, phone ? 3 : 4).forEach(p => gnaw.spawn('rotwarden', p.x, p.z)); }
  // the curse lies on the ground round the belfry while the bell rings; each stroke it flares
  const curseAt = U.uSpire.value;
  // (slot 0: the curse lying round the belfry; slot 1: each stroke, the moss round it flashes violet and fades)
  let flare = 0;
  const setCurse = (w, f) => { curseAt[0].set(S.knell.x, S.knell.z, 0, w * 0.6); curseAt[1].set(S.knell.x, S.knell.z, 0, f); };
  setCurse(freedAll ? 0 : 1, 0);
  // every stroke: a ring of corruption out through the trees. The cursed beasts it passes turn (their curse comes back
  // a little, and those near a witch go for her); the Elder Hart charges at every toll.
  const passing = [];
  knell.onToll = (R, fight) => {
    flare = 1; passing.push({ R, prev: R.r, hit: new Set() });
    if (save.once('toll')) lines.say(SAY.firstToll, 4000);
    if (hart.cursed) { const t = nearestWitch(hart, 90); if (t) { hart.tgt = t; hart.state = 'windup'; hart.t = hart.S.windup; hart.lastSeen = { x: t.pos.x, z: t.pos.z }; } }
  };
  const nearestWitch = (c, r) => { let best = null, bd = r; for (const w of G.witches()) { if (!w || w.faint > 0) continue; const d = Math.hypot(w.pos.x - c.x, w.pos.z - c.z); if (d < bd) { bd = d; best = w.target; } } return best; };
  const turnBeasts = () => {
    for (const P of passing) { const r0 = P.prev, r1 = P.R.r; P.prev = r1;
      for (const c of beasts.list) { if (!c.cursed || c.great || P.hit.has(c)) continue; const d = Math.hypot(c.x - S.knell.x, c.z - S.knell.z); if (d < r0 - 1 || d > r1 + 1) continue;
        P.hit.add(c); c.curse = Math.min(c.S.curse, c.curse + c.S.curse * 0.35); c.barT = 2;
        if (c.active) { const t = nearestWitch(c, 80); if (t) { c.state = 'alert'; c.t = 0.3; c.tgt = t; } parts.burst(V3(c.x, c.y + c.S.top + 0.3, c.z), COL.curseB, 14, 2.5, 0.35, 0.6); } } }
    for (let i = passing.length - 1; i >= 0; i--) if (passing[i].R.done || passing[i].R.r >= passing[i].R.max) passing.splice(i, 1);
  };
  // the things to find
  const house = (p) => S.houses.reduce((a, h) => (!a || Math.hypot(h.x - p.x, h.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? h : a), null) || p;
  const townHouse = house(S.town), ch0 = S.chapelHouse || S.chapel;
  const shore = (() => { let b = null, bd = 1e9; for (let z = S.lakeside.z - 90; z < S.lakeside.z + 90; z += 3) for (let x = S.lakeside.x - 90; x < S.lakeside.x + 90; x += 3) { const s = W.shoreAt(x, z); if (s < 2 || s > 5) continue; const d = Math.hypot(x - S.lakeside.x, z - S.lakeside.z); if (d < bd) { bd = d; b = { x, z }; } } return b || { x: S.lakeside.x + 20, z: S.lakeside.z }; })();
  const bridgeAt = marks.bridgeMid || V3(S.oak.x + 6, W.h(S.oak.x + 6, S.oak.z) + 0.5, S.oak.z);
  const finds = new Finds({ scene, parts, world: W, WL, wlAt, save, R: G.R, rules: G.rules, lines, deed: n => G.deed(n), list: [
    { id: 'acornknife', kind: 'gear', gear: 'acornKnife', name: 'Acorn Knife', x: S.hollow.x, z: S.hollow.z, y: marks.hollowTop, say: 'High inside the hollow giant, wedged in the old wood: the Acorn Knife. A blade for Io.', text: 'A short knife with an acorn on its pommel and oak grain in its blade. It teaches Rootsnare and Oakheart while Io carries it.', note: 'High up inside the hollow giant. The wind goes up it like a chimney.' },
    { id: 'chapelhood', kind: 'gear', gear: 'chapelHood', name: 'Chapel Hood', x: ch0.x, z: ch0.z, say: 'Folded on the chapel\'s broken altar step: a hood of old chapel cloth. Kore\'s.', text: 'A deep hood of dark chapel cloth, worn over Kore\'s veil. It teaches Bellringer.', note: 'Somewhere in the ruined chapel.' },
    { id: 'oakleaf', kind: 'gear', gear: 'oakleafRobe', name: 'Oakleaf Robe', x: shore.x, z: shore.z, say: 'Hung on a root over the green water: a robe the colour of oak leaves in summer.', text: 'A robe dyed the green of oak leaves. It teaches Shepherd.', note: 'By the green lakes, near the lakeside houses.' },
    { id: 'rootbangle', kind: 'gear', gear: 'rootBangle', name: 'Root Bangle', x: bridgeAt.x, z: bridgeAt.z, y: bridgeAt.y + 0.8, say: 'Grown round a knot in the root bridge: a bangle of living root.', text: 'A bangle of root that still grows a little. It teaches Bramblewhip.', note: 'On the root bridge.' },
    { id: 'clapper', kind: 'gear', gear: 'belfryClapper', name: 'Belfry Clapper', x: S.knell.x + 2, z: S.knell.z + 2, when: () => save.done('knell'), say: 'In the timbers where the Knell fell: a little clapper, no bigger than a thumb, still warm. A charm.', text: 'A tiny bronze clapper from inside the great bell. It teaches Hush.', note: 'Where the Knell is cut loose.' },
    { id: 'leaf-bell', kind: 'leaf', name: 'Coven leaf: "When the bell rings by itself, leave"', x: S.gate.x - S.gate.out.x * 2, z: S.gate.z - S.gate.out.z * 2, say: 'A Coven leaf, pinned under a stone in the town gate: "When the bell rings by itself, leave."', text: '"When the bell rings by itself, leave." A loose page in the First Coven\'s hand, found in the town gate.' },
    { id: 'leaf-hymn', kind: 'leaf', name: 'A chapel hymn with no words', x: S.rings.x + 2.2, z: S.rings.z - 1.4, say: 'Tucked under the cut trunk\'s bark: a hymn from the chapel, all notes and no words.', text: 'A page of the chapel\'s hymns: the notes are all there, and where the words should be, nothing. The singers knew them.' },
    { id: 'book-chronicle', kind: 'book', name: 'The Heartwood Chronicle', x: townHouse.x, z: townHouse.z, say: 'The Heartwood Chronicle, dry in a stone chest: the towns, the Long Quiet, the Dimming.', text: 'The towns\' own record: the richest years, the trees growing taller every spring, the altar under the chapel tended every night. Then the Long Quiet, when people forgot why. Then the Dimming, and the bell.' },
    { id: 'crystal-bell', kind: 'crystal', name: 'Memory crystal: the great bell cast and hung', x: ch0.x + 1.2, z: ch0.z - 1.2, when: () => save.done('knell'), say: 'A memory crystal: the great bell cast in the chapel yard, and hung in its belfry to the sound of the whole town.', text: 'Caught in amber: the bell poured glowing into its mould in the chapel yard; ropes, many hands, hoods and backs; the bell rising into the belfry; the first stroke, and every window lit.' },
  ] });
  // the altars: lesser ones round the Heartwood, the great one by the chapel
  const sites = [...S.lesser, { id: GREAT, kind: 'great', x: S.great.x, z: S.great.z, rot: S.great.rot }];
  // Rootway
  const rootway = new Rootway({ trees: S.trees, world: W, parts, witches: () => G.witches(), player: () => G.player(), lines });
  let G2 = null, lastVine = null;
  const knowsVine = () => { try { return (loadProgress().learned || []).includes('vinecall'); } catch (_) { return false; } };
  const inRing = p => Math.hypot(p.x - S.ring.x, p.z - S.ring.z) < RING_R;
  const ch = {
    id: ID, name: 'The Heartwood', S, beasts, gnaw, edges, marks, rite, ring, knell, finds, lines, store: save, hart, rootway, oldBadger,
    spires: { list: [], update() { }, cleansedCount: 0, hit() { return false; } },
    star: { phase: 2, update() { }, hit() { return null; }, open() { }, grp: new THREE.Group(), big: true },
    altars: { list: [rite.site], tris: 0, kindle() { return false; }, update() { } },
    sites, spawn: S.spawn, landing: { x: S.landing.x, z: S.landing.z, yaw: S.landing.yaw }, showFreed: true,
    noGreatLine: 'Great rituals answer only the Gnaw: snarls, a Rotwarden, the Knell.',
    placeName: id => (PLACES.find(p => p.id === id) || { name: 'another place' }).name,
    // the still water's level here: each of the four green lakes stands at its own height
    wlAt,
    siteGround: (x, z) => W.h(x, z),
    ground: (x, z) => W.h(x, z),
    siteProblem(x, z) {
      if (Math.hypot(x - S.rings.x, z - S.rings.z) < 10) return 'That is too close to the cut trunk.';
      if (Math.hypot(x - S.oak.x, z - S.oak.z) < 14) return 'That is among the oldest oak\'s roots. Try a little further off.';
      if (Math.abs(Math.hypot(x - S.ring.x, z - S.ring.z) - RING_R) < 10) return 'That is in the ring of the oldest trees.';
      if (Math.hypot(x - S.landing.x, z - S.landing.z) < 14) return 'That is where Noi lands. Try a little further off.';
      return null;
    },
    inFight: () => gnaw.inFight(),
    riteOpen: () => riteIsOpen(),
    // rites: the valley's six, and Rootway once the cut trunk is answered
    learned: () => save.s.learned,
    spell: sp => (sp === 'rootway' ? ROOTWAY : null),
    riteReady: () => rootway.ready(),
    castRite(sp, w) { return rootway.cast(w); },
    nearRite(p) { return !rite.solved && Math.hypot(p.x - S.rings.x, p.z - S.rings.z) < 6 ? rite.site : null; },
    openRite(site, cb) {
      if (save.once('ringsSeen')) lines.say(SAY.rite, 3200);
      return openPanel({ title: 'The Rite of the Rings', intro: 'The years in the cut trunk have slid out of order. Turn them back so they run from the heart out.', spellName: 'Rootway' },
        (P, done) => rite.puzzle(P, done), {
          onSolve: () => { if (!save.s.learned.includes('rootway')) save.s.learned.push('rootway'); save.save(); cb.onSolve('rootway'); marks.setRootGlow(1); lines.say(SAY.rootway, 5200); },
          onLeave: cb.onLeave,
        });
    },
    swimFloor: (w, def) => def,
    camFloor: def => def,
    diving: () => false,
    greatBeastFreed(c) { if (c === hart) { save.done('hart', true); lines.say(SAY.hartFree, 4800); G.deed('calmBeast', 9); } },
    altarLit(o) {
      if (o.id !== GREAT) return;
      lines.say(SAY.lit, 4800); marks.oakLit = true;
      // the curse over the Heartwood lets go: the beasts come back to themselves, the small Gnaw fall apart
      let k = 0; for (const c of beasts.list) if (c.cursed && !c.great) { const cc = c; setTimeout(() => { if (cc.cursed) { beasts.setFree(cc, !cc.model); beasts.freedCount++; } }, 800 + (k++) * 120); }
      for (const g of gnaw.list) if (g.small && g.alive()) { g.state = 'cut'; g.t = 0; if (g.model) g.model.play('cutloose'); }
      const air = G.airship(); if (air) setTimeout(() => { if (air.state === 'away') air.arrive({ far: 380, time: 14 }); lines.say(SAY.noi, 4200); }, 9000);
    },
    airshipReady(air) {
      G2 = air;
      // opened straight (no airship ride in): Noi is already waiting at the landing, so the witches can always leave
      const arriving = new URLSearchParams(location.search).get('arrive') === ID;
      if (!arriving) {
        const tv = readTravel(); tv.at = ID; tv.reached = [...new Set(['home', ...(tv.reached || []), ID])]; tv.metNoi = true; writeTravel(tv); air.travel = tv;
        air.arrive({ far: 10, time: 0.01, say: false });
      }
    },
    objective(player) {
      const p = player.pos;
      if (hart.cursed) {
        if (!inRing(p)) {
          if (ring.isOpen) return { text: 'Through the high root arch', x: S.arch.foot.x, z: S.arch.foot.z };
          if (save.s.learned.includes('rootway')) return { text: 'Into the ring: Rootway, or Vinecall', x: S.trees[0].x, z: S.trees[0].z };
          if (knowsVine()) return { text: 'Vinecall at the high root arch', x: S.arch.foot.x, z: S.arch.foot.z };
          return { text: 'Into the ring of the oldest trees', x: S.arch.foot.x, z: S.arch.foot.z };
        }
        return { text: 'Calm the Elder Hart', x: hart.x, z: hart.z };
      }
      if (knell.state !== 'gone' && knell.state !== 'cut') return { text: knell.state === 'fight' ? 'Cut the Knell loose' : 'Silence the Knell', x: S.knell.x, z: S.knell.z };
      if (!rite.solved) return { text: 'The Rite of the Rings, by the oldest oak', x: S.rings.x, z: S.rings.z };
      return { text: 'The Heartwood is free · Noi waits by the green lake', x: S.landing.x, z: S.landing.z };
    },
    grimoire(GRIMOIRE, found) {
      ch.found = found;
      for (const f of save.s.found) found.add(f);
      if (rite.solved) found.add('rite:rootway');
      const beastsPage = KEYS.map(k => { const s = BEASTS[k]; return { name: s.great ? s.name[0].toUpperCase() + s.name.slice(1) : s.name[0].toUpperCase() + s.name.slice(1), key: k, text: BEAST_TEXT[k], note: 'Not yet freed. Calm one to mark it here.' }; });
      GRIMOIRE.push({ id: ID, title: 'The Heartwood', entries: [
        { name: 'The Heartwood', text: 'The mixed old forest in the middle of the west, with its green lakes and the ruins of its towns. It was the richest land on Aethermoor while its altar burned: the trees grew enormous. When it guttered, the trees kept growing and the towns did not. The forest closed over them; the roads are roots now.' },
        { name: 'Rootway', key: 'rite:rootway', seal: 'learned', text: ROOTWAY.text + ' Cast it with T, or the rite button, at the foot of a Rootway tree.', note: 'Taught by the Rite of the Rings, at the cut trunk in the chapel yard.' },
        ...beastsPage, ...finds.grimoire(),
      ] });
    },
    map(get) {
      return new ChapterMap(W, get, () => {
        const R = G.rests(), out = [];
        if (R) for (const o of R.list) out.push({ x: o.x, z: o.z, kind: o.kind === 'great' ? 'great' : 'altar', lit: o.kind === 'great' ? R.isLit(o) : R.isRaised(o) });
        out.push({ x: S.rings.x, z: S.rings.z, kind: 'rite', lit: rite.solved, name: 'The cut trunk' });
        out.push({ x: S.landing.x, z: S.landing.z, kind: 'landing' });
        for (const m of marks.marks) out.push({ x: m.x, z: m.z, kind: 'place', lit: marks.found.has(m.name), name: m.name.replace(/^The /, '') });
        if (save.s.learned.includes('rootway')) for (const t of S.trees) out.push({ x: t.x, z: t.z, kind: 'place', lit: true, name: 'Rootway' });
        return out;
      });
    },
    // the benchmark's stops: the regionkit's seven, and the chapter's own busy places
    stops() {
      const st = W.benchStops(), herd = S.herds[0], A = S.arch;
      st.splice(1, 0, { name: 'The landing by the green lake', x: S.spawn.x, z: S.spawn.z, look: [S.lake.x, S.lake.z], pitch: 0.2 });
      { const k = (RING_R - 16) / RING_R; st.push({ name: "The belfry's clearing: the Knell and the Hart", x: S.ring.x + (A.x - S.ring.x) * k, z: S.ring.z + (A.z - S.ring.z) * k, look: [S.knell.x, S.knell.z], pitch: 0.18 }); }
      st.push({ name: 'The high root arch, outside', x: A.foot.x + Math.cos(A.a) * 14, z: A.foot.z + Math.sin(A.a) * 14, look: [A.x, A.z], pitch: 0.05 });
      st.push({ name: 'The chapel and the great altar', x: S.great.x + (S.great.x - S.oak.x) * 0.9, z: S.great.z + (S.great.z - S.oak.z) * 0.9, look: [S.oak.x, S.oak.z], pitch: 0.2 });
      st.push({ name: 'The walled town', x: S.gate.x + S.gate.out.x * 14, z: S.gate.z + S.gate.out.z * 14, look: [S.town.x, S.town.z], pitch: 0.18 });
      if (herd) st.push({ name: 'A herd by the lake', x: herd.x + 16, z: herd.z + 16, look: [herd.x, herd.z], pitch: 0.2 });
      return st;
    },
    bench(B) { runBenchAt(B, ch.stops(), 'The Heartwood'); },
    save() { save.save(); },
    begin({ arriving }) {
      ch.arriving = arriving; ch.opened = false;
      if (!arriving) openChapter();
    },
    update(dt, t, ctx) {
      CLOCK.value += dt;
      lines.update(dt);
      const p = G.player(), air = G2;
      if (ch.arriving && !ch.opened && air && !air.busy && air.state === 'landed') openChapter();
      // the ring of the oldest trees holds each witch on her side unless she goes through the open arch
      for (const w of G.witches()) if (w && w.faint <= 0 && !(air && air.busy)) ring.hold(w);
      ring.update(dt);
      // Vinecall at the arch's foot: the old oak's vines answer it, and the curtain draws back
      const f = G.field && G.field();
      if (f && f.vine && f.vine !== lastVine) { lastVine = f.vine;
        if (!ring.isOpen && Math.hypot(f.vine.x - S.arch.foot.x, f.vine.z - S.arch.foot.z) < 13 && !inRing(f.vine)) { ring.open(false); save.done('arch', true); lines.now(SAY.archOpen, 4200); G.deed('findPlace'); } }
      if (!ring.isOpen && Math.hypot(p.pos.x - S.arch.foot.x, p.pos.z - S.arch.foot.z) < 16 && save.once('archSeen')) lines.say(knowsVine() ? SAY.archVine : SAY.archNoVine, 5200);
      if (inRing(p.pos) && save.once('inside')) { lines.say(SAY.inside, 4200); if (hart.cursed) lines.say(SAY.hartNear, 4200); }
      // the bell's strokes, and the curse they carry
      turnBeasts();
      flare = Math.max(0, flare - dt * 0.7);
      const on = knell.state === 'gone' || knell.state === 'cut' ? Math.max(0, curseAt[0].w - dt * 0.4) : 1; setCurse(on, flare * on);
      rite.update(dt);
      rootway.update(dt, p.pos);
      finds.update(dt, t, p, false);
      // story beats
      if (knell.state === 'cut' && !save.done('knell')) {
        save.done('knell', true); lines.now(SAY.knellCut, 4400); G.deed('cutEntity', 4);
        setTimeout(() => G.lightGreat(GREAT), 4200);
      }
      if (marks.oakLit && Math.random() < dt * 20) { const a = Math.random() * 6.28, r = 2 + Math.random() * 8; parts.emit(S.great.x + Math.cos(a) * r, W.h(S.great.x, S.great.z) + 0.3 + Math.random() * 2, S.great.z + Math.sin(a) * r, 0, 0.6, 0, COL.free, 0.3, 1.6, 0.6); }
    },
  };
  function openChapter() { ch.opened = true; titleCard('IV', 'The Tolling', { delay: 600, hold: 4400 }); setTimeout(() => { lines.say(SAY.open, 4800); lines.say(SAY.open2, 4600); }, 5600); }
  return ch;
}

const BEAST_TEXT = {
  deerhind: 'Red deer hinds graze the open ground by the green lakes. Every toll of the Knell turns the herd: calm them between tolls. A hind rears and strikes with her forefeet.',
  deerstag: 'The red deer stag charges antlers down. Dodge, then calm him; the snarl comes out of his dark mane.',
  owl: 'Tawny owls in the old trees. Cursed, one swoops talons first: dodge the swoop, calm it as it turns.',
  badger: 'Badgers dig under the roots and the ruins. It takes a few spells: it rears and swipes, then rolls on its back and the snarl is pulled from its chest.',
  oldbadger: 'The old grey badger, as big as a cart, digs under the walled town. Old and slow, but it hits hard: dodge its swipes and calm it with steady spells.',
  boar: 'Wild boar root in the leaf litter. One charges with its head low: sidestep, then spells.',
  marten: 'Pine martens run the fallen trunks. Quick and hard to hit: slow one, then calm it.',
  sapwight: 'Sapwights drink sap from the oldest trunks. One reaches and grips with its long arms: stay out of reach and calm it with steady spells.',
  elderhart: 'The oldest stag in the world, three times the size of a red deer, its antlers carrying a whole grove. Cursed, it stands in the fallen belfry\'s clearing and charges at every toll. Freed, it is a spirit Io can call: it tramples in a line, and roots grow up behind it.',
};
