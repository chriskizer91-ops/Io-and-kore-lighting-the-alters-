// Chapter II, Moonlight in the Mere: Mirrormere, played (docs/slips/chapter2.md; the lore: docs/lore/2-chapters.md II,
// 3-places.md 2, 4-things-to-find.md, 5-encounters.md, 6-grey-hat.md). The game's own main.js runs it; this module
// hands main.js the place: its land (the regionkit's Mirrormere), its beasts and Gnaw (the creatures session's), the
// drowned island with the great altar, the lesser altars, the rite of the three standing stones (teaching Reedbreath),
// the things to find, the edge (wind, far land) and the story's short lines.
//
// The chapter as it plays:
//   arrive with Noi at the lodge jetty (or find him waiting there) · the title card, "Chapter II / Moonlight in the Mere"
//   the shore's beasts are cursed; every so often the second moon in the lake Pulls and drags them to the water, and
//   where a beast is dragged into the water a mirrorling rises · snarls with old floats and lures along the shore
//   Stillwater, the Heron Queen, in her bay (calm her; never hurt) · the drowned island in the middle (Moonstep, or swim
//   and wade): the False Moon rises, and is cut loose in three parts (blades, spells, great rituals) · the great altar
//   lights, rests and saves; the sunstone takes a charge; Noi comes · the Rite of the Still Mere at the standing stones
//   teaches Reedbreath: breathe under water, find the drowned village and what lies under the altar's water.
import * as THREE from 'three';
import DATA from '../../regions/mirrormere.js';
import { RegionWorld } from '../../regions/region.js';
import { FARLAND } from './farland_data.js';
import { RegionEdges } from '../edges.js';
import { Beasts, KINDS } from '../beasts.js';
import { Gnaw } from '../gnaw.js';
import { ChapterMap } from '../map.js';
import { runBenchAt } from '../bench.js';
import { titleCard, Lines, ChapterSave } from '../story.js';
import { openPanel, riteIsOpen } from '../rite.js';
import { Finds } from '../finds.js';
import { findSites } from './sites.js';
import { clearProps } from '../land.js';
import { raiseIsland, daisSolids, pillars } from './island.js';
import { FalseMoon } from './falsemoon.js';
import { StillMere } from './stones.js';
import { Landmarks } from './landmarks.js';
import { CLOCK } from '../../creatures2/index.js';
import { PLACES } from '../../airship/places.js';
import { readTravel, writeTravel } from '../../airship/travel.js';
import { COL } from '../../magic.js';
import { chime } from '../../rites.js';

const ID = 'mirrormere', GREAT = 'great-mirrormere';
const KEYS = ['heron', 'otter', 'elkcow', 'elkbull', 'pike', 'dragonfly', 'heronqueen'];
const REED = { name: 'Reedbreath', short: 'Breath', text: 'For a while you breathe under water: sink to the bottom and walk the lake bed; jump to rise.' };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const CHAPTER = {
  id: ID, n: 2, numeral: 'II', title: 'Moonlight in the Mere', name: 'Mirrormere',
  makeWorld: (scene, Q) => new RegionWorld(scene, Q, DATA),
  start,
};

// the story's lines (short, the way the home valley tells it; Noi's are in airship/places.js)
const SAY = {
  open: 'Mirrormere. The lake holds two moons: Auros, and one that is not in the sky.',
  open2: 'Something in the water is dragging the shore\'s beasts toward it. Calm them, and find the drowned altar.',
  firstPull: 'The second moon in the lake flares. Every cursed beast on the shore turns toward the water.',
  mirrorling: 'Where the beast looked into the lake, its reflection climbs out. A mirrorling.',
  queenNear: 'Stillwater, the Heron Queen, spears at shadows in her bay. She cannot be hurt: dodge her, and calm her.',
  queenFree: 'Stillwater bows to Io, the pearl in her crest alight. When the time comes, Io will be able to call her.',
  islandNear: 'Under a hand of water: the drowned island, and the great altar\'s arch standing out of the lake.',
  moonRise: 'The second moon tears itself off the water. The False Moon rises.',
  moonCut: 'The False Moon falls back into the lake. The reflection is only a reflection again.',
  lit: 'The first great altar of the Dimming burns again. Across the Mirror, the curse lets go.',
  stones: 'Three standing stones on the shore, carved on every side, looking at the island.',
  reed: 'Reedbreath: the lake will let you breathe for a while. The drowned village lies under the east shore.',
  noi: 'Noi waits by the jetty. When you are ready, talk to him.',
  dive: 'Under the Mirror. The light comes down in long green ropes.',
};

