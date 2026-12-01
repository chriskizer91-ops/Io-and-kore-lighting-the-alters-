// Chapter III, Lamps of the Black Fen: Bogmire Fen, played (docs/slips/chapter3.md; the lore: docs/lore/2-chapters.md
// III, 3-places.md 3, 4-things-to-find.md, 5-encounters.md, 6-grey-hat.md). The game's own main.js runs it, the way it
// runs Mirrormere (game/src/chapter/README.md): this module hands main.js the place: its land (the lands session's cut,
// with its wall of drowned thickets and black water), its beasts and Gnaw (the creatures session's), the dark heart
// with the great altar, the lesser altars, the Rite of the Rush-Lights (teaching Featherfoot), the things to find, the
// edge and the story's short lines.
//
// The chapter as it plays:
//   arrive with Noi on a peat island near the start (or find him waiting there) · the title card, "Chapter III / Lamps
//   of the Black Fen" · every dead lamp on every rotten pole leans its cold flame toward the dark heart: follow them ·
//   the fen's beasts are cursed (bitterns, fen toads, eels, marsh lanterns, water voles, bogcaps); snarls wait in the
//   dead lamps by the poles; pole-walkers stilt across the black water · the dark heart is ringed by drowned thickets,
//   too thick at the surface, with the Choir's web strung over them: the way in is under them, with Reedbreath (taught
//   at Mirrormere's standing stones, now a travelling rite) · Old Gulp, the fen toad, sits on the peat island: calm him
//   (never hurt) · his lure glows gold and the Lantern Choir wakes over the black water: cut it loose in three parts
//   (blades, spells, great rituals), freeing its lamps · the great altar lights, rests and saves; the web falls; the
//   lamps stand straight; Noi comes · the Rite of the Rush-Lights teaches Featherfoot: the black mire bears you, and
//   across it the peat cutters' huts.
import * as THREE from 'three';
import DATA from '../../regions/bogmire.js';
import PLACE from '../../regions/places/bogmire.js';
import { RegionWorld } from '../../regions/region.js';
import { PlaceEdges } from '../placeedge.js';
import { Beasts } from '../beasts.js';
import { Gnaw } from '../gnaw.js';
import { ChapterMap } from '../map.js';
import { runBenchAt } from '../bench.js';
import { titleCard, Lines, ChapterSave } from '../story.js';
import { openPanel, riteIsOpen } from '../rite.js';
import { Finds } from '../finds.js';
import { clearProps } from '../land.js';
import { findSites, HEART } from './sites.js';
import { KINDS, SMALL, BEAST_TEXT } from './kinds.js';
import { carveMoat, moatSpots, bare, Heart, MOAT_DEPTH } from './heart.js';
import { LanternChoir } from './choir.js';
import { RushLights } from './rushlights.js';
import { Landmarks } from './landmarks.js';
import { CLOCK } from '../../creatures2/index.js';
import { PLACES } from '../../airship/places.js';
import { readTravel, writeTravel } from '../../airship/travel.js';
import { SPELLS, travellingLearned } from '../../rites.js';
import { TRAVEL } from '../../fieldspells.js';

const ID = 'bogmire', GREAT = 'great-bogmire';
const KEYS = ['bittern', 'toad', 'eel', 'marshlantern', 'vole', 'bogcap', 'oldgulp'];
const FEN_KINDS = ['oak', 'birch', 'willow', 'pine', 'cap', 'rock', 'bush', 'crystal', 'fern', 'shroom', 'reed', 'reedbed', 'bulrush', 'peatbank', 'lilypads'];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PEAT = 'radial-gradient(120% 90% at 50% 10%,rgba(90,70,40,.30),rgba(16,10,4,.74))';   // under the black water

export const CHAPTER = {
  id: ID, n: 3, numeral: 'III', title: 'Lamps of the Black Fen', name: 'Bogmire Fen',
  makeWorld: (scene, Q) => new RegionWorld(scene, Q, DATA, PLACE),
  start,
};

