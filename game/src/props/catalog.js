// Every prop the viewer shows, with its place, how to look at it, and its moving parts as buttons.
// (The game does not import this file: it imports only the props a region needs, e.g. './props/trunk_rings.js'.)
//   make(o)      a new rig (o.lod, o.clay, o.view)
//   view         the camera for the whole piece { r, y, ty }; close: the camera up close
//   acts         buttons: [label, fn(rig)]; poses: named states for pictures (#name?pose=<key>)
import { TrunkRings } from './trunk_rings.js';
import { RushRing, RushPole } from './rush_ring.js';
import { OwlPerch } from './owl_perch.js';
import { Scales } from './scales.js';
import { Statue } from './statues.js';
import { LensPrisms, LENS_LAMP } from './lens_prisms.js';
import { OrreryRings } from './orrery_rings.js';
import { SingingStones } from './singing_stones.js';
import { Hourglasses } from './hourglasses.js';
import { Brazier, TenBraziers } from './braziers.js';
import { AltarLooks } from './altar-looks/show.js';

export const CATALOG = [
  {
    id: 'rush_ring', title: 'Ring of seven rush-light poles', place: 'Bogmire Fen (III): the Rite of the Rush-Lights',
    make: o => new RushRing(o), one: o => new RushPole(o), view: { r: 7.5, y: 3.6, ty: 1.2 }, farOffset: 6.2, close: { r: 1.25, y: 2.15, ty: 1.92, cx: 2.45, cz: -0.49, a: 1.55, spin: 0.08 },
    acts: [...[0, 1, 2, 3, 4, 5, 6].map(k => ['Light ' + (k + 1), r => r.press(k)]), ['Scramble', r => r.scramble(Math.floor(Math.random() * 99))], ['All lit', r => r.set([1, 1, 1, 1, 1, 1, 1], 0.7)]],
    poses: { solved: r => r.set([1, 1, 1, 1, 1, 1, 1]), scrambled: r => r.set([1, 0, 0, 1, 1, 0, 1]), turning: r => { r.set([1, 0, 0, 1, 1, 0, 1]); r.press(1); } },
  },
  {
    id: 'trunk_rings', title: 'Cut trunk with five turning rings', place: 'The Heartwood (IV): the Rite of the Rings',
    make: o => new TrunkRings(o), view: { r: 4.2, y: 2.6, ty: 0.55 }, close: { r: 1.6, y: 2.1, ty: 0.9 },
    acts: [['Turn ring 1', r => r.turn(0, 1)], ['Turn ring 2', r => r.turn(1, 1)], ['Turn ring 3', r => r.turn(2, 1)], ['Turn ring 4', r => r.turn(3, 1)], ['Turn ring 5', r => r.turn(4, 1)],
      ['Scramble', r => r.scramble(Math.floor(Math.random() * 99))], ['Solve', r => r.set([0, 0, 0, 0, 0], 1.2)]],
    poses: { solved: r => r.set([0, 0, 0, 0, 0]), scrambled: r => r.set([3, 7, 2, 8, 5]), turning: r => { r.set([3, 7, 2, 8, 5]); r.turn(2, 1); } },
  },
  {
    id: 'owl_perch', title: 'Carved owl perch', place: 'Northwood (V): the Owl\'s Rite',
    make: o => new OwlPerch(o), view: { r: 3.2, y: 1.9, ty: 1.05, a: 0.45 }, close: { r: 1.05, y: 1.85, ty: 1.72, a: 0.35 },
    acts: [['Owl calls long', r => r.call('long')], ['Owl calls short', r => r.call('short')], ['A call: long, short, short', r => r.play(['long', 'short', 'short'])], ['Sound the long tine', r => r.sound('long')], ['Sound the short tine', r => r.sound('short')], ['Look left', r => r.look(1.6)], ['Look right', r => r.look(-1.6)]],
    poses: { calling: r => { r.groups.head.rotation.y = -0.5; r.eyes = 1.6; }, swinging: r => { r.sound('long'); r.sound('short'); r.look(1.2, 0); } },
  },
  {
    id: 'scales', title: 'Brass scales, weights and the last sheaf', place: 'Harvest Downs (VI): the Rite of the Last Sheaf (the sheaf weighs 7 here)',
    make: o => new Scales(o), view: { r: 2.9, y: 1.7, ty: 0.95, a: -1.25 }, close: { r: 1.25, y: 1.45, ty: 1.1, a: -1.4 },
    acts: [['1 to the left pan', r => r.put('w1', 'L')], ['1 to the right pan', r => r.put('w1', 'R')], ['3 to the left pan', r => r.put('w3', 'L')], ['3 to the right pan', r => r.put('w3', 'R')],
      ['9 to the left pan', r => r.put('w9', 'L')], ['9 to the right pan', r => r.put('w9', 'R')], ['All weights back', r => { r.put('w1', 'home'); r.put('w3', 'home'); r.put('w9', 'home'); }]],
    poses: { start: r => r.set({ w1: 'home', w3: 'home', w9: 'home' }), heavy: r => r.set({ w1: 'home', w3: 'home', w9: 'R' }), balanced: r => r.set({ w1: 'R', w3: 'L', w9: 'R' }),
      moving: r => { r.set({ w1: 'home', w3: 'L', w9: 'home' }); r.put('w9', 'R'); } },
  },
  {
    id: 'statue_hooded', title: 'Statue of the First Coven, hooded', place: 'Every place\'s ruins; the hall of hats and veils (XI)',
    make: o => new Statue('hooded', o), view: { r: 4.2, y: 2.0, ty: 1.2, a: -1.2 }, close: { r: 1.4, y: 2.0, ty: 1.75, a: -1.35 }, acts: [],
  },
  {
    id: 'statue_veiled', title: 'Statue of the First Coven, veiled', place: 'Every place\'s ruins; the hall of hats and veils (XI)',
    make: o => new Statue('veiled', o), view: { r: 4.2, y: 2.0, ty: 1.2, a: -1.2 }, close: { r: 1.4, y: 2.0, ty: 1.75, a: -1.35 }, acts: [],
  },
  {
    id: 'lens_prisms', title: 'Lighthouse lens with four prisms', place: 'The Stormwall (VII): the Rite of the Lamp Room',
    make: o => new LensPrisms(o), view: { r: 5.2, y: 3.1, ty: 0.85, a: 0.6 }, farOffset: 4.6, close: { r: 1.5, y: 1.6, ty: 1.2, a: 0.25, cx: 1.3 },
    acts: [['Turn prism 1', r => r.turn(0, 1)], ['Turn prism 2', r => r.turn(1, 1)], ['Turn prism 3', r => r.turn(2, 1)], ['Turn prism 4', r => r.turn(3, 1)], ['Lamp on', r => r.lamp(true)], ['Lamp off', r => r.lamp(false)]],
    poses: { show: r => { r.set([1, 3, 0, 6]); r.beam([LENS_LAMP, [1.3, 1.11, 0], [1.3, 1.11, -3.2]]); } },
  },
  {
    id: 'orrery_rings', title: 'Three ice-sheathed orrery rings', place: 'Frostcrown Peaks (VIII): the Rite of the Frozen Rings',
    make: o => new OrreryRings(o), view: { r: 3.6, y: 2.2, ty: 1.3, a: 0.7 }, close: { r: 1.5, y: 1.9, ty: 1.55, a: 0.6 },
    acts: [['Thaw the outer ring', r => r.thaw(0)], ['Thaw the middle ring', r => r.thaw(1)], ['Thaw the inner ring', r => r.thaw(2)], ['Turn outer', r => r.turn(0, 1)], ['Turn middle', r => r.turn(1, 1)], ['Turn inner', r => r.turn(2, 1)], ['Freeze all', r => [0, 1, 2].forEach(i => r.freeze(i))]],
    poses: { frozen: r => r.set([0, 0, 0], [0, 0, 0]), thawed: r => r.set([2, 3, 1], [1, 1, 1]), half: r => r.set([1, 0, 0], [1, 0, 0]), turning: r => { r.set([1, 2, 0], [1, 1, 1]); r.turn(2, 1); } },
  },
  {
    id: 'singing_stones', title: 'Three singing stones', place: 'Red Mesas (IX): the Rite of Echoes',
    make: o => new SingingStones(o), view: { r: 5.2, y: 2.4, ty: 0.9, a: -1.2 }, farOffset: 4.2, close: { r: 1.9, y: 1.9, ty: 1.45, a: -1.3, cx: 0.6 },
    acts: [['Sing the low stone', r => r.sing(0)], ['Sing the middle stone', r => r.sing(1)], ['Sing the high stone', r => r.sing(2)], ['The echo: low, high, middle', r => r.echo([0, 2, 1], 0.6)]],
    poses: { singing: r => { r.sing(2); r.sing(1, 0.5); } },
  },
  {
    id: 'hourglasses', title: 'Seven-minute and four-minute hourglasses', place: 'The Glass Desert (X): the Rite of the Glass (a minute here runs in 2 seconds)',
    make: o => new Hourglasses(o), view: { r: 2.6, y: 1.5, ty: 0.85, a: -1.15 }, close: { r: 1.05, y: 1.2, ty: 1.05, a: -1.3 },
    acts: [['Turn the seven', r => r.turn('g7')], ['Turn the four', r => r.turn('g4')]],
    poses: { show: r => { r.set('g7', 0.6); r.set('g4', 0.3, 1); }, turning: r => { r.set('g7', 0.6); r.set('g4', 0.3); r.turn('g4'); } },
  },
  {
    id: 'braziers', title: 'Ten tower braziers', place: 'The Heartisle (XI): the Rite of Ten Roots (here in a ring 10 m across; in the game, one on each tower)',
    make: o => new TenBraziers(o), one: o => new Brazier(o), view: { r: 11, y: 6.5, ty: 0.6, a: 0.5 }, farOffset: 12, close: { r: 1.9, y: 1.7, ty: 0.95, a: 0.35, cx: 5, cz: 0 },
    acts: [['Light them all', r => r.b.forEach((b, k) => setTimeout(() => b.light(true), k * 250))], ['Turn the mirrors to the star', r => r.b.forEach((b, k) => setTimeout(() => r.aimIn(k), k * 200))],
      ['Scatter the mirrors', r => r.b.forEach((b, k) => r.aimOut(k, (k % 3 - 1) * 1.1 + 0.4))], ['Put them out', r => r.b.forEach(b => b.light(false))]],
    poses: { show: r => r.b.forEach((b, k) => { b.set(k % 3 !== 1); b.beamLen = k % 2 ? 4 : r.R - 0.4; b.groups.mirror.rotation.y = k % 2 ? 0.9 : 0; }), solved: r => r.b.forEach((b, k) => { b.set(true); b.beamLen = r.R - 0.4; b.groups.mirror.rotation.y = 0; }) },
  },
  {
    id: 'altar_looks', title: 'Altar pieces, the looks of places 2 to 4', place: 'Front row Mirrormere (lily-pad jar, pearls, heron skull, water lilies) · middle Bogmire Fen (rush-light, toad skull, bog myrtle) · back the Heartwood (beeswax taper, acorns)',
    kit: true, lights: s => AltarLooks.lights(s), make: o => new AltarLooks(o), view: { r: 1.6, y: 1.0, ty: 0.06, a: -1.4, spin: 0.05 }, close: { r: 0.7, y: 0.45, ty: 0.1, a: -1.5, cx: 0, cz: 0.4 }, acts: [],
  },
  {
    id: 'rush_pole', title: 'One rush-light pole', place: 'Bogmire Fen (III): one of the seven, on its own', make: o => new RushPole(o), view: { r: 2.6, y: 1.7, ty: 1.1, a: 0.9 }, close: { r: 0.8, y: 2.0, ty: 1.85, a: 1.6, cx: 0.2 }, acts: [],
  },
  {
    id: 'brazier', title: 'One tower brazier', place: 'The Heartisle (XI): one of the ten, on its own', make: o => { const b = new Brazier(o); b.set(true); b.beamLen = 3; return b; }, view: { r: 2.6, y: 1.7, ty: 0.75, a: 0.6 }, close: { r: 1.3, y: 1.5, ty: 0.95, a: 0.5 }, acts: [['Light', r => r.light(true)], ['Put out', r => r.light(false)], ['Turn the mirror', r => r.aim(r.groups.mirror.rotation.y + 0.6)]],
  },
];
