// Where the lesser altars stand in the home valley: eight spots, flat and dry, away from the eleven little altars, the
// Spires and the observatory, spread out so one is always a short walk away (each about 450 to 550 m from the next).
// Found from the game's own land by tools/tests/altars/find_sites.py. rot turns each one's front to the valley's middle.
// The valley holds about 800 XP, so the witches build about four altars here: eight leaves room to choose.
export const HOME_SITES = [
  { id: 'home-lesser-1', kind: 'lesser', x: -48, z: -464, rot: 0.103 },  // near where they start, by the Moon Circle
  { id: 'home-lesser-2', kind: 'lesser', x: 128, z: 624, rot: -2.939 },
  { id: 'home-lesser-3', kind: 'lesser', x: -608, z: 192, rot: 1.877 },
  { id: 'home-lesser-4', kind: 'lesser', x: 624, z: -16, rot: -1.545 },
  { id: 'home-lesser-5', kind: 'lesser', x: 0, z: 80, rot: 3.142 },     // low, near the water: the hub may move it
  { id: 'home-lesser-6', kind: 'lesser', x: -544, z: -320, rot: 1.039 },
  { id: 'home-lesser-7', kind: 'lesser', x: 432, z: -464, rot: -0.75 },
  { id: 'home-lesser-8', kind: 'lesser', x: -320, z: 544, rot: 2.61 },
];
// The Home Isle's great altar belongs on the Starfall Observatory (docs/assets.md: its star floor rising as a dais
// with an arch). The observatory is built in landmarks.js (the hub's), so this is where it goes, for the hub to fit.
export const HOME_GREAT = { id: 'great-home', kind: 'great', x: 512, z: 92, rot: 5.85 - Math.PI, note: 'on the Starfall Observatory: fit to its floor' };
