// The Heartwood's own beasts and small Gnaw for the shared chapter parts (chapter/beasts.js, chapter/gnaw.js), in the
// same shape as their tables, so each place's numbers stay its own. The models are the creatures session's
// (game/src/creatures2/, catalog.js 'heartwood'); the deer on the deer session's new body.
export const BEASTS = {
  deerhind: { name: 'red deer', R: 0.45, L: 1.0, top: 1.6, walk: 1.8, run: 8.5, sight: 36, fov: 2.2, reach: 3.0, windup: 0.55, dash: 13, dashT: 0.45, dmg: 15, curse: 75, ground: 'land' },
  deerstag: { name: 'red deer stag', R: 0.55, L: 1.2, top: 2.6, walk: 1.7, run: 8.8, sight: 38, fov: 2.2, reach: 3.4, windup: 0.65, dash: 15, dashT: 0.5, dmg: 22, curse: 110, ground: 'land' },
  owl: { name: 'tawny owl', R: 0.18, L: 0.3, top: 0.4, walk: 2.5, run: 9, sight: 30, fov: 3.4, reach: 4.5, windup: 0.45, dash: 14, dashT: 0.45, dmg: 9, curse: 40, ground: 'fly' },
  badger: { name: 'badger', R: 0.3, L: 0.7, top: 0.4, walk: 1.3, run: 6, sight: 22, fov: 2.4, reach: 2.0, windup: 0.5, dash: 10, dashT: 0.35, dmg: 11, curse: 70, ground: 'land' },
  oldbadger: { name: 'old grey badger', R: 0.9, L: 2.2, top: 1.2, walk: 1.0, run: 4.6, sight: 28, fov: 2.4, reach: 3.6, windup: 0.75, dash: 9, dashT: 0.45, dmg: 22, curse: 320, ground: 'land',
    freedLine: 'The old grey badger is itself again. It nods slowly, and lets you pass under the ruin it dug.' },
  boar: { name: 'wild boar', R: 0.45, L: 1.0, top: 0.95, walk: 1.5, run: 8.5, sight: 30, fov: 2.2, reach: 3.0, windup: 0.6, dash: 15, dashT: 0.5, dmg: 16, curse: 85, ground: 'land' },
  marten: { name: 'pine marten', R: 0.15, L: 0.45, top: 0.35, walk: 2, run: 10, sight: 24, fov: 2.6, reach: 2.0, windup: 0.3, dash: 13, dashT: 0.3, dmg: 8, curse: 45, ground: 'land' },
  sapwight: { name: 'Sapwight', R: 0.5, L: 0.6, top: 2.1, walk: 1.1, run: 4.5, sight: 24, fov: 2.4, reach: 3.2, windup: 0.7, dash: 8, dashT: 0.45, dmg: 14, curse: 130, ground: 'land' },
  elderhart: { name: 'the Elder Hart', great: true, R: 1.7, L: 3.6, top: 10, walk: 1.5, run: 6, sight: 60, fov: 3.0, reach: 7, windup: 0.9, dash: 16, dashT: 0.8, dmg: 26, curse: 900, ground: 'land', leash: 30,
    freedLine: 'The Elder Hart is itself again. It kneels, and the birds come back to the grove in its antlers.' },
};
export const SMALL = {
  // snarls in the chapel's handbells and candlesticks; Rotwardens, armour from the town walls with nobody
  // in it (blades cut the threads that walk it; small spells only scratch it; it hides behind its bark when hurt)
  snarls_heart: { name: 'Snarls', hp: 28, sight: 24, run: 6.5, walk: 1.6, reach: 1.8, dmg: 10, radius: 1.0, top: 0.6 },
  rotwarden: { name: 'Rotwarden', hp: 150, sight: 28, run: 4.2, walk: 1.3, reach: 2.8, dmg: 17, radius: 1.3, top: 1.8, spellK: 0.3, bladeK: 2.2, armour: true },
};
