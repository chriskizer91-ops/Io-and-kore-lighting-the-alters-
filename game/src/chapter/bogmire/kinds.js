// Bogmire Fen's creatures in the game (docs/lore/3-places.md 3; the models: game/src/creatures2/, the catalog's
// Bogmire rows): how each beast moves and fights (the shape of KINDS in ../beasts.js), and the small Gnaw (the shape of
// SMALL in ../gnaw.js). Chapter III is levels 9 to 13: the fen has been dark twice as long as the Mere, so its beasts
// carry more of the curse and hit a little harder than Mirrormere's.
// ground: 'land' stays out of the water, 'shore' wades into the shallows, 'water' only in the channels, 'fly' hovers.
export const KINDS = {
  bittern: { name: 'bittern', R: 0.26, L: 0.42, top: 0.78, walk: 1.2, run: 5.8, sight: 28, fov: 2.4, reach: 2.3, windup: 0.42, dash: 11, dashT: 0.3, dmg: 13, curse: 66, ground: 'shore' },
  toad: { name: 'fen toad', R: 0.3, L: 0.5, top: 0.3, walk: 0.9, run: 6.2, sight: 22, fov: 2.6, reach: 4.2, windup: 0.5, dash: 7, dashT: 0.25, dmg: 13, curse: 70, ground: 'land' },
  eel: { name: 'eel', R: 0.12, L: 1.0, top: 0.05, walk: 1.4, run: 6.5, sight: 16, fov: 3.2, reach: 3.6, windup: 0.45, dash: 11, dashT: 0.35, dmg: 11, curse: 46, ground: 'water' },
  marshlantern: { name: 'marsh lantern', R: 0.2, L: 0.3, top: 0.1, walk: 2.6, run: 7.2, sight: 28, fov: 3.6, reach: 5, windup: 0.4, dash: 12, dashT: 0.45, dmg: 8, curse: 30, ground: 'fly' },
  vole: { name: 'water vole', R: 0.07, L: 0.15, top: 0.09, walk: 1.2, run: 6, sight: 18, fov: 3, reach: 1.5, windup: 0.3, dash: 9, dashT: 0.25, dmg: 6, curse: 20, ground: 'land' },
  bogcap: { name: 'bogcap', R: 0.35, L: 0.5, top: 1.1, walk: 1.4, run: 5.6, sight: 24, fov: 2.4, reach: 2.3, windup: 0.5, dash: 10, dashT: 0.35, dmg: 13, curse: 80, ground: 'land' },
  oldgulp: { name: 'Old Gulp, the fen toad', great: true, R: 2.4, L: 5.0, top: 2.8, walk: 0.9, run: 3.6, sight: 52, fov: 3.0, reach: 9.5, windup: 0.95, dash: 6.5, dashT: 0.5, dmg: 24, curse: 900, ground: 'land', leash: 20,
    freedLine: 'Old Gulp blinks, slow as a sunrise. His lure glows gold.' },
};
// the small Gnaw of the fen: snarls wearing the drowned town's dead lamps and lamp-hooks (they wait in the dead lamps
// by the poles), and pole-walkers (a whole lamp-pole on three stilts of threads, stilting across the black water)
export const SMALL = {
  snarls_fen: { name: 'Snarls', hp: 34, sight: 24, run: 6.5, walk: 1.6, reach: 1.8, dmg: 11, radius: 1.0, top: 0.6 },
  polewalker: { name: 'Pole-walker', hp: 120, sight: 38, run: 4.4, walk: 1.5, reach: 3.4, dmg: 17, radius: 1.6, top: 4.2, wade: 0.35 },
};
export const BEAST_TEXT = {
  bittern: 'Bitterns stand among the reeds with their bills to the sky, still as a reed themselves. Cursed, they strike like a heron: calm them between strikes. Calmed, a slow bow with the wings half open.',
  toad: 'Fen toads the size of a dog. The tongue reaches far: step aside, then calm it, and the snarl is coughed up. Calmed, a slow blink and a croak.',
  eel: 'Eels weave between the drowned stilts, hard to see in black water. One or two spells. Calmed, an eel coils once round itself and nudges a witch\'s foot.',
  marshlantern: 'Marsh lanterns: pale moths that glow, settling on the dead lamp-poles. Cursed, they swirl round the witches; one small spell each.',
  vole: 'Water voles wash their faces on the peat banks. One small spell is enough: it squeaks, and the snarl pops out of it.',
  bogcap: 'Bogcaps, the fen\'s own glowcaps, hop between the tussocks. Cursed, they butt with their caps. Calmed, a bow and a wave.',
  oldgulp: 'Old Gulp, a fen toad the size of a cottage, moss and reeds on his back and a little lantern-lure over his brow. He sits in the dark heart catching moths. Freed, his tongue will snatch a Gnaw for Io, shake the threads out of it and spit it back.',
};