async function start(G) {
  const { scene, world: W, U, WL, parts, bolts, solids, prog, preset } = G;
  await prog('Finding the drowned island', 0.8);
  const S = findSites(W, WL), save = new ChapterSave(ID), lines = new Lines(G.toast);
  S.island.face = Math.atan2(S.stones.x - S.island.x, S.stones.z - S.island.z);
  // clear the trees and rocks from where the chapter's things stand
  // (willows too: the land kit's list leaves them out; the lodge's spot is cleared out to its terrace's levelled ground)
  clearProps(W, [{ ...S.landing, r: 20 }, { ...S.spawn, r: 9 }, { ...S.lodge, r: 17 }, ...S.jetties.map(j => ({ ...j, r: 9 })), { ...S.stones, r: 11 }, { ...S.nest, r: 9 },
    { ...S.spring, r: 9 }, ...S.cairns.map(c => ({ ...c, r: 6 })), ...S.lesser.map(l => ({ ...l, r: 8 }))], ['oak', 'birch', 'willow', 'pine', 'cap', 'rock', 'bush', 'crystal', 'fern', 'shroom', 'reed']);
  // the striped purple "wall" left of the airship on arriving was one of the home valley's violet willows, which the land
  // kit plants along the shore: none round the landing, the lodge and the jetties' roots, so the first view is the Mere's
  clearProps(W, [{ ...S.landing, r: 62 }, { ...S.lodge, r: 36 }, ...S.jetties.map(j => ({ ...j, r: 16 }))], ['willow']);
  // the drowned island, the dais and the broken ring of pillars
  const base = raiseIsland(W, U, S.island, WL);
  daisSolids(solids, S.island, S.island.face);
  const ring = pillars(scene, solids, S.island, WL);
  // the edge: the wind, the far land, the call
  const edges = new RegionEdges({ scene, world: W, U, quality: preset, place: ID, farland: FARLAND, seam: 1.08 });
  await edges.build(prog); W.stats.world += edges.tris;
  // places to find, the rite's stones
  await prog('Setting the stones', 0.84);
  const marks = new Landmarks({ scene, solids, world: W, WL, S, U, preset });
  for (const m of marks.marks) if (save.found('place:' + m.name)) marks.found.add(m.name);
  marks.onFound = m => { save.find('place:' + m.name); if (m.name === 'The drowned village') lines.say('Deep under the east shore, the old village sleeps.', 3000); };
  const rite = new StillMere({ scene, solids, world: W, at: S.stones, save });
  W.stats.world += marks.tris + ring.tris + rite.tris;
  // the beasts
  await prog('Waking the creatures of the Mere', 0.86);
  const beasts = new Beasts({ scene, world: W, parts, WL, preset });
  await beasts.load(KEYS);
  const freedAll = save.done('falsemoon');
  const put = (sp, x, z, cursed, home) => beasts.spawn(sp, x, z, cursed && !freedAll, home);
  const phone = preset === 'phone';
  for (const h of S.herds) { put('elkbull', h.x, h.z, true); for (let k = 0; k < (phone ? 2 : 3); k++) { const a = k * 2.1 + h.x, r = 7 + k * 3; put('elkcow', h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, true, { x: h.x, z: h.z }); } }
  S.herons.forEach((p, i) => put('heron', p.x, p.z, i % 5 !== 4));
  S.otters.forEach((p, i) => put('otter', p.x, p.z, i % 3 !== 2));
  S.pike.forEach(p => put('pike', p.x, p.z, true));
  for (const f of S.flies) for (let k = 0; k < (phone ? 2 : 3); k++) put('dragonfly', f.x + k * 1.5, f.z - k, true, { x: f.x, z: f.z });
  S.calm.forEach((p, i) => beasts.spawn(['heron', 'otter', 'elkcow', 'otter'][i % 4], p.x, p.z, false));
  const queen = beasts.spawn('heronqueen', S.queen.x, S.queen.z, !save.done('queen'));
  // the Gnaw: snarls along the shore, the False Moon in the middle of the Mirror
  await prog('Something stirs in the lake', 0.88);
  const gnaw = new Gnaw({ scene, world: W, parts, bolts, WL });
  const away = V3(S.island.x - S.stones.x, 0, S.island.z - S.stones.z).normalize();
  const moon = new FalseMoon({ scene, parts, bolts, WL, at: { x: S.island.x + away.x * 26, z: S.island.z + away.z * 26 }, near: S.island, lines });
  moon.witches = G.witches;
  await moon.load(); gnaw.add(moon);
  if (freedAll) { moon.state = 'gone'; moon.root.visible = false; moon.model.setLook(false); }
  else S.snarls.forEach((p, i) => gnaw.spawn('snarls_mere', p.x, p.z));
  // a few mirrorlings already up in the shallows (more rise where the Pull drags a beast into the water)
  let mirrorlings = 0;
  const raiseMirrorling = (x, z, of) => { if (mirrorlings >= 4 || moon.state === 'gone') return; mirrorlings++; gnaw.spawn(of === 'otter' ? 'mirrorling_otter' : 'mirrorling_heron', x, z, { rise: true }).then(g => { g.onGone = () => mirrorlings--; }); };
  gnaw.onCut = g => { if (g.key && g.key.startsWith('mirrorling')) mirrorlings = Math.max(0, mirrorlings - 1); };
  if (!freedAll) S.herons.slice(0, 2).forEach(p => raiseMirrorling(p.x + 4, p.z + 4, 'heron'));
  beasts.onWater = c => {
    let x = c.x, z = c.z; for (let i = 0; i < 20 && W.shoreAt(x, z) > -2; i++) { x += Math.sin(c.yaw) * 1.2; z += Math.cos(c.yaw) * 1.2; }
    raiseMirrorling(x, z, c.S.ground === 'swim' ? 'otter' : 'heron'); if (save.once('mirrorling')) lines.say(SAY.mirrorling, 3600);
  };
  moon.onPull = () => { beasts.pullAt = { x: moon.pos.x, z: moon.pos.z, r: 1600, k: 2.4 }; setTimeout(() => { beasts.pullAt = null; }, 4200); if (save.once('pull')) lines.say(SAY.firstPull, 3800); };
  moon.canRise = () => true;
  // the things to find
  const dive = { breath: 0, cd: 0, sink: 0, under: false };
  const lodgeIn = { x: S.lodge.x - S.lodge.out.x * 1.2, z: S.lodge.z - S.lodge.out.z * 1.2 };
  const jetEnd = S.jetties[1] ? { x: S.jetties[1].x - S.lodge.out.x * (S.jetties[1].len - 2), z: S.jetties[1].z - S.lodge.out.z * (S.jetties[1].len - 2), y: WL + 1.6 } : null;
  // the coin: on the slope off the island, where the water first runs deep enough to walk under (about 5 m)
  let islandEdge = null; for (let r = 18; r < 80 && !islandEdge; r += 1) { const x = S.island.x + away.x * r, z = S.island.z + away.z * r; if (WL - W.h(x, z) >= 5) islandEdge = { x, z }; }
  if (!islandEdge) islandEdge = { x: S.island.x + away.x * 30, z: S.island.z + away.z * 30 };
  const finds = new Finds({ scene, parts, world: W, WL, save, R: G.R, rules: G.rules, lines, deed: n => G.deed(n), list: [
    { id: 'heronbill', kind: 'gear', gear: 'heronBillKnife', name: 'Heron-Bill Knife', x: S.nest.x, z: S.nest.z, when: () => !queen.cursed, say: 'In the Heron Queen\'s nest: the Heron-Bill Knife, long and grey as her beak. A blade for Io.', text: 'A long grey knife shaped like a heron\'s bill. It teaches Tidewhisper and Crescent Cut while Io carries it.', note: 'It lies in the Heron Queen\'s nest. She guards it while she is cursed.' },
    { id: 'reedhat', kind: 'gear', gear: 'reedHat', name: 'Reed Hat (trim)', x: lodgeIn.x, z: lodgeIn.z, say: 'Hung on a peg in the lodge: a band of woven reeds for Io\'s hat.', text: 'A band of woven reeds for the hat. It teaches Stillwater: beasts calm a fifth faster.', note: 'Somewhere in the moon-watchers\' lodge.' },
    { id: 'mistsilk', kind: 'gear', gear: 'mistSilkRobe', name: 'Mist-Silk Robe', x: S.village.x, z: S.village.z, under: true, say: 'In a drowned house, folded in a chest that kept it dry for fifty years: the Mist-Silk Robe.', text: 'A robe as light as the morning mist on the Mere. It teaches Tide Ward.', note: 'Somewhere in the drowned village, under the east shore.' },
    { id: 'pearlbangle', kind: 'gear', gear: 'pearlShellBangle', name: 'Pearl-Shell Bangle', x: S.spring.x, z: S.spring.z, say: 'At the bottom of the Pearl Spring, shining: the Pearl-Shell Bangle.', text: 'A bangle of pearl and shell. It teaches Undertow.', note: 'At the Pearl Spring, deep in the forest.' },
    { id: 'mooncoin', kind: 'gear', gear: 'drownedMoonCoin', name: 'Drowned Moon Coin', x: islandEdge.x, z: islandEdge.z, under: true, say: 'Under the great altar\'s water, in the silt: an old coin with a moon on both faces.', text: 'A coin with a moon on both faces, from the lake bed under the great altar. It teaches Lamp-Keeper.', note: 'Under the great altar\'s water.' },
    { id: 'leaf-mirror', kind: 'leaf', name: 'Coven leaf: "The Mirror tells the truth backwards"', x: S.stones.x + Math.sin(S.stones.yaw) * -3, z: S.stones.z + Math.cos(S.stones.yaw) * -3, say: 'A Coven leaf, tucked behind the stones: "The Mirror tells the truth backwards."', text: '"The Mirror tells the truth backwards." A loose page in the First Coven\'s hand, found behind the standing stones.' },
    ...(jetEnd ? [{ id: 'leaf-tally', kind: 'leaf', name: 'A fisher\'s tally', ...jetEnd, say: 'Scratched into the last post of the jetty: a fisher\'s tally of the last catch. It stops in the middle of a line.', text: 'Notches on the last post of the long jetty: pike, perch, pike, eel. The last line stops halfway.' }] : []),
    { id: 'book-log', kind: 'book', name: 'Moon-Watchers\' Log', x: S.lodge.x + S.lodge.out.z * 2.5, z: S.lodge.z - S.lodge.out.x * 2.5, say: 'The Moon-Watchers\' Log, swollen with damp. Its last pages count the nights the lake froze early.', text: 'The lodge\'s log: the moon\'s risings, the island altar\'s lamps, the catches. Toward the end, every winter the lake froze earlier, and the entries get shorter.' },
    { id: 'crystal-lamps', kind: 'crystal', name: 'Memory crystal: the village of lamps', x: S.island.x - away.x * 6, z: S.island.z - away.z * 6, y: base + 1.4, when: () => save.done('falsemoon'), say: 'A memory crystal: the island altar lit, and a whole village of lamps on the shore answering it.', text: 'Caught in amber: a night long ago. The island altar burns, and all round the Mirror a village of lamps answers it. Hands set a lamp on a jetty post; nobody looks at the one holding it.' },
  ] });
  // the altars: lesser ones round the crater, the great one on the drowned dais
  const sites = [...S.lesser, { id: GREAT, kind: 'great', x: S.island.x, z: S.island.z, rot: S.island.face }];
  const islandR = 6;
  let G2 = null; // what main.js hands in later (the airship, the rest points)
  const ch = {
    id: ID, name: 'Mirrormere', S, beasts, gnaw, edges, marks, rite, moon, finds, lines, store: save, queen,
    spires: { list: [], update() { }, cleansedCount: 0, hit() { return false; } },
    star: { phase: 2, update() { }, hit() { return null; }, open() { }, grp: new THREE.Group(), big: true },
    altars: { list: [rite.site], tris: 0, kindle() { return false; }, update() { } },
    sites, spawn: S.spawn, landing: { x: S.landing.x, z: S.landing.z, yaw: S.landing.yaw }, showFreed: true,
    noGreatLine: 'Great rituals answer only the Gnaw: a snarl, a mirrorling, the False Moon.',
    placeName: id => (PLACES.find(p => p.id === id) || { name: 'another place' }).name,
    siteGround: (x, z) => (Math.hypot(x - S.island.x, z - S.island.z) < islandR ? base : W.h(x, z)),
    ground: (x, z) => W.h(x, z),
    siteProblem(x, z) {
      if (Math.hypot(x - S.stones.x, z - S.stones.z) < 14) return 'That is too close to the standing stones.';
      if (Math.hypot(x - S.lodge.x, z - S.lodge.z) < 14) return 'That is too close to the lodge.';
      if (Math.hypot(x - S.landing.x, z - S.landing.z) < 14) return 'That is where Noi lands. Try a little further off.';
      return null;
    },
    inFight: () => gnaw.inFight(),
    riteOpen: () => riteIsOpen(),
    // rites: the valley's six, and Reedbreath once the stones are answered
    learned: () => save.s.learned,
    spell: sp => (sp === 'reedbreath' ? REED : null),
    riteReady: () => dive.cd <= 0,
    castRite(sp, w) {
      if (dive.cd > 0) return `Reedbreath is gathering again (${Math.ceil(dive.cd)} s).`;
      dive.breath = 40; dive.cd = 55; chime(294, 2.2, 0.05); chime(440, 2.6, 0.04);
      parts.ring(w.pos.clone().add(V3(0, 0.3, 0)), [0.6, 0.95, 0.9], 50, 0.5, 4, 0.4, 1.0);
      return 'Reedbreath: for 40 seconds the lake lets you breathe. Swim out over deep water and you will sink; jump to rise.';
    },
    nearRite(p) { return !rite.solved && Math.hypot(p.x - S.stones.x, p.z - S.stones.z) < 7.5 ? rite.site : null; },
    openRite(site, cb) {
      if (save.once('stones')) lines.say(SAY.stones, 3200);
      return openPanel({ title: 'The Rite of the Still Mere', intro: 'Turn the stones until their reflections in the lake spell the star carved on the drowned dais.', spellName: 'Reedbreath' },
        (P, done) => rite.puzzle(P, done), {
          onSolve: () => { if (!save.s.learned.includes('reedbreath')) save.s.learned.push('reedbreath'); save.save(); cb.onSolve('reedbreath'); lines.say(SAY.reed, 4400); },
          onLeave: cb.onLeave,
        });
    },
    // under water (Reedbreath): the floor she swims at sinks, and the camera may follow her down
    swimFloor: (w, def) => def - dive.sink,
    camFloor: def => (dive.sink > 0.4 ? -1e9 : def),
    diving: () => dive.sink > 1,
    greatBeastFreed(c) { if (c === queen) { save.done('queen', true); lines.say(SAY.queenFree, 4800); G.deed('calmBeast', 9); } },
    altarLit(o) {
      if (o.id !== GREAT) return;
      lines.say(SAY.lit, 4600);
      // the curse over the Mere lets go: the beasts come back to themselves, the small Gnaw fall apart
      let k = 0; for (const c of beasts.list) if (c.cursed && !c.great) { const cc = c; setTimeout(() => { if (cc.cursed) { beasts.setFree(cc, !cc.model); beasts.freedCount++; } }, 800 + (k++) * 140); }
      for (const g of gnaw.list) if (g.small && g.alive()) { g.state = 'cut'; g.t = 0; if (g.model) g.model.play('cutloose'); }
      const air = G.airship(); if (air) setTimeout(() => { if (air.state === 'away') air.arrive({ far: 380, time: 14 }); lines.say(SAY.noi, 4200); }, 9000);
    },
    airshipReady(air) {
      G2 = air;
      // opened straight (no airship ride in): Noi is already waiting at the landing, so the witches can always leave
      const arriving = new URLSearchParams(location.search).get('arrive') === ID;
      if (!arriving) {
        // and the travel save says they are here and have met him (as it would had they flown in)
        const tv = readTravel(); tv.at = ID; tv.reached = [...new Set(['home', ...(tv.reached || []), ID])]; tv.metNoi = true; writeTravel(tv); air.travel = tv;
        air.arrive({ far: 10, time: 0.01, say: false });
      }
    },
    objective(player) {
      if (queen.cursed) return { text: 'Calm Stillwater, the Heron Queen', x: queen.x, z: queen.z };
      if (moon.state !== 'gone' && moon.state !== 'cut') return { text: moon.state === 'fight' ? 'Cut the False Moon loose' : 'Find the drowned altar', x: S.island.x, z: S.island.z };
      if (!rite.solved) return { text: 'The Rite of the Still Mere', x: S.stones.x, z: S.stones.z };
      return { text: 'Mirrormere is free · Noi waits by the jetty', x: S.landing.x, z: S.landing.z };
    },
    grimoire(GRIMOIRE, found) {
      ch.found = found;
      for (const f of save.s.found) found.add(f);
      if (rite.solved) found.add('rite:reedbreath');
      const beastsPage = Object.entries(KINDS).map(([k, s]) => ({ name: s.great ? s.name : s.name[0].toUpperCase() + s.name.slice(1), key: k, text: BEAST_TEXT[k], note: 'Not yet freed. Calm one to mark it here.' }));
      GRIMOIRE.push({ id: ID, title: 'Mirrormere', entries: [
        { name: 'Mirrormere', text: 'A round lake in a pine-ringed crater, so still it was called the Mirror. A great altar of the First Coven stood on the island in the middle; a fishing village and a moon-watchers\' lodge stood on the shore. When the altar guttered, the lake froze earlier every year, the fish went deep, and the village moved away.' },
        { name: 'Reedbreath', key: 'rite:reedbreath', seal: 'learned', text: REED.text + ' Cast it with T, or the rite button.', note: 'Taught by the Rite of the Still Mere, at the three standing stones on the shore.' },
        ...beastsPage, ...finds.grimoire(),
      ] });
    },
    map(get) {
      return new ChapterMap(W, get, () => {
        const R = G.rests(), out = [];
        if (R) for (const o of R.list) out.push({ x: o.x, z: o.z, kind: o.kind === 'great' ? 'great' : 'altar', lit: o.kind === 'great' ? R.isLit(o) : R.isRaised(o) });
        out.push({ x: S.stones.x, z: S.stones.z, kind: 'rite', lit: rite.solved, name: 'The standing stones' });
        out.push({ x: S.landing.x, z: S.landing.z, kind: 'landing' });
        for (const m of marks.marks) out.push({ x: m.x, z: m.z, kind: 'place', lit: marks.found.has(m.name), name: m.name.replace(/^The /, '') });
        return out;
      });
    },
    // the benchmark's stops: the regionkit's seven, the drowned altar, and the shore where most beasts live
    stops() {
      const st = W.benchStops(), herd = S.herds[0];
      st.splice(1, 0, { name: 'The landing, the lodge and the jetties', x: S.spawn.x, z: S.spawn.z, look: [S.lodge.x, S.lodge.z], pitch: 0.2 });
      st.push({ name: 'The drowned altar', x: S.island.x + Math.sin(S.island.face) * 9, z: S.island.z + Math.cos(S.island.face) * 9, look: [S.island.x, S.island.z], pitch: 0.24 });
      if (herd) st.push({ name: 'A herd on the shore', x: herd.x + 18, z: herd.z + 18, look: [herd.x, herd.z], pitch: 0.2 });
      return st;
    },
    bench(B) { runBenchAt(B, ch.stops(), 'Mirrormere'); },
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
      // Reedbreath: over deep water she sinks and walks the lake bed; jump to rise; when it ends she floats up
      dive.cd = Math.max(0, dive.cd - dt);
      if (dive.breath > 0) {
        dive.breath -= dt; const bed = W.h(p.pos.x, p.pos.z), room = Math.max(0, WL - 0.9 - bed - 0.2);
        if (room > 0.5) dive.sink = Math.min(room, Math.max(0, dive.sink + (G.input.jump || G.input.keys.Space ? -3 : 2.2) * dt));
        else dive.sink = Math.max(0, Math.min(room, dive.sink - 3 * dt));
        if (dive.breath <= 0) G.toast('Reedbreath fades. Up you come.', 2200);
        if (dive.sink > 0.5 && Math.random() < dt * 10) for (const w of G.witches()) parts.emit(w.pos.x, w.pos.y + 1.6, w.pos.z, (Math.random() - 0.5) * 0.4, 2, (Math.random() - 0.5) * 0.4, [0.7, 0.95, 1.0], 0.18, 1.4, 0.2);
      } else dive.sink = Math.max(0, dive.sink - 4 * dt);
      const under = G.camera.position.y < WL - 0.15;
      if (under !== dive.under) { dive.under = under; underwater(under); if (under && save.once('dive')) lines.say(SAY.dive, 3000); }
      edges.fogMul = under ? 5 : 1;
      rite.update(dt, t);
      finds.update(dt, t, p, dive.sink > 1.2);
      // story beats, each said once
      if (queen.cursed && Math.hypot(p.pos.x - queen.x, p.pos.z - queen.z) < 70 && save.once('queen')) lines.say(SAY.queenNear, 4400);
      if (Math.hypot(p.pos.x - S.island.x, p.pos.z - S.island.z) < 80 && moon.state === 'reflect' && save.once('island')) lines.say(SAY.islandNear, 3800);
      if (moon.state === 'rising' && !ch.roseSaid) { ch.roseSaid = true; lines.now(SAY.moonRise, 3400); }
      if (moon.state === 'cut' && !save.done('falsemoon')) {
        save.done('falsemoon', true); lines.now(SAY.moonCut, 4400); G.deed('cutEntity', 4);
        setTimeout(() => G.lightGreat(GREAT), 4200);
      }
    },
  };
  function openChapter() { ch.opened = true; titleCard('II', 'Moonlight in the Mere', { delay: 600, hold: 4400 }); setTimeout(() => { lines.say(SAY.open, 4600); lines.say(SAY.open2, 4600); }, 5600); }
  return ch;
}