// the story's lines (short, the way the home valley tells it; Noi's are in airship/places.js)
const SAY = {
  open: 'Bogmire Fen. Every dead lamp on every rotten pole leans its cold flame the same way: toward the dark heart.',
  open2: 'The fen has been dark a hundred years. Follow the lamps.',
  pole: 'A dead lamp on a rotten pole. Its flame is cold, and it leans away from you, toward the middle of the fen.',
  walker: 'A whole lamp-pole is stilting across the water on legs of thread. A pole-walker.',
  bandNo: 'The drowned thickets stand shoulder to shoulder in the black water. Under them the water runs deep: with Mirrormere\'s Reedbreath you could go under. Noi can take you there.',
  bandYes: 'The drowned thickets: too thick to pass at the surface, but their tangles hang only a little way down. Cast Reedbreath (T) and go under.',
  web: 'Threads are strung over the dark heart from thicket to thicket. The air will not let you in.',
  dive: 'Under the black water. The thickets\' tangles hang overhead like roots; beneath them the old trunks have rotted away.',
  heart: 'The dark heart. A low island of black peat, and on it the great altar, dark. Something as big as a cottage sits beside it.',
  gulpNear: 'Old Gulp, the fen toad, his lure lit over his brow. He cannot be hurt: dodge his tongue, and calm him.',
  gulpFree: 'Old Gulp blinks, slow as a sunrise. His lure glows gold. When the time comes, Io will be able to call him.',
  wake: 'Over the black water, every stolen lamp turns to look. The Lantern Choir wakes.',
  choirCut: 'The Lantern Choir comes apart. Its lamps drop into the water still burning, and the web over the dark heart falls.',
  lit: 'The great altar of the black fen burns again. Across Bogmire, every lamp stands up straight.',
  ring: 'Seven rush-lights on poles of black bog oak, in a ring on the peat. Some flames stand; some hang dark.',
  feather: 'Featherfoot: mud and mire will bear you for a while. Across the black mire stand the peat cutters\' huts.',
  mire: 'Black mire: it sucks at your feet with every step. A rite that made you light would carry you over it.',
  mireFeather: 'Featherfoot: the mire bears you like dry ground.',
  noi: 'Noi waits on the peat island. When you are ready, talk to him.',
  carried: 'You carry Reedbreath from Mirrormere.',
};

