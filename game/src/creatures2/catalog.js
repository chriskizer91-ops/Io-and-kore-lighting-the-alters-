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
    key: 'elkcow', region: 'mirrormere', kind: 'beast', name: 'Lake elk (cow)', deer: { coat: 'elk', mane: 0.3 }, scale: 1.3,
    plan: 'quad', P: { height: 1.6, stride: 0.9, walkF: 3.4, runF: 7, flex: 0.5, attack: 'strike', thanks: 'kneel', wild: 'graze', graze: { n0: 1.55, n1: 0.25, h: -0.45, pitch: 0.12, drop: 0.03, splay: 0.1 }, legLen: 0.75 }, ground: 'shallows', waterY: 0.12, focus: [0, 1.12, 0.66], threadR: 0.003,
    made: 'New deer body (slip deer, one model under all five deer): a long neck, a narrow head, big ears, slim legs; the elk coat, tan with a dark neck and head, dark legs and a big cream rump', wild: 'Grazing in the shallows', calm: 'The False Moon drags the herd toward the water: calm them before they reach it. Small spells; the snarl comes out of the neck.', thanks: 'Kneels on its forelegs and lowers its head',
  },
  {
    key: 'elkbull', region: 'mirrormere', kind: 'beast', name: 'Lake elk (bull)', deer: { coat: 'elk', mane: 1, maneCol: '#8a7e74', maneK: 0.7 }, scale: 1.45, antlers: () => import('./mirrormere/antlers_elk.data.js'),
    plan: 'quad', P: { height: 1.8, stride: 0.85, walkF: 3.2, runF: 6.5, flex: 0.5, attack: 'toss', thanks: 'kneel', wild: 'graze', graze: { n0: 1.55, n1: 0.25, h: -0.45, pitch: 0.12, drop: 0.03, splay: 0.1 }, legLen: 0.8 }, ground: 'shallows', waterY: 0.12, focus: [0, 1.12, 0.66], threadR: 0.003,
    made: 'New deer body (slip deer) with the maned neck, the elk coat with a darker mane, and the great swept-back antlers (six points a side and the long upright dagger tine)', wild: 'Grazing in the shallows', calm: 'It charges antlers first: dodge, then calm it. The snarl comes out of its mane.', thanks: 'Kneels on its forelegs and lowers its antlers to the ground',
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
    key: 'deerhind', region: 'heartwood', kind: 'beast', name: 'Red deer (hind)', deer: { coat: 'red', mane: 0 }, scale: 1.0,
    plan: 'quad', P: { height: 1.3, stride: 1, walkF: 3.6, runF: 8, flex: 0.6, attack: 'strike', thanks: 'kneel', wild: 'graze', graze: { n0: 1.55, n1: 0.25, h: -0.45, pitch: 0.12, drop: 0.03, splay: 0.1 }, legLen: 0.6 }, ground: 'land', focus: [0, 1.12, 0.66], threadR: 0.003,
    made: 'New deer body (slip deer, one model under all five deer): a long neck, a narrow head with a soft nose, big ears, slim legs with high hocks; red-brown with a greyer face and a buff rump', wild: 'Grazing', calm: 'Every toll of the Knell turns the herd: calm them between tolls. The snarl comes out of the neck.', thanks: 'Kneels on its forelegs and lowers its head',
  },
  {
    key: 'deerstag', region: 'heartwood', kind: 'beast', name: 'Red deer (stag)', deer: { coat: 'red', mane: 0.85, maneCol: '#6e5a52', maneK: 0.85 }, scale: 1.1, antlers: () => import('./heartwood/antlers_red.data.js'),
    plan: 'quad', P: { height: 1.6, stride: 1, walkF: 3.4, runF: 7.5, flex: 0.6, attack: 'toss', thanks: 'kneel', wild: 'graze', graze: { n0: 1.55, n1: 0.25, h: -0.45, pitch: 0.12, drop: 0.03, splay: 0.1 }, legLen: 0.65 }, ground: 'land', focus: [0, 1.12, 0.66], threadR: 0.003,
    made: 'New deer body (slip deer) with the maned neck, dark at the throat, and the lyre antlers (brow, bez and trez tines and a crown of three)', wild: 'Grazing', calm: 'It charges antlers down: dodge, then calm it. The snarl comes out of its dark mane.', thanks: 'Kneels on its forelegs and lowers its antlers',
  },
  {
    key: 'elderhart', region: 'heartwood', kind: 'beast', great: true, name: 'The Elder Hart', deer: { coat: 'hart', mane: 0.9 }, scale: 3.2, antlers: () => import('./heartwood/antlers_grove.data.js'),
    plan: 'quad', P: { height: 1.6, stride: 0.8, walkF: 2.4, runF: 5, flex: 0.5, attack: 'toss', thanks: 'kneel', wild: 'graze', graze: { n0: 1.55, n1: 0.25, h: -0.45, pitch: 0.12, drop: 0.03, splay: 0.1 }, legLen: 0.6 }, ground: 'land', focus: [0, 1.12, 0.66], threads: 11, threadR: 0.0022, glowCol: '#ffe0a0',
    made: 'New deer body (slip deer), three times the size, with the maned neck: an ancient silver coat with moss over the back and mane and lichen on the flanks, and the antlers carrying a grove (birches, moss, a nest)', wild: 'Grazing in the belfry\'s clearing; birds come and go from its antlers', calm: 'The great beast: it charges at every toll and is never hurt. Dodge, hold it with Root, calm it. Freed, it is Io\'s spirit: it tramples in a line and roots grow up behind it.', thanks: 'Kneels and lowers its grove to the witches',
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

// ================================================================== slip creatures5 (November 29, 2026): one block.
// 5. Northwood (Chapter V: Midnight), 6. Harvest Downs (VI: The Reaping), 7. the Stormwall (VII: Cliffs of the Wrecklight).
// Its new moves are in common/plans5.js (birds, the seal, the crab, the four-legged kit's new moves), its Gnaw in
// common/gnaw5.js. Rows are added to CATALOG and byKey here, so nothing above this block changes.
import './common/plans5.js';
import { makePineWolf } from './common/m7wolf5.js';
import * as G5 from './common/gnaw5.js';
Object.assign(REGIONS, { northwood: 'Northwood', harvest: 'Harvest Downs', stormwall: 'The Stormwall' });
Object.assign(MOVE_NAMES, { fade: 'Fade into the dark', still: 'Stand still', reap: 'Reap', sweep: 'Sweep the beam', drag: 'Drag' });
const C5 = [
  // ------------------------------------------------------------------ 5. Northwood
  {
    key: 'lynx', region: 'northwood', kind: 'beast', name: 'Lynx', data: () => import('./northwood/lynx.data.js'),
    plan: 'quad5', P: { height: 0.62, stride: 1.0, walkF: 3.8, runF: 9, flex: 1.0, attack: 'pounce', thanks: 'sit', wild: 'wash', legLen: 0.3 }, ground: 'land', focus: [0, 0.55, 0.3], threadR: 0.004,
    made: 'New (Northwood)', wild: 'Washing a forepaw and wiping its face', calm: 'It pounces out of the dark between the trunks: dodge the leap, then calm it while it turns. The snarl comes out of its ruff.', thanks: 'Sits, dips its head and slowly closes its eyes',
  },
  {
    key: 'pinewolf', region: 'northwood', kind: 'm7cut', build: makePineWolf, name: 'Pine wolf', m7: 'thornhound', scale: 1.22,
    palette: { back: '#57544e', belly: '#c4bcac', leg: '#8e877a', mane: '#45423d', rump: '#77716a', spot: '#4a4743', bib: '#cfc8b8', face: '#a39c8e', pelt: [0.82, 0.3], normalK: 0.45 }, zones: { legY: 0.3, bellyY: 0.44, rumpZ: -0.42, rumpY: 0.5, maneZ: 0.14, maneY: 0.6, bibZ: 0.3, bibY: 0.53, bibLow: 0.36, faceZ: 0.42, faceY: 0.6 },
    plan: 'quad5', P: { map: { neck0: 'neck_base', neck1: 'neck', tail0: 'tail_root', tail1: 'tail1', tail2: 'tail2', l_fu: 'fl_upper', l_fl: 'fl_lower', l_ff: 'fl_foot', r_fu: 'fr_upper', r_fl: 'fr_lower', r_ff: 'fr_foot', l_bu: 'bl_upper', l_bl: 'bl_lower', l_bf: 'bl_foot', r_bu: 'br_upper', r_bl: 'br_lower', r_bf: 'br_foot' }, height: 0.62, stride: 1.0, walkF: 4.2, runF: 9.5, flex: 1.0, attack: 'lunge', thanks: 'bow', wild: 'sniff', legLen: 0.3 },
    ground: 'land', focus: [0, 0.6, 0.3], threadR: 0.004,
    made: 'Recolour of Chris\'s Thornhound (M7): grey, a dark saddle, a pale face and legs, the thorns cut away (on a copy: the home valley\'s Thornhound keeps them)', wild: 'Nose down on a trail between the pines', calm: 'The pack comes all at once, out of the dark: keep the light up, calm them one by one. The snarl comes out of the scruff.', thanks: 'A low bow, tail wagging, then a nudge of the nose',
  },
  {
    key: 'raven', region: 'northwood', kind: 'beast', name: 'Raven', data: () => import('./northwood/raven.data.js'),
    plan: 'perch', P: { fold: [-1.72, 0.9, 1.5708, 0, 0, 0], foldP: [0.026, 0.0, 0.0], size: 0.62, flyH: 0.45, beat: 2.6, walkF: 5, attack: 'swoop', wild: 'peck', thanks: 'bow' }, ground: 'land', focus: [0, 0.22, 0.12], threadR: 0.005, viewK: 0.55, names: { run: 'Fly' },
    made: 'New (Northwood)', wild: 'Walking the forest floor, turning things over with its bill', calm: 'They come out of the dark in a tumbling pair: dodge the swoop, calm each as it turns. The snarl comes out from under a wing.', thanks: 'A slow bow, the wings opened a little like a cloak',
  },
  {
    key: 'nightwing', region: 'northwood', kind: 'beast', great: true, name: 'Nightwing, the great owl', data: () => import('./northwood/nightwing.data.js'), scale: 7,
    plan: 'perch', P: { fold: [-1.66, 0.85, 1.5708, 0, 0, 0], foldP: [0.05, 0.0, 0.0], foldS: [0.75, 0.5], size: 0.68, flyH: 0.35, beat: 1.6, hop: true, attack: 'swoop', wild: 'watch', thanks: 'spread' }, ground: 'land', focus: [0, 0.32, 0.12], threads: 12, threadR: 0.0026, glowCol: '#e8f0ff', viewK: 0.55, names: { walk: 'Hop', run: 'Fly' },
    made: 'New (Northwood): a great grey owl, her wings wider than the great altar\'s arch', wild: 'Perched at the frozen waterfall, turning her great head', calm: 'The great beast: she sweeps silently out of the dark and is never hurt. Dodge the swoop, hold her, calm her. Freed, she is Io\'s spirit: she sweeps through the Gnaw without a sound and blinds them for a moment.', thanks: 'Opens her wings like a cloak and bows her great head',
  },
  {
    key: 'boar_north', region: 'northwood', kind: 'beast', name: 'Wild boar', data: () => import('./heartwood/boar.data.js'),
    plan: 'quad', P: { height: 1.0, stride: 0.75, walkF: 3.8, runF: 9, flex: 0.4, bound: false, attack: 'toss', thanks: 'bow', wild: 'root', legLen: 0.4 }, ground: 'land', view: { dist: 3.2, y: 0.55 },
    made: 'Reuse of the Heartwood\'s wild boar (the same model and file)', wild: 'Rooting in the needles', calm: 'It charges with its head low: sidestep, then spells. The snarl comes out of its mane.', thanks: 'Kneels on its front legs, snorts, a bow of the head',
  },
  {
    key: 'marten_north', region: 'northwood', kind: 'beast', name: 'Pine marten', m7: 'wickstoat', scale: 0.62,
    palette: { back: '#4a2c1a', belly: '#4a2c1a', leg: '#24160e', bib: '#e6b464', spot: '#3a2214' }, zones: { legY: 0.17, bellyY: 0.2, rumpZ: -9, rumpY: 9, maneZ: 9, maneY: 9, bibZ: 0.48, bibY: 0.4, bibLow: 0.24, tailZ: -0.4 },
    plan: 'quad', P: { map: M7, height: 0.4, stride: 1.1, walkF: 5, runF: 11, flex: 1.6, attack: 'lunge', thanks: 'stand', standK: 0.55, wild: 'sniff', legLen: 0.12 }, ground: 'land', view: { dist: 2.0, y: 0.22 }, focus: [0, 0.32, 0.35], threadR: 0.004,
    made: 'Reuse of the Heartwood\'s pine marten (Chris\'s Wickstoat, recoloured)', wild: 'Running along a fallen pine', calm: 'Quick and hard to hit: slow it, then calm it. The snarl jumps out of its back.', thanks: 'Sits up and tilts its head',
  },
  {
    key: 'snarls_north', region: 'northwood', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (shed antler, old bone)', build: G5.buildSnarls5, things: ['antler', 'bone'], thingScale: [1.0, 1.25], size: 0.36, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'land',
    made: 'The shared snarl (threads, in code) round baked stolen things: a shed antler, an old bone', calm: 'They wait in the dark between the trunks: Owl\'s Eye shows them. One cut each; the bone or the antler drops, ordinary, and a pale moth rises.',
  },
  {
    key: 'barecrown', region: 'northwood', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The Bare Crown', build: G5.buildBareCrown, moves: ['idle', 'walk', 'run', 'attack', 'fade', 'flinch', 'cutloose'], ground: 'land', view: { dist: 20, y: 3.2, fixed: true },
    made: 'New: the antlers of an elk that died before the First Coven came (baked from 3.2 million triangles), far too wide for any living elk, carried on an elk drawn in threads', calm: 'The great Gnaw of Northwood. First it is glimpsed between the trunks (it fades into the dark), then it hunts the witches. Cut its legs of thread, unweave the knot where its heart would be, banish it in the ring of the oldest pines. Cut loose, the antlers fall and lie in the needles, only bone.', names: { attack: 'Sweep the crown' },
  },
  // ------------------------------------------------------------------ 6. Harvest Downs
  {
    key: 'goat', region: 'harvest', kind: 'beast', name: 'Feral goat', data: () => import('./harvest/goat.data.js'),
    plan: 'quad5', P: { height: 0.72, stride: 0.9, walkF: 4.2, runF: 9, flex: 0.5, bound: true, attack: 'butt', thanks: 'bow', wild: 'browse', legLen: 0.35 }, ground: 'land', focus: [0, 0.7, 0.4], threadR: 0.004,
    made: 'New (Harvest Downs): gone wild from the ruined farms', wild: 'Rearing up to browse a hedge', calm: 'It rears and butts: step aside as it comes down, then calm it. The snarl comes out of its beard.', thanks: 'Bows, its front knees folding, and bleats once',
  },
  {
    key: 'crow', region: 'harvest', kind: 'beast', name: 'Crow', data: () => import('./harvest/crow.data.js'),
    plan: 'perch', P: { fold: [-1.72, 0.9, 1.5708, 0, 0, 0], foldP: [0.026, 0.0, 0.0], size: 0.48, flyH: 0.45, beat: 3, walkF: 6, attack: 'peck', wild: 'peck', thanks: 'bow' }, ground: 'land', focus: [0, 0.18, 0.1], threadR: 0.005, viewK: 0.55, names: { run: 'Fly' },
    made: 'Recolour of the raven (one bird): smaller, a slimmer bill, a square tail, a green-blue sheen', wild: 'Pecking in the stubble', calm: 'They mob the witches from the stubble: one or two small spells each.', thanks: 'A quick bow and a caw',
  },
  {
    key: 'rook', region: 'harvest', kind: 'beast', name: 'Rook', data: () => import('./harvest/rook.data.js'),
    plan: 'perch', P: { fold: [-1.72, 0.9, 1.5708, 0, 0, 0], foldP: [0.026, 0.0, 0.0], size: 0.46, flyH: 0.45, beat: 3, walkF: 6, attack: 'peck', wild: 'peck', thanks: 'bow' }, ground: 'land', focus: [0, 0.18, 0.1], threadR: 0.005, viewK: 0.55, names: { run: 'Fly' },
    made: 'Recolour of the raven (one bird): the crow\'s size, a pointed bill with a bare grey face, baggy thighs', wild: 'Probing the ploughland for grubs', calm: 'They come in a noisy flock: one or two small spells each.', thanks: 'A quick bow and a caw',
  },
  {
    key: 'hare', size: '33 cm at the hips, 60 cm long', region: 'harvest', kind: 'beast', name: 'Brown hare', data: () => import('./harvest/hare.data.js'),
    plan: 'quad5', P: { height: 0.33, stride: 1.2, walkF: 5, runF: 11, flex: 1.4, bound: true, attack: 'box', thanks: 'stand', standK: 0.8, wild: 'graze', graze: 0.7, legLen: 0.14 }, ground: 'land', focus: [0, 0.28, 0.2], threadR: 0.004,
    made: 'New (Harvest Downs)', wild: 'Nibbling in the stubble, ears turning', calm: 'It stands up and boxes: step back from the paws, calm it with small spells. The snarl comes out from between its ears.', thanks: 'Sits up tall, ears up, and twitches its nose',
  },
  {
    key: 'harvestmouse', size: '6 cm, 14 cm with its tail', region: 'harvest', kind: 'beast', name: 'Harvest mouse', data: () => import('./harvest/harvestmouse.data.js'),
    plan: 'quad5', P: { height: 0.034, stride: 1.2, walkF: 9, runF: 18, flex: 1.6, bound: true, attack: 'lunge', thanks: 'stand', wild: 'groom', legLen: 0.012 }, ground: 'land', focus: [0, 0.03, 0.02], threads: 4, threadR: 0.006,
    made: 'New (Harvest Downs): they come in swarms', wild: 'Washing its face on a stalk', calm: 'One small spell each; a swarm swirls round the witches\' feet. The snarl is a speck.', thanks: 'Sits up, paws together, a quick nod',
  },
  {
    key: 'horse', region: 'harvest', kind: 'beast', name: 'Wild horse', data: () => import('./harvest/horse.data.js'),
    plan: 'quad5', P: { height: 1.45, stride: 0.85, walkF: 2.8, runF: 5.6, flex: 0.35, bound: true, attack: 'buck', thanks: 'bow', wild: 'graze', graze: { n0: 1.35, n1: 0.35, h: -0.2, pitch: 0.1, drop: 0.02, splay: 0.12 }, legLen: 0.8 }, ground: 'land', focus: [0, 1.4, 0.8], threadR: 0.003,
    made: 'New (Harvest Downs): a dun pony of the downs with the old wild marks', wild: 'Grazing the downs, tail swishing', calm: 'The herd runs at the witches together: dodge the kicks, calm them one by one. The snarl comes out of the mane.', thanks: 'Bows, one foreleg folded, the head low',
  },
  {
    key: 'chalkmare', region: 'harvest', kind: 'beast', great: true, name: 'The Chalk Mare', data: () => import('./harvest/chalkmare.data.js'), scale: 2.4,
    plan: 'quad5', P: { height: 1.45, stride: 0.8, walkF: 2.2, runF: 4.6, flex: 0.35, bound: true, attack: 'strike', thanks: 'bow', wild: 'graze', graze: { n0: 1.35, n1: 0.35, h: -0.2, pitch: 0.1, drop: 0.02, splay: 0.12 }, legLen: 0.8 }, ground: 'land', focus: [0, 1.4, 0.8], threads: 12, threadR: 0.0018, glowCol: '#fff4dc',
    made: 'New (Harvest Downs), from the wild horse: chalk-white dappled with flint-grey, a long silver mane and tail; the hill figure is cut in her shape', wild: 'On the skyline of the highest down, grazing', calm: 'The great beast: first she is a white shape on the skyline, then the chase. She rears and strikes and is never hurt: dodge, hold her, calm her. Freed, she is Io\'s spirit: she gallops through the Gnaw in a straight line, faster than anything.', thanks: 'Bows, one foreleg folded, her mane to the grass',
  },
  {
    key: 'harvestmice', size: 'seven mice', region: 'harvest', kind: 'swarm', name: 'Harvest mice (a swarm)', build: G5.buildSwarm, of: 'harvestmouse', count: 7, ground: 'land', viewK: 0.7,
    made: 'The harvest mouse, seven of them, from a light copy of its model (5,000 triangles each)', wild: 'Climbing the stalks, washing their faces', calm: 'A swarm swirls round the witches\' feet: one small spell each, or one wide one for them all.', thanks: 'They sit up, paws together, and scatter into the stubble',
  },
  {
    key: 'boar_harvest', region: 'harvest', kind: 'beast', name: 'Wild boar', data: () => import('./heartwood/boar.data.js'),
    plan: 'quad', P: { height: 1.0, stride: 0.75, walkF: 3.8, runF: 9, flex: 0.4, bound: false, attack: 'toss', thanks: 'bow', wild: 'root', legLen: 0.4 }, ground: 'land', view: { dist: 3.2, y: 0.55 },
    made: 'Reuse of the Heartwood\'s wild boar (the same model and file)', wild: 'Rooting in the uncut field', calm: 'It charges with its head low: sidestep, then spells. The snarl comes out of its mane.', thanks: 'Kneels on its front legs, snorts, a bow of the head',
  },
  {
    key: 'snarls_harvest', region: 'harvest', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (rusted sickle, weathervane)', build: G5.buildSnarls5, things: ['sickle', 'vane'], thingScale: [1.45, 0.75], size: 0.36, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'land',
    made: 'The shared snarl round baked farm things: a rusted sickle, a weathervane\'s cockerel', calm: 'One cut each; the sickle drops in the stubble, the vane turns once and stops.',
  },
  {
    key: 'scarecrow', region: 'harvest', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Scarecrow (husk)', build: G5.buildScarecrow, moves: ['idle', 'walk', 'run', 'attack', 'still', 'flinch', 'cutloose'], ground: 'land', view: { dist: 7.5, y: 1.4, fixed: true }, names: { attack: 'Lash' },
    made: 'New: a scarecrow (baked: a coat on a cross of poles, a sack head tied at the neck with no face on it, a straw hat) walked about on three legs of thread', calm: 'It moves only when not watched; look at it and it stands still on its pole. Cut the legs of thread, unweave the knot in its chest: it topples, and it is only a scarecrow.',
  },
  {
    key: 'gleaner', region: 'harvest', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The Gleaner', build: G5.buildGleaner, scarecrows: 9, moves: ['idle', 'walk', 'run', 'attack', 'reap', 'flinch', 'cutloose'], ground: 'land', view: { dist: 26, y: 3.5, fixed: true }, names: { attack: 'Swing' },
    made: 'New: every scarecrow in the vale at once (one baked scarecrow, 13 times) lashed into a giant, the windmill\'s sails on its back (baked), a blade of six sickles, dragging the millstone (baked)', calm: 'The great Gnaw of Harvest Downs, in the uncut field. It reaps (a full turn of its blade, a ring of corruption); Kore answers in kind. Cut the threads that hold the scarecrows, the arm, the tether; unweave the heart; banish it. Cut loose, the scarecrows tumble into the stubble and the sails stop.',
  },
  // ------------------------------------------------------------------ 7. The Stormwall
  {
    key: 'gull', region: 'stormwall', kind: 'beast', name: 'Gull', data: () => import('./stormwall/gull.data.js'),
    plan: 'perch', P: { fold: [-1.74, 0.8, 1.5708, 0, 0, 0], foldP: [0.03, 0.0, 0.0], foldS: [0.85, 0.55], size: 0.6, flyH: 0.45, beat: 2.4, walkF: 5, attack: 'dive', wild: 'call', thanks: 'bow' }, ground: 'stone', focus: [0, 0.24, 0.12], threadR: 0.005, viewK: 0.55, names: { run: 'Fly' },
    made: 'New (the Stormwall)', wild: 'Standing on a rock, throwing its head back to call', calm: 'They fly into the Wrecklight\'s beam: calm them in the air with small spells as they dive.', thanks: 'A bow, then it throws back its head and calls',
  },
  {
    key: 'puffin', region: 'stormwall', kind: 'beast', name: 'Puffin', data: () => import('./stormwall/puffin.data.js'),
    plan: 'perch', P: { fold: [-1.6, 0.6, 1.5708, 0, 0, 0], foldP: [0.022, 0.0, 0.0], foldS: [0.9, 0.6], size: 0.3, flyH: 0.6, beat: 7, walkF: 7, attack: 'peck', wild: 'preen', thanks: 'bow' }, ground: 'stone', focus: [0, 0.13, 0.06], threadR: 0.006, viewK: 0.6, names: { run: 'Fly' },
    made: 'New (the Stormwall)', wild: 'Standing on a grassy ledge, preening', calm: 'They whirr past in lines: one small spell each.', thanks: 'A quick bob and a bow',
  },
  {
    key: 'seaeagle', region: 'stormwall', kind: 'beast', name: 'Sea eagle', data: () => import('./stormwall/seaeagle.data.js'),
    plan: 'perch', P: { fold: [-1.7, 0.95, 1.5708, 0, 0, 0], foldP: [0.045, 0.0, 0.0], foldS: [0.75, 0.45], size: 0.86, flyH: 0.35, beat: 1.6, walkF: 4, attack: 'swoop', wild: 'watch', thanks: 'spread' }, ground: 'stone', focus: [0, 0.34, 0.15], threadR: 0.004, viewK: 0.5, names: { run: 'Fly' },
    made: 'New (the Stormwall)', wild: 'On a sea stack, watching the water', calm: 'It stoops from high over the cliffs talons first: dodge the stoop, calm it as it climbs again.', thanks: 'Spreads its great wings and bows',
  },
  {
    key: 'seal', size: '1.9 m long', region: 'stormwall', kind: 'beast', name: 'Grey seal', data: () => import('./stormwall/seal.data.js'),
    plan: 'seal', P: { len: 1.9 }, ground: 'shallows', waterY: 0.02, focus: [0, 0.3, 0.6], threadR: 0.003, names: { walk: 'Galumph', run: 'Hurry' },
    made: 'New (the Stormwall)', wild: 'Basking on the rocks in a banana curve; now and then a scratch with a flipper', calm: 'It rears and snaps on the wet rocks: keep out of reach, calm it with steady spells. The snarl comes out of its neck.', thanks: 'Rolls on its side and waves a flipper',
  },
  {
    key: 'crab', size: '10 cm across the shell, 20 cm across the legs', region: 'stormwall', kind: 'beast', name: 'Shore crab', data: () => import('./stormwall/crab.data.js'),
    plan: 'crab', P: { width: 0.09 }, ground: 'stone', focus: [0, 0.03, 0.02], threads: 4, threadR: 0.008, names: { walk: 'Scuttle', run: 'Dash' },
    made: 'New (the Stormwall)', wild: 'Picking at the rock with its claws and feeding', calm: 'They come sideways in dozens across the shingle: one small spell each; mind the claws.', thanks: 'Raises both claws and clicks them twice',
  },
  {
    key: 'cliffgoat', region: 'stormwall', kind: 'beast', name: 'Cliff goat', data: () => import('./stormwall/cliffgoat.data.js'),
    plan: 'quad5', P: { height: 0.72, stride: 0.9, walkF: 4.2, runF: 9, flex: 0.5, bound: true, attack: 'butt', thanks: 'bow', wild: 'browse', legLen: 0.35 }, ground: 'stone', focus: [0, 0.7, 0.4], threadR: 0.004,
    made: 'Recolour of the feral goat (Harvest Downs\' body, a long cream coat, black horns and hooves)', wild: 'Reaching up for the thrift on a ledge', calm: 'It butts from above on the cliff road: keep off the edge, then calm it.', thanks: 'Bows, its front knees folding',
  },
  {
    key: 'horncliff', region: 'stormwall', kind: 'beast', great: true, name: 'Horncliff, the great ram', data: () => import('./stormwall/horncliff.data.js'), scale: 3.4,
    plan: 'quad5', P: { height: 0.72, stride: 0.8, walkF: 2.6, runF: 6, flex: 0.4, bound: true, attack: 'butt', thanks: 'kneel', wild: 'graze', legLen: 0.35 }, ground: 'stone', focus: [0, 0.75, 0.45], threads: 12, threadR: 0.0024, glowCol: '#ffe2a8',
    made: 'New (the Stormwall), from the goat body: heavier, short-coated, old and grizzled, lichen on him, horns that curl three times', wild: 'Standing on his ledge, grazing the thrift', calm: 'The great beast: he rears and butts, and the cliff shakes. Never hurt: dodge, hold him, calm him. Freed, he is Io\'s spirit: he charges and knocks the Gnaw off their feet.', thanks: 'Kneels on his forelegs and lowers his great horns',
  },
  {
    key: 'snarls_storm', region: 'stormwall', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Snarls (fishing net, cork float)', build: G5.buildSnarls5, things: ['net', 'cork'], thingScale: [0.9, 2.3], size: 0.36, moves: ['idle', 'walk', 'run', 'attack', 'flinch', 'cutloose'], ground: 'stone',
    made: 'The shared snarl round baked things from the coves: a bundle of old net, a cork float on its rope', calm: 'One cut each; the net slumps on the rock, the cork rolls into a pool.',
  },
  {
    key: 'anchorhusk', region: 'stormwall', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], name: 'Anchor husk', build: G5.buildAnchorHusk, moves: ['idle', 'walk', 'run', 'attack', 'drag', 'flinch', 'cutloose'], ground: 'stone', view: { dist: 8, y: 1.3, fixed: true }, names: { attack: 'Swing' },
    made: 'New: a rusted fisherman\'s anchor and its chain (both baked), dragged up the cliff road on four legs of thread', calm: 'It swings its anchor like a hammer and drags itself at the witches. Cut the four legs of thread, unweave the knot round the shank: it falls on its side, only an anchor.',
  },
  {
    key: 'wrecklight', region: 'stormwall', kind: 'gnaw', lookNames: ['The Gnaw', 'Cut loose'], great: true, name: 'The Wrecklight', build: G5.buildWrecklight, birds: 12, moves: ['idle', 'walk', 'run', 'attack', 'sweep', 'flinch', 'cutloose'], ground: 'stone', view: { dist: 24, y: 3.6, fixed: true }, names: { walk: 'Turn', run: 'Turn fast', attack: 'Lash the beam' },
    made: 'New: the lighthouse\'s great lens (baked from 2.2 million triangles) on a tower of threads, a violet beam turning; the seabirds wheel into it (a light copy of the gull, 12 times, as one batch)', calm: 'The great Gnaw of the Stormwall, at the top of the lighthouse. The beam sweeps; every seabird flies into it (calm them in the air). Cut the tower\'s threads, unweave the knot round the light, banish it. Cut loose, the light turns gold and goes out, the lens settles in its frame, and the birds scatter.',
  },
];
CATALOG.push(...C5); for (const e of C5) byKey[e.key] = e;