// under the water: a green-blue veil over the screen (the fog thickens too, in RegionEdges via fogMul)
function underwater(on) {
  let el = document.getElementById('underwater');
  if (!el) { el = document.createElement('div'); el.id = 'underwater'; el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity .5s;background:radial-gradient(120% 90% at 50% 10%,rgba(60,140,140,.28),rgba(8,40,52,.62));mix-blend-mode:normal'; document.body.appendChild(el); }
  el.style.opacity = on ? 1 : 0;
}

const BEAST_TEXT = {
  heron: 'Grey herons fish the Mirror\'s shallows. Cursed, they stab at anything that moves. Calmed, they bow with their wings opened like a cloak.',
  otter: 'Otters on the banks, sleek and quick. Calmed, an otter shakes like a wet dog, and the snarl is shaken out of its back.',
  elkcow: 'Lake elk graze the shallows in herds. The False Moon drags the herd toward the water: calm them before they reach it.',
  elkbull: 'The lake elk bull charges antlers first. Dodge, then calm him; the snarl comes out of his mane.',
  pike: 'Pike lunge from the shallows. One or two spells as one surfaces.',
  dragonfly: 'Dragonflies the size of a hand, darting in swarms over the reeds. One small spell each.',
  heronqueen: 'A grey heron as tall as a pine, with a pearl in her crest. Cursed, she stands in the shallows spearing at shadows. Freed, she is Io\'s first spirit.',
};
