// Every creature of regions 2 to 4: what it is, how it moves, how it is calmed or cut loose.
// The game and the viewer both read this list. Models load only when asked for (data: () => import(...)).
import * as G from './common/gnaw.js';
export const REGIONS = { mirrormere: 'Mirrormere', bogmire: 'Bogmire Fen', heartwood: 'The Heartwood' };
export const BEAST_MOVES = ['idle', 'walk', 'run', 'attack', 'flinch', 'calmed', 'thanks', 'wild'];
export const GNAW_MOVES = ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'];
export const MOVE_NAMES = { free: 'Free lamps', idle: 'Stand', walk: 'Walk', run: 'Run', swim: 'Swim', attack: 'Attack', flinch: 'Flinch', calmed: 'Calmed', thanks: 'Thank-you', wild: 'Wild life', cutloose: 'Cut loose', rise: 'Rise', toll: 'Toll', pull: 'Pull', hum: 'Hum', fly: 'Fly', hop: 'Hop' };

const M7 = { neck0: 'neck_base', neck1: 'neck', tail0: 'tail_root', tail1: 'tail', tail2: 'tail2', l_fu: 'fl_upper', l_fl: 'fl_lower', l_ff: 'fl_paw', r_fu: 'fr_upper', r_fl: 'fr_lower', r_ff: 'fr_paw', l_bu: 'bl_upper', l_bl: 'bl_lower', l_bf: 'bl_paw', r_bu: 'br_upper', r_bl: 'br_lower', r_bf: 'br_paw' };

