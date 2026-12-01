// places.js: the eleven places the airship flies between, in the story's order (docs/regions.md, docs/lore/), where
// each one's landing spot is, and which page each one is. One page per place keeps phones fast.
//
// Landing spots are in the place's own metres (as each page builds its land: the home valley x east, z south; a region
// cut by the regionkit x east, z north) with the way Noi's ship faces when she comes down (yaw: 0 = bow to +z). The
// home valley's and Mirrormere's are set from the real land; the others are the lore's landing places, to be set when
// each place's chapter page exists (`land` says where, in words).
// `built`: the place has its page (play/<page>). Only those can be flown to; the rest show "Not yet" on the map. When a
// chapter page is made (game/build.mjs <place>), set its `page` to chapter-<place>.html and `built: true` here.

export const PLACES = [
  { id: 'home', n: 1, chapter: 'I', title: 'Curse of the Moonwood', name: 'Home Isle', atlas: [420, 2732], page: 'eleven-altars.html', built: true,
    land: 'by the Moon Circle', spot: { x: 9.7, z: -525, yaw: 0 } },
  { id: 'mirrormere', n: 2, chapter: 'II', title: 'Moonlight in the Mere', name: 'Mirrormere', atlas: [1396, 2452], page: 'chapter-mirrormere.html', built: true,
    land: 'by the lodge jetty', spot: null /* set by the chapter from the land: game/src/chapter/mirrormere/sites.js */ },
  { id: 'bogmire', n: 3, chapter: 'III', title: 'Lamps of the Black Fen', name: 'Bogmire Fen', atlas: [1900, 2332], page: 'chapter-bogmire.html', built: true,
    land: 'on the peat island', spot: null /* set by the chapter from the land: game/src/chapter/bogmire/sites.js */ },
  { id: 'heartwood', n: 4, chapter: 'IV', title: 'The Tolling', name: 'The Heartwood', atlas: [1500, 1500], page: 'chapter-heartwood.html', built: true,
    land: 'at a green lake', spot: null /* set by the chapter from the land: game/src/chapter/heartwood/sites.js */ },
  { id: 'northwood', n: 5, chapter: 'V', title: 'Midnight', name: 'Northwood', atlas: [1180, 676], page: 'region-northwood.html', land: 'on the ridge where the trees stop' },
  { id: 'harvest', n: 6, chapter: 'VI', title: 'The Reaping', name: 'Harvest Downs', atlas: [1900, 244], page: 'region-harvest.html', land: 'in a fallow field' },
  { id: 'stormwall', n: 7, chapter: 'VII', title: 'Cliffs of the Wrecklight', name: 'The Stormwall', atlas: [4300, 1750], page: 'region-stormwall.html', land: 'on the causeway at low tide' },
  { id: 'frostcrown', n: 8, chapter: 'VIII', title: 'Crown of Frost', name: 'Frostcrown Peaks', atlas: [3532, 796], page: 'region-frostcrown.html', land: 'below the snow line' },
  { id: 'redmesas', n: 9, chapter: 'IX', title: 'The Third Sun', name: 'Red Mesas', atlas: [3916, 1492], page: 'region-redmesas.html', land: 'on a mesa top' },
  { id: 'glass', n: 10, chapter: 'X', title: 'The Hourglass', name: 'Glass Desert', atlas: [3436, 2020], page: 'region-glass.html', land: "at the caravan town's ruin" },
  { id: 'heartisle', n: 11, chapter: 'XI', title: 'The Eleventh Altar', name: 'The Heartisle', atlas: [2356, 1252], page: 'region-heartisle.html', land: 'on the Heartisle, for the first time in his life' },
];
export const placeById = (id) => PLACES.find((p) => p.id === id) || null;

// Which places can be chosen: every place already reached, and the next one in the story. The next one opens when the
// furthest place reached has had its great altar lit (travel.lit) when the game asks for that (needLit: true). Until the
// hub wires the great altars, the next place is always open.
export function choosable(travel, o = {}) {
  const reached = new Set(travel.reached || ['home']);
  let furthest = 0; PLACES.forEach((p, i) => { if (reached.has(p.id)) furthest = Math.max(furthest, i); });
  // the next one: the earliest place in the story not yet reached whose page is built (a place still being made is
  // passed over until its page exists, and offered again then: chapter4, so the Heartwood opens before Bogmire's page)
  const next = PLACES.find(p => !reached.has(p.id) && p.built);
  const lit = new Set(travel.lit || []), nextOpen = !o.needLit || lit.has(PLACES[furthest].id);
  return PLACES.filter((p, i) => (reached.has(p.id) || (p === next && nextOpen)) && p.built).map((p) => p.id);
}

// What Noi says (his lines are from docs/lore/6-grey-hat.md; never more than two at a time)
export const LINES = {
  first: ['Only lit thing for forty miles. Had to see.', 'You two did that? All of it?'],
  aboard: ['Climb aboard. Mind the stone, it bites when it\'s cold.'],
  again: ['Wind\'s fair. Where to?', 'Ready when you are.'],
  wait: ['I\'ll be here.', 'Take your time. She\'s not going anywhere without you.'],
  litAltar: ['Stones took a charge just now. Felt her lift.', 'Higher than last week. I\'ll take it.'],
  arrive: {
    home: ['Home ground. Smells like rain.'],
    mirrormere: ['That lake\'s got one moon too many. I\'d not look at it long.'],
    bogmire: ['I don\'t fly low over a fen at night. Not for anyone.'],
    heartwood: ['Trees that size shouldn\'t be. Bell\'s been going since we crossed the ridge.'],
    northwood: ['That\'s the Vigil. Old saying: keep it. Never knew what it meant.'],
    harvest: ['Corn smells like my grandmother\'s.'],
    stormwall: ['Causeway\'s dry. I want us gone before the tide turns.'],
    frostcrown: ['Can\'t take her into that. I\'ll be here. Every lamp lit, so you can find your way down.'],
    glass: ['My father\'s charts. Eleven marks, eleven lights.', 'Thought it was a captain\'s joke.'],
    heartisle: ['Never landed there. Never been let.', 'Let\'s see if it lets us now.'],
  },
};
