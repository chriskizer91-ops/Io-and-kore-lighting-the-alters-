// The ruined town house's plan (the Heartwood's ruins, region 4; Coven's towns come back as ruins with strange light).
// Shared by its bake (kits/bake/pieces/ruinhouse.mjs, ruinroof.mjs) and the game (kits/ruins/glow.js puts the light in
// its windows), so the light always sits in the openings. Metres; the house's own frame: ground y = 0, front face
// toward -z, 8 m by 6 m outside, walls 0.6 m thick, eaves 5.4 m, the left gable (x = -4) rising to 8.6 m.
export const T = 0.3;                 // half the walls' thickness
export const EAVE = 5.4, APEX = 8.6;
// each wall: its centre line (`at`, `yaw`: the sections are built along x, then turned and moved), and its sections
// [x0, x1, bottom, top, breaks] (breaks: [x, y, slope along, slope across], flat breaks across the top)
export const WALLS = [
  { id: 'front', at: [0, 0, -2.7], yaw: 0, sections: [
    [-4.0, -2.75, -1.2, EAVE, [[-3.5, EAVE, 0.4, 0.05]]],
    [-2.75, -1.85, -1.2, 0.9, []],                                   // sill
    [-2.75, -1.85, 2.1, 3.4, []],                                    // between the windows
    [-2.75, -1.85, 4.4, EAVE, [[-2.2, EAVE, -0.3, 0.05]]],           // over the upper window
    [-1.85, -0.6, -1.2, 5.3, [[-1.0, 5.3, 0.55, -0.04]]],
    [-0.6, 0.6, 2.3, 5.0, [[0.1, 5.0, 0.75, 0.06], [-0.3, 5.0, -0.2, 0]]], // over the door
    [0.6, 1.85, -1.2, 4.3, [[1.2, 4.3, 0.9, -0.05]]],
    [1.85, 2.75, -1.2, 0.9, [[2.5, 0.9, 0.35, 0.05]]],
    [1.85, 2.75, 2.1, 2.9, [[2.2, 2.9, 0.8, 0.04]]],                 // a lintel stub
    [2.75, 4.0, -1.2, 3.1, [[3.3, 3.1, 0.85, -0.06], [2.9, 3.1, -0.3, 0]]],
  ] },
  { id: 'back', at: [0, 0, 2.7], yaw: 0, sections: [
    [-4.0, -1.2, -1.2, 2.5, [[-2.2, 2.5, 0.7, 0.05], [-3.5, 2.5, -0.2, 0]]],
    [-1.2, 4.0, -1.2, 1.2, [[0.4, 1.2, 0.35, -0.08], [2.6, 1.2, -0.3, 0.06]]],
  ] },
  // the gables run along z: built along x and turned a quarter (x -> world -z), so x0..x1 here are -z
  { id: 'gable', at: [-3.7, 0, 0], yaw: Math.PI / 2, sections: [
    [-3.0, -0.45, -1.2, APEX, [[0, APEX, -1.07, 0], [-2.0, 7.4, -0.15, 0.05]]],
    [-0.45, 0.45, -1.2, 4.6, []],                                     // under the gable window
    [-0.45, 0.45, 5.6, APEX, [[0, APEX, -1.07, 0], [0, APEX, 1.07, 0], [0.2, 7.9, 0.4, 0]]],
    [0.45, 3.0, -1.2, APEX, [[0, APEX, 1.07, 0], [1.0, 7.3, 0.6, -0.05]]],
  ] },
  { id: 'end', at: [3.7, 0, 0], yaw: Math.PI / 2, sections: [
    [-3.0, -0.5, -1.2, 3.6, [[-1.2, 3.6, 0.6, 0.05], [-2.4, 3.6, -0.25, 0]]],
    [-0.5, 0.4, -1.2, 0.9, []],
    [0.4, 3.0, -1.2, 2.4, [[1.4, 2.4, -0.5, 0.06], [2.3, 2.4, 0.4, 0]]],
  ] },
];
// the openings, for the light inside: centre (house frame), width, height, and the way the wall faces (its normal)
export const WINDOWS = [
  { c: [-2.3, 1.5, -2.7], w: 0.9, h: 1.2, n: [0, 0, -1] },
  { c: [-2.3, 3.9, -2.7], w: 0.9, h: 1.0, n: [0, 0, -1] },
  { c: [0, 1.15, -2.7], w: 1.2, h: 2.3, n: [0, 0, -1], door: true },
  { c: [2.3, 1.5, -2.7], w: 0.9, h: 1.2, n: [0, 0, -1] },
  { c: [-3.7, 5.1, 0], w: 0.9, h: 1.0, n: [-1, 0, 0] },
  { c: [3.7, 1.5, 0.05], w: 0.9, h: 1.2, n: [1, 0, 0] },
];
// where the roof's remains sit (kits/bake/pieces/ruinroof.mjs): over the gable end, from x = -4 to about x = 1
export const ROOF = { x0: -4.0, x1: 1.2, ridge: APEX - 0.2, eave: EAVE };