export const CATALOG = [
  // ------------------------------------------------------------------ 2. Mirrormere
  {
    key: 'heron', region: 'mirrormere', kind: 'beast', name: 'Grey heron', data: () => import('./mirrormere/heron.data.js'),
    plan: 'bird', P: { legLen: 0.6 }, scale: 1, ground: 'shallows', view: { dist: 2.6, y: 0.62 }, focus: [0, 0.78, 0.12],
    made: 'New (Mirrormere)', wild: 'Fishing in the shallows, now and then a preen', calm: 'Small spells and light blade taps wear the curse down; it shudders, sinks on its legs, the snarl is pulled out of its chest and flees.',
    thanks: 'A slow bow with its wings opened like a cloak', names: { wild: 'Fishing' },
  },
  {
    key: 'heronqueen', region: 'mirrormere', kind: 'beast', great: true, name: 'Stillwater, the Heron Queen', data: () => import('./mirrormere/heronqueen.data.js'), scale: 7,
    plan: 'bird', P: { legLen: 0.6 }, ground: 'shallows', waterY: 0.5, focus: [0, 0.8, 0.12], threads: 10, threadR: 0.0025, glowCol: '#e8f0ff',
    made: 'New (Mirrormere): the heron, paler and plumed, a pearl in her crest; as tall as a pine', wild: 'Fishing in the shallows of the Mirror', calm: 'The great beast: she spears at shadows and is never hurt. Dodge her strikes, slow her with Tide, calm her. Freed, she is Io\'s first spirit: she stabs down from above and leaves a ring of still water that slows foes.', thanks: 'Bows with her wings opened, the pearl lit',
  },
  {
    key: 'pike', size: '90 cm long', region: 'mirrormere', kind: 'beast', name: 'Pike', data: () => import('./mirrormere/pike.data.js'),
    plan: 'swim', P: { segs: 6, wave: 1.0, len: 0.8 }, ground: 'water', waterY: 0.055, depth: 0.45, focus: [0, 0.02, 0.15], threadR: 0.005, names: { walk: 'Swim', run: 'Dart' },
    made: 'New (Mirrormere)', wild: 'Hanging still among the reeds, fins rippling', calm: 'It lunges from the shallows: one or two spells as it surfaces. The snarl wriggles out of its gills.', thanks: 'Leaps clear of the water and splashes back',
  },
  {
    key: 'dragonfly', size: '15 cm long, 18 cm across', region: 'mirrormere', kind: 'beast', name: 'Dragonfly', data: () => import('./mirrormere/dragonfly.data.js'),
    plan: 'insect', P: { fly: 0.35, perch: 0.3, k: 0.25 }, ground: 'shallows', waterY: 0.02, focus: [0, 0, 0.02], threads: 4, threadR: 0.006, names: { walk: 'Fly', run: 'Dart' },
    made: 'New (Mirrormere): the size of a hand', wild: 'Settling on a reed, wings flat', calm: 'Darts in swarms: one small spell each. The snarl is a speck.', thanks: 'A loop in the air round the witches',
  },
  {
    key: 'otter', size: '23 cm tall, 1.2 m with its tail', region: 'mirrormere', kind: 'beast', name: 'Otter', data: () => import('./mirrormere/otter.data.js'),
    plan: 'quad', P: { height: 0.28, stride: 1, walkF: 5, runF: 11, flex: 1.6, attack: 'lunge', thanks: 'stand', wild: 'groom', legLen: 0.12 }, ground: 'shallows', waterY: 0.03, view: { dist: 1.2, y: 0.16 },
    made: 'New (Mirrormere)', wild: 'Grooming its whiskers on the bank', calm: 'Calmed with small spells; it shakes like a wet dog, the snarl is shaken out of its back.', thanks: 'Sits up on its hind legs with its paws together and nods',
  },
  {
    key: 'elkcow', region: 'mirrormere', kind: 'beast', name: 'Lake elk (cow)', m7: 'rotstag', cut: 1.47, scale: 1.3,
    palette: { back: '#98805e', belly: '#4a3626', leg: '#3a2a1c', mane: '#4e3a2a', rump: '#d8c8a2', spot: '#7a5a3c', pelt: [0.55, 0.7], normalK: 0.35 }, zones: { legY: 0.66, bellyY: 0.76, rumpZ: -0.62, rumpY: 0.9, rumpTop: 1.25, maneZ: 0.22, maneY: 0.76, maneTo: 9 }, jaw: -0.25,
    plan: 'quad', P: { map: M7, height: 1.6, stride: 0.9, walkF: 3.4, runF: 7, flex: 0.5, attack: 'lunge', thanks: 'bow', wild: 'graze', legLen: 0.75 }, ground: 'shallows', waterY: 0.12, view: { dist: 5.2, y: 1.1 }, focus: [0, 1.15, 0.25], threadR: 0.003,
    made: 'Recolour of Chris\'s Rot-Stag (M7): antlers, halo and vines removed, a pale tan body with a dark neck and head, dark legs and a cream rump', wild: 'Grazing in the shallows', calm: 'The False Moon drags the herd toward the water: calm them before they reach it. Small spells; the snarl comes out of the neck.', thanks: 'Kneels on its forelegs and lowers its head',
  },
  {
    key: 'elkbull', region: 'mirrormere', kind: 'beast', name: 'Lake elk (bull)', m7: 'rotstag', cut: 1.47, scale: 1.45, antlers: () => import('./mirrormere/antlers_elk.data.js'),
    palette: { back: '#a08660', belly: '#4a3626', leg: '#2e2018', mane: '#33241a', rump: '#dccca6', spot: '#6a4c30', pelt: [0.55, 0.7], normalK: 0.35 }, zones: { legY: 0.66, bellyY: 0.76, rumpZ: -0.62, rumpY: 0.9, rumpTop: 1.25, maneZ: 0.22, maneY: 0.76, maneTo: 9 }, jaw: -0.25,
    plan: 'quad', P: { map: M7, height: 1.8, stride: 0.85, walkF: 3.2, runF: 6.5, flex: 0.5, attack: 'toss', thanks: 'bow', wild: 'graze', legLen: 0.8 }, ground: 'shallows', waterY: 0.12, view: { dist: 6.2, y: 1.4 }, focus: [0, 1.15, 0.25], threadR: 0.003,
    made: 'Recolour of Chris\'s Rot-Stag (M7), coloured like the cow, with new great swept-back antlers (baked): six points a side and a long upright dagger tine', wild: 'Grazing in the shallows', calm: 'It charges antlers first: dodge, then calm it. The snarl comes out of its mane.', thanks: 'Kneels on its forelegs and lowers its antlers to the ground',
  },
  {
    key: 'snarls_mere', region: 'mirrormere', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (fishing float, lure)', build: G.buildSnarls, things: ['float', 'lure'], thingScale: [2.6, 5], size: 0.34, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'shallows', waterY: 0.03,
    made: 'New: the shared snarl (threads, in code) round baked stolen things (a fishing float, a spoon lure)', calm: 'One cut or one small spell each. Its threads fall back into the cold, the float or lure drops, ordinary, and a pale moth rises.', note: 'One snarl model carries every small stolen thing: only the thing in its socket changes.',
  },
  {
    key: 'mirrorling_heron', region: 'mirrormere', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Mirrorling (a heron\'s)', build: G.buildMirrorling, of: 'heron', moves: ['rise', 'idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'shallows', waterY: 0.06,
    made: 'New: an effect over any shore beast (here the heron): flipped, wrong-coloured, glassy water, a knot of threads in its chest', calm: 'It rises where a beast looks into the lake and moves wrongly, in fits. Cut its knot: it falls back into the water as a splash.', note: 'Works over any baked beast; try the otter too.',
  },
  {
    key: 'mirrorling_otter', region: 'mirrormere', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Mirrorling (an otter\'s)', build: G.buildMirrorling, of: 'otter', moves: ['rise', 'idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'shallows', waterY: 0.03,
    made: 'The same effect over the otter', calm: 'Cut its knot: it falls back into the water as a splash.',
  },
  {
    key: 'falsemoon', region: 'mirrormere', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The False Moon', build: G.buildFalseMoon, moves: ['rise', 'idle', 'walk', 'run', 'attack', 'pull', 'flinch', 'cutloose'], ground: 'water', waterY: 0.0, depth: 0.6, view: { dist: 17, y: 3.6, fixed: true },
    made: 'New, in code: a disc of threads and water wearing the lake\'s reflection of Auros', calm: 'The great Gnaw of Mirrormere. It drags every beast toward the shore (Pull). Fought on the water with Moonstep: cut its rim threads, unweave its spokes, banish it with the great rituals. Cut loose, it falls back into the lake and the reflection is only a reflection again.', names: { pull: 'Pull' },
  },
  {
    key: 'bittern', region: 'bogmire', kind: 'beast', name: 'Bittern', data: () => import('./bogmire/bittern.data.js'),
    plan: 'bird', P: { legLen: 0.36 }, ground: 'shallows', waterY: 0.06, focus: [0, 0.52, 0.12],
    made: 'New (Bogmire Fen): the heron\'s body, shorter and thicker-necked, streaked brown', wild: 'Standing among the reeds, bill to the sky', calm: 'It strikes like the heron: calm it between strikes.', thanks: 'A slow bow with its wings half open',
  },
  {
    key: 'toad', size: '26 cm tall, 50 cm long', region: 'bogmire', kind: 'beast', name: 'Fen toad', data: () => import('./bogmire/toad.data.js'),
    plan: 'toad', P: { size: 1, tongue: 0.35 }, ground: 'land', focus: [0, 0.2, 0.05], names: { run: 'Hop' },
    made: 'New (Bogmire Fen): dog-sized', wild: 'Sitting still, snapping at flies, croaking', calm: 'Its tongue reaches far: step aside, then calm it. The snarl is coughed up.', thanks: 'A slow blink and a croak',
  },
  {
    key: 'oldgulp', region: 'bogmire', kind: 'beast', great: true, name: 'Old Gulp, the fen toad', data: () => import('./bogmire/oldgulp.data.js'), scale: 10,
    plan: 'toad', P: { size: 1, tongue: 0.4 }, ground: 'land', focus: [0, 0.2, 0.05], threads: 12, threadR: 0.0025, glowCol: '#ffe2a0', names: { run: 'Hop' },
    made: 'New (Bogmire Fen): the fen toad the size of a cottage, moss and reeds on his back, a lantern-lure over his brow', wild: 'Sitting in the dark heart with his lure lit, catching moths', calm: 'The great beast: his tongue snatches, his hops shake the peat. Never hurt: dodge, hold him, calm him. Freed, he is Io\'s spirit: his tongue snatches a Gnaw, shakes the threads out of it and spits it back.', thanks: 'A slow blink, a deep croak, and the lure glows gold',
  },
  {
    key: 'eel', size: '1 m long', region: 'bogmire', kind: 'beast', name: 'Eel', data: () => import('./bogmire/eel.data.js'),
    plan: 'swim', P: { segs: 10, wave: 1.6, eel: true, len: 1 }, ground: 'water', waterY: 0.03, depth: 0.35, focus: [0, 0.01, 0.3], threads: 5, threadR: 0.006, names: { walk: 'Swim', run: 'Dart' },
    made: 'New (Bogmire Fen)', wild: 'Weaving between the drowned stilts', calm: 'Hard to see in black water: Owl\'s Eye shows it. One or two spells.', thanks: 'Coils once round itself and nudges the witch\'s foot',
  },
  {
    key: 'marshlantern', size: '1.1 m across the wings', region: 'bogmire', kind: 'beast', name: 'Marsh lantern', data: () => import('./bogmire/marshlantern.data.js'),
    plan: 'insect', P: { moth: true, fly: 0.8, perch: 0.62, k: 0.55 }, ground: 'land', focus: [0, 0, 0.04], threads: 5, threadR: 0.004, glowCol: '#ffd890', names: { walk: 'Fly', run: 'Dart' },
    made: 'Recolour of the Gloam Moth\'s shape (rebuilt and baked): dusky amber wings with lit eye-spots, a lantern for a body', wild: 'Settling on a dead lamp-pole, wings folded', calm: 'They swirl round the witches: one small spell each. The snarl is a speck of violet.', thanks: 'Circles the witches once, its lantern brightening',
  },
  {
    key: 'vole', size: '9 cm tall', region: 'bogmire', kind: 'beast', name: 'Water vole', data: () => import('./bogmire/vole.data.js'),
    plan: 'quad', P: { height: 0.09, stride: 1.1, walkF: 8, runF: 16, flex: 1.4, attack: 'lunge', thanks: 'stand', wild: 'groom', legLen: 0.04 }, ground: 'land', view: { dist: 0.42, y: 0.05 },
    made: 'New (Bogmire Fen)', wild: 'Washing its face on a peat bank', calm: 'One small spell is enough; it squeaks, the snarl pops out of it.', thanks: 'Sits up, paws together, a quick nod',
  },
  {
    key: 'bogcap', region: 'bogmire', kind: 'beast', name: 'Bogcap', m7: 'glowcap', scale: 1.4,
    palette: { kind: 'cap', cap: '#5a5226', belly: '#7a7258', back: '#7a7258', leg: '#7a7258', spot: '#b6c46a', glow: '#9cff7a' }, zones: { capY: 0.5, legY: -9, bellyY: -9 },
    plan: 'cap', P: { height: 1.1 }, ground: 'land', view: { dist: 3.0, y: 0.55 }, focus: [0, 0.45, 0.15], threadR: 0.004, glowCol: '#9cff7a',
    made: 'Recolour of Chris\'s Glowcap (M7): an olive fen cap with pale spots and a marsh-green glow', wild: 'Hopping between peat tussocks', calm: 'It butts with its cap: one or two spells. The snarl comes out of its gills.', thanks: 'A bow and a wave',
  },
  {
    key: 'snarls_fen', region: 'bogmire', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (dead lamp, lamp-hook)', build: G.buildSnarls, things: ['lamp', 'hook'], thingScale: [0.85, 2.0], size: 0.36, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'land',
    made: 'The shared snarl round baked stolen things (the drowned town\'s dead lamps and lamp-hooks)', calm: 'They hide in the dead lamps: Toll pulls them all out at once. One cut each.',
  },
  {
    key: 'polewalker', region: 'bogmire', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Pole-walker', build: G.buildPoleWalker, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'fen', waterY: 0.05, depth: 0.5, view: { dist: 15, y: 3.0, fixed: true },
    made: 'New: a husk wearing a whole lamp-pole (baked pole, lamp and hook) on three stilts of threads', calm: 'It stilts across the black water swinging its lamp. Cut the three stilts and it topples; cut the knot and the pole is only a pole.',
  },
  {
    key: 'choir', region: 'bogmire', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The Lantern Choir', build: G.buildChoir, lamps: 30, moves: ['idle', 'walk', 'run', 'attack', 'hum', 'free', 'flinch', 'cutloose'], ground: 'fen', waterY: 0.0, depth: 0.6, view: { dist: 22, y: 5.0, fixed: true },
    made: 'New: every lamp of the drowned town (one baked lamp, 30 times) hung in one humming knot the size of a house', calm: 'The great Gnaw of Bogmire Fen. Each lamp is a stolen light: free them one by one (each turns warm and gold), then cut the knot. It hums (rings of sound) and flings its lamps.', names: { hum: 'Hum' },
  },
  {
    key: 'owl', region: 'heartwood', kind: 'beast', name: 'Tawny owl', data: () => import('./heartwood/owl.data.js'),
    plan: 'owl', P: { orders: { l_wing0: 'ZYX', r_wing0: 'ZYX' } }, ground: 'land', focus: [0, 0.25, 0.06], names: { walk: 'Hop', run: 'Fly' },
    made: 'New (the Heartwood)', wild: 'Perched, turning its head, now and then preening', calm: 'It swoops talons first: dodge the swoop, calm it as it turns. The snarl comes out from under a wing.', thanks: 'A slow blink-bow, its head tilted',
  },
  {
    key: 'badger', region: 'heartwood', kind: 'beast', name: 'Badger', data: () => import('./heartwood/badger.data.js'),
    plan: 'quad', P: { height: 0.4, stride: 0.9, walkF: 4.2, runF: 9, flex: 0.6, bound: false, attack: 'rear', thanks: 'nuzzle', wild: 'dig', legLen: 0.16 }, ground: 'land', view: { dist: 1.7, y: 0.22 },
    made: 'New (the Heartwood)', wild: 'Digging under a root', calm: 'It takes a few spells: it rears and swipes, then rolls on its back and the snarl is pulled from its chest.', thanks: 'A slow nod and a snuffle at the witches\' feet',
  },
  {
    key: 'oldbadger', region: 'heartwood', kind: 'beast', great: false, name: 'The old grey badger', data: () => import('./heartwood/oldbadger.data.js'), scale: 3.2,
    plan: 'quad', P: { height: 0.4, stride: 0.8, walkF: 2.8, runF: 6, flex: 0.5, bound: false, attack: 'rear', thanks: 'nuzzle', wild: 'dig', legLen: 0.16 }, ground: 'land', view: { dist: 5.2, y: 0.7 },
    made: 'New (the Heartwood), the badger made old and grey, as big as a cart', wild: 'Digging under the ruins', calm: 'A long calming: it is old and slow but hits hard. Dodge its swipes; calm it with steady spells.', thanks: 'A slow nod; it lets the witches pass under the ruin it dug',
  },
  {
    key: 'boar', region: 'heartwood', kind: 'beast', name: 'Wild boar', data: () => import('./heartwood/boar.data.js'),
    plan: 'quad', P: { height: 1.0, stride: 0.75, walkF: 3.8, runF: 9, flex: 0.4, bound: false, attack: 'toss', thanks: 'bow', wild: 'root', legLen: 0.4 }, ground: 'land', view: { dist: 3.2, y: 0.55 },
    made: 'New (the Heartwood)', wild: 'Rooting in the leaf litter', calm: 'It charges with its head low: sidestep, then spells. The snarl comes out of its mane.', thanks: 'Kneels on its front legs, snorts, a bow of the head',
  },
  {
    key: 'deerhind', region: 'heartwood', kind: 'beast', name: 'Red deer (hind)', m7: 'rotstag', cut: 1.47, scale: 1.0,
    palette: { back: '#6a4632', belly: '#8e7254', leg: '#55402e', rump: '#cdb48c', face: '#6e5a4a', spot: '#5a3a26', pelt: [0.55, 0.7], normalK: 0.35 }, zones: { legY: 0.66, bellyY: 0.74, rumpZ: -0.68, rumpY: 0.95, rumpTop: 1.12, maneZ: 9, faceY: 1.12 }, jaw: -0.25,
    plan: 'quad', P: { map: M7, height: 1.3, stride: 1, walkF: 3.6, runF: 8, flex: 0.6, attack: 'lunge', thanks: 'bow', wild: 'graze', legLen: 0.6 }, ground: 'land', view: { dist: 4.0, y: 0.85 }, focus: [0, 1.15, 0.25], threadR: 0.003,
    made: 'Recolour of Chris\'s Rot-Stag (M7): antlers, halo and vines removed, red-brown with a greyer face and a buff rump', wild: 'Grazing', calm: 'Every toll of the Knell turns the herd: calm them between tolls. The snarl comes out of the neck.', thanks: 'Kneels on its forelegs and lowers its head',
  },
  {
    key: 'deerstag', region: 'heartwood', kind: 'beast', name: 'Red deer (stag)', m7: 'rotstag', cut: 1.47, scale: 1.1, antlers: () => import('./heartwood/antlers_red.data.js'),
    palette: { back: '#664230', belly: '#8e7254', leg: '#4a3424', mane: '#463022', rump: '#cdb48c', face: '#6e5a4a', spot: '#5a3424', pelt: [0.55, 0.7], normalK: 0.35 }, zones: { legY: 0.66, bellyY: 0.74, rumpZ: -0.68, rumpY: 0.95, rumpTop: 1.12, maneZ: 0.2, maneY: 0.8, maneTo: 0.47, faceY: 1.12 }, jaw: -0.25,
    plan: 'quad', P: { map: M7, height: 1.6, stride: 1, walkF: 3.4, runF: 7.5, flex: 0.6, attack: 'toss', thanks: 'bow', wild: 'graze', legLen: 0.65 }, ground: 'land', view: { dist: 4.8, y: 1.1 }, focus: [0, 1.15, 0.25], threadR: 0.003,
    made: 'Recolour of Chris\'s Rot-Stag (M7) with a dark neck mane and new lyre-shaped antlers (baked): brow, bez and trez tines and a crown of three', wild: 'Grazing', calm: 'It charges antlers down: dodge, then calm it. The snarl comes out of its dark mane.', thanks: 'Kneels on its forelegs and lowers its antlers',
  },
  {
    key: 'elderhart', region: 'heartwood', kind: 'beast', great: true, name: 'The Elder Hart', m7: 'rotstag', cut: 1.47, scale: 3.2, antlers: () => import('./heartwood/antlers_grove.data.js'),
    palette: { back: '#8a8672', belly: '#6a6854', leg: '#4a4a38', mane: '#5a6440', rump: '#c6c2aa', spot: '#6a7048', pelt: [0.55, 0.7], normalK: 0.35 }, zones: { legY: 0.66, bellyY: 0.76, rumpZ: -0.62, rumpY: 0.95, rumpTop: 1.2, maneZ: 0.18, maneY: 1.0, maneTo: 0.42 }, jaw: -0.25,
    plan: 'quad', P: { map: M7, height: 1.6, stride: 0.8, walkF: 2.4, runF: 5, flex: 0.5, attack: 'toss', thanks: 'bow', wild: 'graze', legLen: 0.6 }, ground: 'land', view: { dist: 15, y: 3.4 }, focus: [0, 1.15, 0.25], threads: 11, threadR: 0.0022, glowCol: '#ffe0a0',
    made: 'Chris\'s Rot-Stag (M7), three times the size, an ancient silver-and-moss coat, new antlers carrying a grove (birches, moss, a nest; baked)', wild: 'Grazing in the belfry\'s clearing; birds come and go from its antlers', calm: 'The great beast: it charges at every toll and is never hurt. Dodge, hold it with Root, calm it. Freed, it is Io\'s spirit: it tramples in a line and roots grow up behind it.', thanks: 'Kneels and lowers its grove to the witches',
  },
  {
    key: 'marten', region: 'heartwood', kind: 'beast', name: 'Pine marten', m7: 'wickstoat', scale: 0.62,
    palette: { back: '#4a2c1a', belly: '#4a2c1a', leg: '#24160e', bib: '#e6b464', spot: '#3a2214' }, zones: { legY: 0.17, bellyY: 0.2, rumpZ: -9, rumpY: 9, maneZ: 9, maneY: 9, bibZ: 0.48, bibY: 0.4, bibLow: 0.24, tailZ: -0.4 },
    plan: 'quad', P: { map: M7, height: 0.4, stride: 1.1, walkF: 5, runF: 11, flex: 1.6, attack: 'lunge', thanks: 'stand', standK: 0.55, wild: 'sniff', legLen: 0.12 }, ground: 'land', view: { dist: 2.0, y: 0.22 }, focus: [0, 0.32, 0.35], threadR: 0.004,
    made: 'Recolour of Chris\'s Wickstoat (M7): chocolate brown with a golden bib', wild: 'Sniffing along a fallen trunk', calm: 'Quick and hard to hit: slow it, then calm it. The snarl jumps out of its back.', thanks: 'Sits up and tilts its head',
  },
  {
    key: 'snarls_heart', region: 'heartwood', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (handbell, candlestick)', build: G.buildSnarls, things: ['handbell', 'candlestick'], thingScale: [1.3, 0.9], size: 0.34, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'land',
    made: 'The shared snarl round baked chapel things (a handbell, a candlestick)', calm: 'One cut each; the bell rings once as it drops.', note: 'The lore asks to reuse the Altar Workshop\'s handbells here; they are built inside the altar code, so this handbell is baked new. The hub can swap it.',
  },
  {
    key: 'knell', region: 'heartwood', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The Knell', build: G.buildKnell, moves: ['idle', 'attack', 'toll', 'flinch', 'cutloose'], ground: 'land', view: { dist: 19, y: 3.2, fixed: true },
    made: 'New: the town\'s great bell (baked from 2.5 million triangles) in its fallen belfry\'s timbers, held to the ground by six roots of thread; it stays put and tolls', calm: 'The great Gnaw of the Heartwood. It stays in its fallen belfry; each toll sends a ring of corruption through the trees (beasts in it turn). Cut the roots of thread that hold it, unweave the wrap round the bell, banish it. Cut loose, the bell drops and rings once, warm.', names: { toll: 'Toll' },
  },
  {
    key: 'rotwarden', region: 'heartwood', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Rotwarden', viewK: 1.35, build: G.buildRotwarden, m7: 'rotwarden', m7src: 'coven', ground: 'land',
    moves: ['idle', 'walk', 'run', 'attack', 'roots', 'hide', 'flinch', 'cutloose'], names: { attack: 'Rootlash', roots: 'Grasping Roots', hide: 'Bark Hide' },
    made: 'Reuse of Chris\'s Aethermoor M7 Rotwarden (copied from Coven, unchanged) with his own M7 moves, and the Gnaw\'s threads walking it', calm: 'Armour from the town walls with nobody in it. Cut the threads that walk it (blades), unweave the knot: it sinks to its knees and topples, and lies there as empty armour.',
  },
  {
    key: 'sapwight', region: 'heartwood', kind: 'beast', name: 'Sapwight', m7: 'sapwight', m7src: 'coven', palette: { keep: true, glow: '#ffa040' }, glowCol: '#ffa040',
    plan: 'm7walker', P: { foe: 'sapwight' }, ground: 'land', focus: [0, 1.3, 0.1], threads: 9, threadR: 0.004, names: { attack: 'Grasp', wild: 'Drinking sap' },
    made: 'Reuse of Chris\'s Aethermoor M7 Sapwight (copied from Coven, unchanged) with its own M7 moves', wild: 'Drinking sap from the old trunks', calm: 'It reaches and grips with its long arms: stay out of reach, calm it with steady spells. It curls up behind its arms, the snarl comes out of its back.', thanks: 'A slow bow, the long arms lowered',
  },
];
export const byKey = Object.fromEntries(CATALOG.map(e => [e.key, e]));
