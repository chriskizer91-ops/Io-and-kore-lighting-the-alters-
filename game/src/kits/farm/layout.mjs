// The great barn's plan (Harvest Downs, region 6): shared by its bake (kits/bake/pieces/barn.mjs) and the game (its
// solid walls, kits/farm/index.js; the strange light in its hayloft, kits/ruins/glow.js). Metres, the barn's own frame:
// ground y = 0, long sides along x (14 m), the front (-z) and back (+z) each with a great cart door in the middle,
// gables at x = -7 (whole, with the hayloft door high up) and x = +7 (broken). Flint walls 0.7 m thick.
export const T = 0.35;                // half the walls' thickness
export const EAVE = 4.4, APEX = 8.4, LEN = 14, WID = 8;
// [x0, x1, bottom, top, breaks] as in kits/ruins/layout.mjs (breaks: [x, y, slope along, slope across])
export const WALLS = [
  { id: 'front', at: [0, 0, -3.65], yaw: 0, sections: [
    [-7.0, -1.9, -1.0, EAVE, [[-2.6, EAVE, 0.25, 0.04]]],
    [-1.9, 1.9, 3.9, EAVE, [[0.6, EAVE, -0.4, 0.03]]],                 // over the cart door
    [1.9, 7.0, -1.0, 3.6, [[3.2, 3.6, 0.7, -0.05], [5.6, 3.6, -0.35, 0.04]]],
  ] },
  { id: 'back', at: [0, 0, 3.65], yaw: 0, sections: [
    [-7.0, -1.9, -1.0, EAVE, [[-5.2, EAVE, -0.2, 0.05]]],
    [-1.9, 1.9, 3.9, 4.2, [[-0.6, 4.2, 0.5, 0.05]]],
    [1.9, 7.0, -1.0, 2.2, [[2.8, 2.2, 0.45, 0.05], [5.0, 2.2, -0.5, 0.04]]],
  ] },
  // the gables, built along x and turned a quarter (x -> world -z)
  { id: 'west', at: [-6.65, 0, 0], yaw: Math.PI / 2, sections: [
    [-4.0, -0.7, -1.0, APEX, [[0, APEX, -1.1, 0], [-2.6, 6.6, -0.1, 0.04]]],
    [-0.7, 0.7, -1.0, 5.0, []],                                      // under the hayloft door
    [-0.7, 0.7, 6.9, APEX, [[0, APEX, -1.1, 0], [0, APEX, 1.1, 0]]],
    [0.7, 4.0, -1.0, APEX, [[0, APEX, 1.1, 0], [2.4, 6.9, 0.3, -0.05]]],
  ] },
  { id: 'east', at: [6.65, 0, 0], yaw: Math.PI / 2, sections: [
    [-4.0, -1.0, -1.0, 4.1, [[-2.2, 4.1, 0.6, 0.05]]],
    [-1.0, 4.0, -1.0, 2.6, [[0.6, 2.6, -0.4, 0.05], [2.6, 2.6, 0.5, 0]]],
  ] },
];
// openings for the light: the hayloft door high in the west gable (it burns violet there), and the cart doors' dark
export const LIGHTS = [
  { c: [-6.65, 5.95, 0], w: 1.3, h: 1.8, n: [-1, 0, 0], key: 1 },
  { c: [-6.25, 5.95, 0], w: 1.3, h: 1.8, n: [1, 0, 0], key: 1 },
];