async function start(G) {
  const { scene, world: W, U, WL, parts, bolts, solids, prog, preset } = G;
  await prog('Finding the dark heart', 0.8);
  const S = findSites(W), save = new ChapterSave(ID), lines = new Lines(G.toast), phone = preset === 'phone';
  TRAVEL.veil = false;                                    // the chapter draws its own look under the black water (by the camera)
  // the dark heart: the moat round the peat island, and the land cleared where the chapter's things stand
  carveMoat(W, U, S);
  if (S.mire) bare(W, U, S.mire.x, S.mire.z, S.mire.r + 2);         // the mire: black mud, nothing grows on it
  clearProps(W, [...moatSpots(S), { x: S.heart.x, z: S.heart.z, r: 30 }, { ...S.landing, r: 20 }, { ...S.spawn, r: 9 }, ...S.lesser.map(l => ({ ...l, r: 8 })),
    ...(S.huts ? [{ ...S.huts, r: 12 }] : []), ...(S.town ? [{ ...S.town, r: 44 }] : []), ...(S.ferry ? S.ferry.ends.map(e => ({ ...e, r: 6 })) : []), ...(S.weirs ? [{ ...S.weirs, r: 14 }] : []),
    ...(S.buoy ? [{ ...S.buoy, r: 6 }] : []), ...(S.mire ? [{ ...S.mire, r: S.mire.r }] : [])], FEN_KINDS);
  // the edge: the wall of drowned thickets and black water, the wind, the far land, the call
  const edges = new PlaceEdges({ scene, world: W, U, quality: preset, place: PLACE, camera: G.camera, deep: '#1c140a' });
  await edges.build(prog); W.stats.world += edges.tris;
  await prog('Drowning the thickets', 0.84);
  const heart = new Heart({ scene, world: W, S, place: PLACE, quality: preset, lines, camera: G.camera });
  const marks = new Landmarks({ scene, solids, world: W, S, quality: preset, townFar: phone ? 640 : 1100 });
  for (const m of marks.marks) if (save.found('place:' + m.name)) marks.found.add(m.name);
  marks.onFound = m => { save.find('place:' + m.name); };
  const rite = new RushLights({ scene, solids, world: W, at: S.ring, face: Math.atan2(S.altar.x - S.ring.x, S.altar.z - S.ring.z), save });
  W.stats.world += heart.tris + marks.tris + rite.tris;
  // the beasts
  await prog('Waking the creatures of the fen', 0.86);
  const beasts = new Beasts({ scene, world: W, parts, WL, preset, kinds: KINDS });
  beasts.keepOut = (x, z, K) => heart.blocks(x, z) || (!K.great && heart.inside(x, z));
  await beasts.load(KEYS);
  const freedAll = save.done('choir');
  const put = (sp, x, z, cursed, home) => beasts.spawn(sp, x, z, cursed && !freedAll, home);
  S.bitterns.forEach((p, i) => put('bittern', p.x, p.z, i % 5 !== 4));
  S.toads.forEach((p, i) => { put('toad', p.x, p.z, true); if (!phone && i % 2) put('toad', p.x + 4, p.z - 3, true, { x: p.x, z: p.z }); });
  S.voles.forEach((p, i) => { for (let k = 0; k < (phone ? 2 : 3); k++) put('vole', p.x + k * 1.2, p.z - k * 0.8, i % 3 !== 2, { x: p.x, z: p.z }); });
  S.eels.forEach(p => put('eel', p.x, p.z, true));
  for (const l of S.lanterns) for (let k = 0; k < (phone ? 2 : 3); k++) put('marshlantern', l.x + k * 1.4, l.z - k, true, { x: l.x, z: l.z });
  S.caps.forEach((p, i) => { put('bogcap', p.x, p.z, true); if (!phone) put('bogcap', p.x + 3, p.z + 2, i % 2 === 0, { x: p.x, z: p.z }); });
  S.first.forEach((p, i) => put(['toad', 'bittern', 'toad'][i % 3], p.x, p.z, true));
  S.calm.forEach((p, i) => beasts.spawn(['toad', 'vole', 'bittern', 'vole'][i % 4], p.x, p.z, false));
  const gulp = beasts.spawn('oldgulp', S.gulp.x, S.gulp.z, !save.done('gulp'));
  // the Gnaw: snarls in the dead lamps, pole-walkers on the water, the Lantern Choir over the dark heart
  await prog('Something hums in the dark heart', 0.88);
  const gnaw = new Gnaw({ scene, world: W, parts, bolts, WL, small: SMALL });
  gnaw.keepOut = (x, z) => heart.blocks(x, z) || heart.inside(x, z);
  const choir = new LanternChoir({ scene, parts, bolts, wl: S.heart.wl, at: S.choir, near: S.heart, lines });
  choir.a0 = S.choir.a; choir.ringR = 40;
  await choir.load(); gnaw.add(choir);
  if (freedAll) { choir.state = 'gone'; choir.root.visible = false; heart.dropWeb(true); marks.warm(1); }
  else {
    S.snarls.forEach(p => gnaw.spawn('snarls_fen', p.x + 1.5, p.z + 1.5));
    S.walkers.forEach(p => gnaw.spawn('polewalker', p.x, p.z).then(g => { g.onWater = true; }));
  }
  if (save.done('gulp') && !freedAll && choir.state === 'hang') setTimeout(() => choir.wake(), 3000);
  // the things to find
  const houses = marks.houseList || [], street = houses.length > 1 ? { x: (houses[0].x + houses[1].x) / 2, z: (houses[0].z + houses[1].z) / 2 } : S.town;
  const fall = { x: S.choir.x, z: S.choir.z };
  const finds = new Finds({ scene, parts, world: W, WL, save, R: G.R, rules: G.rules, lines, deed: n => G.deed(n), list: [
    ...(S.huts ? [{ id: 'bogoak', kind: 'gear', gear: 'bogOakKnife', name: 'Bog Oak Knife', x: S.huts.x, z: S.huts.z, say: 'On a nail in the peat cutters\' hut: a knife of black bog oak, hard as iron. A blade for Io.', text: 'A knife of bog oak, black and hard as iron. It teaches Moth Feint while Io carries it.', note: 'In the peat cutters\' huts, across the black mire.' }] : []),
    ...(S.buoy ? [{ id: 'rushhat', kind: 'gear', gear: 'rushHat', name: 'Rush Hat (trim)', x: S.buoy.x, z: S.buoy.z, y: S.buoy.wl ? S.buoy.wl + 1.6 : W.wlAt(S.buoy.x, S.buoy.z) + 1.6, say: 'Tied to the bell buoy\'s cage: a band of plaited rushes for Io\'s hat.', text: 'A band of plaited rushes for the hat. It teaches Featherweight: no light lost from falls.', note: 'Out on the black water, at the bell buoy.' }] : []),
    ...(S.town ? [{ id: 'peatrobe', kind: 'gear', gear: 'peatDyedRobe', name: 'Peat-Dyed Robe', x: street.x, z: street.z, under: true, say: 'Between the drowned houses, in a chest sealed with tallow: the Peat-Dyed Robe, dry after a hundred years.', text: 'A robe dyed in peat, the brown of the black water. It teaches Root Ward.', note: 'Somewhere in the drowned stilt town, under the water.' }] : []),
    ...(S.weirs ? [{ id: 'eelcord', kind: 'gear', gear: 'eelSkinCord', name: 'Eel-Skin Cord', x: S.weirs.x, z: S.weirs.z, say: 'Caught on a weir stake: an eel\'s shed skin, dried into a supple cord. A bangle.', text: 'An eel\'s shed skin, dried into a cord. It teaches Steady Hands: full speed while casting.', note: 'At the eel weirs.' }] : []),
    { id: 'lamphook', kind: 'gear', gear: 'lampHookCharm', name: 'Lamp-Hook Charm', x: fall.x, z: fall.z, y: S.heart.wl + 1.0, when: () => save.done('choir'), say: 'Where the Choir fell, floating on the black water: a lamp-hook of black iron, warm to the touch.', text: 'A lamp-hook from the Lantern Choir. It teaches Foxfire Lure.', note: 'Left by the Lantern Choir when it is cut loose.' },
    { id: 'leaf-lamps', kind: 'leaf', name: 'Coven leaf: "The lamps were left lit for whoever came back"', x: S.ring.x + 2.5, z: S.ring.z - 2.5, say: 'A Coven leaf, weighted under a rush-light pole: "The lamps were left lit for whoever came back."', text: '"The lamps were left lit for whoever came back." A loose page in the First Coven\'s hand, found by the rush-lights in the dark heart.' },
    ...(marks.ferryRaft ? [{ id: 'leaf-ticket', kind: 'leaf', name: 'A ferry ticket', x: marks.ferryRaft.x, z: marks.ferryRaft.z, y: W.wlAt(marks.ferryRaft.x, marks.ferryRaft.z) + 0.9, say: 'Wedged in the sunk ferry\'s rail: a ferry ticket, one way, never torn.', text: 'A ferry ticket across the channel, one way, never torn. Whoever bought it never came back for the crossing.' }] : []),
    { id: 'crystal-boats', kind: 'crystal', name: 'Memory crystal: the boats at dawn', x: S.dive.x * 0.4 + S.heart.x * 0.6, z: S.dive.z * 0.4 + S.heart.z * 0.6, when: () => save.done('choir'), say: 'A memory crystal: boats leaving the fen at dawn, and the lamps still burning on every pole behind them.', text: 'Caught in amber: a grey dawn long ago. Boats pole away down the channels, laden; behind them every lamp in the fen still burns on its pole. Hands light the last one and step into the last boat; nobody looks back.' },
  ] });
  // the altars: lesser ones over the fen, the great one in the middle of the peat island
  const sites = [...S.lesser, { id: GREAT, kind: 'great', x: S.altar.x, z: S.altar.z, rot: S.altar.rot }];
  // Reedbreath: taught at Mirrormere; on a page opened straight (not by the story's road) the witches carry it, as
  // they would have coming the long way round
  const hasReed = () => travellingLearned().includes('reedbreath') || save.s.learned.includes('reedbreath');
  let G2 = null;
  const ch = {
    id: ID, name: 'Bogmire Fen', S, beasts, gnaw, edges, marks, rite, choir, heart, finds, lines, store: save, gulp,
    spires: { list: [], update() { }, cleansedCount: 0, hit() { return false; } },
    star: { phase: 2, update() { }, hit() { return null; }, open() { }, grp: new THREE.Group(), big: true },
    altars: { list: [rite.site], tris: 0, kindle() { return false; }, update() { } },
    sites, spawn: S.spawn, landing: { x: S.landing.x, z: S.landing.z, yaw: S.landing.yaw }, showFreed: true,
    noGreatLine: 'Great rituals answer only the Gnaw: a snarl, a pole-walker, the Lantern Choir.',
    placeName: id => (PLACES.find(p => p.id === id) || { name: 'another place' }).name,
    siteGround: (x, z) => W.h(x, z),
    ground: (x, z) => W.h(x, z),
    siteProblem(x, z) {
      const dh = Math.hypot(x - S.heart.x, z - S.heart.z);
      if (dh > HEART.island - 2 && dh < HEART.moatOut + 4) return 'That is in the black water round the dark heart.';
      if (Math.hypot(x - S.ring.x, z - S.ring.z) < 8) return 'That is too close to the rush-lights.';
      if (Math.hypot(x - S.altar.x, z - S.altar.z) < 9) return 'That is where the great altar stands.';
      if (Math.hypot(x - S.landing.x, z - S.landing.z) < 14) return 'That is where Noi lands. Try a little further off.';
      if (S.mire && Math.hypot(x - S.mire.x, z - S.mire.z) < S.mire.r + 3) return 'The mire would swallow it.';
      return null;
    },
    inFight: () => gnaw.inFight(),
    riteOpen: () => riteIsOpen(),
    // rites: the valley's six and the travelling ones (Reedbreath, Featherfoot) are cast by the field rites; this
    // chapter's own list holds Featherfoot once the rush-lights stand (and Reedbreath, if it was carried in)
    learned: () => save.s.learned,
    spell: () => null,
    riteReady: () => true,
    castRite: () => null,
    nearRite(p) { return !rite.solved && Math.hypot(p.x - S.ring.x, p.z - S.ring.z) < 6 ? rite.site : null; },
    openRite(site, cb) {
      if (save.once('ring')) lines.say(SAY.ring, 3200);
      return openPanel({ title: 'The Rite of the Rush-Lights', intro: 'Light the rush-lights until every flame stands. Lighting one also changes its two neighbours.', spellName: 'Featherfoot' },
        (P, done) => rite.puzzle(P, done), {
          onSolve: () => { if (!save.s.learned.includes('featherfoot')) save.s.learned.push('featherfoot'); save.save(); cb.onSolve('featherfoot'); lines.say(SAY.feather, 4600); },
          onLeave: cb.onLeave,
        });
    },
    // the water: the fen's channels lie at several levels (the regionkit's fen); Reedbreath takes her down to the bottom
    swimFloor: (w) => W.wlAt(w.pos.x, w.pos.z) - 0.9 - TRAVEL.sink,
    camFloor: def => (TRAVEL.sink > 0.4 ? -1e9 : Math.max(def, W.wlAt(G.camera.position.x, G.camera.position.z) + 0.4)),
    diving: () => TRAVEL.sink > 1,
    greatBeastFreed(c) {
      if (c !== gulp) return;
      save.done('gulp', true); lines.say(SAY.gulpFree, 4800); G.deed('calmBeast', 9);
      setTimeout(() => { if (choir.state === 'hang') { choir.wake(); lines.now(SAY.wake, 4200); } }, 5200);
    },
    altarLit(o) {
      if (o.id !== GREAT) return;
      lines.say(SAY.lit, 4600); ch.warmT = 0.001;
      // the curse over the fen lets go: the beasts come back to themselves, the small Gnaw fall apart
      let k = 0; for (const c of beasts.list) if (c.cursed && !c.great) { const cc = c; setTimeout(() => { if (cc.cursed) { beasts.setFree(cc, !cc.model); beasts.freedCount++; } }, 800 + (k++) * 120); }
      for (const g of gnaw.list) if (g.small && g.alive()) { g.state = 'cut'; g.t = 0; if (g.model) g.model.play('cutloose'); }
      const air = G.airship(); if (air) setTimeout(() => { if (air.state === 'away') air.arrive({ far: 380, time: 14 }); lines.say(SAY.noi, 4200); }, 9000);
    },
    airshipReady(air) {
      G2 = air;
      const arriving = new URLSearchParams(location.search).get('arrive') === ID;
      if (!arriving) {
        // opened straight: Noi is already waiting at the landing, the travel save says they came the story's road, and
        // they carry Mirrormere's Reedbreath (without it nobody gets into the dark heart)
        const tv = readTravel(); tv.at = ID; tv.reached = [...new Set(['home', 'mirrormere', ...(tv.reached || []), ID])]; tv.metNoi = true; writeTravel(tv); air.travel = tv;
        air.arrive({ far: 10, time: 0.01, say: false });
        if (!hasReed()) { save.s.learned.push('reedbreath'); save.s.carried = 'reedbreath'; save.save(); ch.carried = true; }
      }
    },
    objective(player) {
      const p = player.pos, dh = Math.hypot(p.x - S.heart.x, p.z - S.heart.z), inHeart = dh < HEART.band[0];
      if (gulp.cursed && !inHeart) {
        if (dh < HEART.web + 60 && !hasReed()) return { text: 'Learn Reedbreath at Mirrormere · Noi can take you', x: S.landing.x, z: S.landing.z };
        if (dh < HEART.web + 60) return { text: 'Dive under the drowned thickets (Reedbreath)', x: S.dive.x, z: S.dive.z };
        return { text: 'Follow the lamps to the dark heart', x: S.heart.x, z: S.heart.z };
      }
      if (gulp.cursed) return { text: 'Calm Old Gulp, the fen toad', x: gulp.x, z: gulp.z };
      if (choir.state !== 'gone' && choir.state !== 'cut') return { text: 'Cut the Lantern Choir loose', x: choir.pos.x, z: choir.pos.z };
      if (!rite.solved) return { text: 'The Rite of the Rush-Lights', x: S.ring.x, z: S.ring.z };
      return { text: 'Bogmire Fen is free · Noi waits on the peat island', x: S.landing.x, z: S.landing.z };
    },
    grimoire(GRIMOIRE, found) {
      ch.found = found;
      for (const f of save.s.found) found.add(f);
      if (rite.solved) found.add('rite:featherfoot');
      const beastsPage = Object.entries(KINDS).map(([k, s]) => ({ name: s.great ? s.name : s.name[0].toUpperCase() + s.name.slice(1), key: k, text: BEAST_TEXT[k], note: 'Not yet freed. Calm one to mark it here.' }));
      GRIMOIRE.push({ id: ID, title: 'Bogmire Fen', entries: [
        { name: 'Bogmire Fen', text: 'A wide flat fen of reeds, rivers and black pools. A stilt town stood on the water with lamps on every pole. The fen\'s great altar kept the water warm enough in winter that nothing froze. When it went out the stilts rotted, the town slid into the water, and the people left by boat. The lamps were left on their poles.' },
        { name: 'Featherfoot', key: 'rite:featherfoot', seal: 'learned', text: SPELLS.featherfoot.text + ' Cast it with T, or the rite button.', note: 'Taught by the Rite of the Rush-Lights, in the dark heart.' },
        ...beastsPage, ...finds.grimoire(),
      ] });
    },
    map(get) {
      return new ChapterMap(W, get, () => {
        const R = G.rests(), out = [];
        if (R) for (const o of R.list) out.push({ x: o.x, z: o.z, kind: o.kind === 'great' ? 'great' : 'altar', lit: o.kind === 'great' ? R.isLit(o) : R.isRaised(o) });
        out.push({ x: S.ring.x, z: S.ring.z, kind: 'rite', lit: rite.solved, name: 'The rush-lights' });
        out.push({ x: S.landing.x, z: S.landing.z, kind: 'landing' });
        for (const m of marks.marks) out.push({ x: m.x, z: m.z, kind: 'place', lit: marks.found.has(m.name), name: m.name.replace(/^The /, '') });
        return out;
      });
    },
    // the benchmark's stops: the regionkit's seven, and the chapter's own busiest places
    stops() {
      const st = W.benchStops(), C = S.heart, a = C.face;
      st.splice(1, 0, { name: 'The landing and the lamps', x: S.spawn.x, z: S.spawn.z, look: [S.heart.x, S.heart.z], pitch: 0.18 });
      st.push({ name: 'The dark heart: altar, rush-lights, the Choir', x: C.x + Math.sin(a) * 30, z: C.z + Math.cos(a) * 30, look: [S.choir.x, S.choir.z], pitch: 0.12 });
      st.push({ name: 'At the drowned thickets', x: C.x + Math.sin(a) * (HEART.band[1] + 6), z: C.z + Math.cos(a) * (HEART.band[1] + 6), look: [C.x, C.z], pitch: 0.1 });
      if (S.town) st.push({ name: 'The drowned stilt town', x: S.town.x + 34, z: S.town.z + 30, look: [S.town.x, S.town.z], pitch: 0.14 });
      if (S.toads[0]) st.push({ name: 'Beasts on the banks', x: S.toads[0].x + 14, z: S.toads[0].z + 14, look: [S.toads[0].x, S.toads[0].z], pitch: 0.2 });
      return st;
    },
    bench(B) { runBenchAt(B, ch.stops(), 'Bogmire Fen'); },
    save() { save.save(); },
    begin({ arriving }) {
      ch.arriving = arriving; ch.opened = false;
      if (!arriving) openChapter();
    },
    update(dt, t, ctx) {
      CLOCK.value += dt;
      lines.update(dt);
      const p = G.player(), air = G2, cam = G.camera.position, witches = G.witches();
      if (ch.arriving && !ch.opened && air && !air.busy && air.state === 'landed') openChapter();
      // the dark heart: the thickets solid at the surface, the web in the air
      const blocked = heart.update(dt, t, witches, cam);
      if (blocked === 'band' && save.once(hasReed() ? 'bandYes' : 'bandNo')) lines.say(hasReed() ? SAY.bandYes : SAY.bandNo, 5200);
      if (blocked === 'web' && t - (ch.webT || -99) > 14) { ch.webT = t; lines.say(SAY.web, 3600); }
      // the black mire: it sucks at your feet and holds you back; Featherfoot bears you
      for (const w of witches) {
        if (!w || w.faint > 0) continue;
        const inM = S.mire && w.ground && Math.hypot(w.pos.x - S.mire.x, w.pos.z - S.mire.z) < S.mire.r && W.h(w.pos.x, w.pos.z) > W.wlAt(w.pos.x, w.pos.z) - 0.9;
        const stuck = inM && !(TRAVEL.feather > 0);
        if (stuck && w._mp) { w.pos.x = w._mp.x + (w.pos.x - w._mp.x) * 0.32; w.pos.z = w._mp.z + (w.pos.z - w._mp.z) * 0.32; }
        w._mire = stuck ? Math.min(0.6, (w._mire || 0) + dt * 1.4) : Math.max(0, (w._mire || 0) - dt * 3);
        if (w._mire > 0) { w.m.root.position.y = w.pos.y - w._mire; if ((w.speed || 0) > 0.5 && Math.random() < dt * 14) parts.emit(w.pos.x + (Math.random() - 0.5) * 0.6, w.pos.y + 0.05, w.pos.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5), 1.2, (Math.random() - 0.5), [0.16, 0.12, 0.08], 0.25, 0.8, 1.2, -6); }
        w._mp = { x: w.pos.x, z: w.pos.z };
        if (w === p && inM && save.once(stuck ? 'mire' : 'mireFeather')) lines.say(stuck ? SAY.mire : SAY.mireFeather, 3800);
      }
      // under the black water: a peat-brown veil, the fog thick and brown
      const under = cam.y < W.wlAt(cam.x, cam.z) - 0.15;
      if (under !== ch.under) { ch.under = under; underwater(under); if (under && save.once('dive')) lines.say(SAY.dive, 3600); }
      edges.fogMul = under ? 6 : 1;
      rite.update(dt); rite.ring.root.visible = Math.hypot(cam.x - S.ring.x, cam.z - S.ring.z) < (phone ? 300 : 600);
      // the altars far off are left out (the great altar stands inside its ring of thickets, out of sight from afar)
      const R = G.rests(); if (R) for (const o of R.list) { const far = o.kind === 'great' ? (phone ? 420 : 900) : (phone ? 320 : 700); o.model.grp.visible = Math.hypot(cam.x - o.x, cam.z - o.z) < far; }
      finds.update(dt, t, p, TRAVEL.sink > 1.2);
      // the lamps stand straight and warm once the great altar is lit
      if (ch.warmT) { ch.warmT = Math.min(1, ch.warmT + dt / 4); marks.warm(ch.warmT); if (ch.warmT >= 1) ch.warmT = 0; }
      // story beats, each said once
      const dh = Math.hypot(p.pos.x - S.heart.x, p.pos.z - S.heart.z);
      if (S.poles.some(q => Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < 12) && save.once('pole')) lines.say(SAY.pole, 3800);
      if (gnaw.list.some(g => g.key === 'polewalker' && g.alive() && Math.hypot(p.pos.x - g.pos.x, p.pos.z - g.pos.z) < 45) && save.once('walker')) lines.say(SAY.walker, 3600);
      if (dh < HEART.band[0] - 4 && save.once('heart')) lines.say(SAY.heart, 4200);
      if (gulp.cursed && dh < HEART.band[0] && Math.hypot(p.pos.x - gulp.x, p.pos.z - gulp.z) < 34 && save.once('gulpNear')) lines.say(SAY.gulpNear, 4400);
      if (ch.carried && !ch.carriedSaid && ch.opened && t > 12) { ch.carriedSaid = true; lines.say(SAY.carried, 2600); }
      if (choir.state === 'cut' && !save.done('choir')) {
        save.done('choir', true); lines.now(SAY.choirCut, 4600); G.deed('cutEntity', 4); heart.dropWeb();
        setTimeout(() => G.lightGreat(GREAT), 4200);
      }
    },
  };
  function openChapter() { ch.opened = true; titleCard('III', 'Lamps of the Black Fen', { delay: 600, hold: 4400 }); setTimeout(() => { lines.say(SAY.open, 4800); lines.say(SAY.open2, 3600); }, 5600); }
  return ch;
}

// under the black water: a peat-brown veil over the screen (the fog thickens too, in PlaceEdges via fogMul)
function underwater(on) {
  let el = document.getElementById('underwater');
  if (!el) { el = document.createElement('div'); el.id = 'underwater'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s'; document.body.appendChild(el); }
  el.style.background = PEAT; el.style.opacity = on ? 1 : 0;
}
export { MOAT_DEPTH, V3 };
