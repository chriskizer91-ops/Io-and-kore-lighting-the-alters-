// Source model for the Gnaw's thread: a three-ply twisted yarn, every ply made of fine fibres
// (about 1.3 million triangles over one repeat). Baked into a small repeating normal map (common/threadtile.js)
// that every thread tube in the game wears.
import { B, loft } from './model.js';
const { sin, cos, PI, max, abs, pow } = Math;

export function make() {
  const r = 0.01, L = 0.04; // one repeat: 1 cm radius, 4 cm long (scaled to every thread's own size at run time)
  const twist = 2; // ply turns per repeat (whole numbers keep it seamless)
  return {
    name: 'Gnaw thread (repeat)', atlas: [128, 256], pad: 0, fullChart: true, hiTris: 1.3e6, edge: 0.004, cavK: 0.4,
    bones: [B('root', null, [0, 0, 0])],
    parts: [loft({
      name: 'yarn', path: [[0, 0, 0], [0, 0, L * 0.5], [0, 0, L]], rad: r, bind: 'root', lo: [16, 8],
      detail: c => {
        const th = c.u * 2 * PI, v = c.v;
        const ply = cos(3 * (th - 2 * PI * twist * v)); // three plies wound round each other
        const groove = pow(max(0, ply * 0.5 + 0.5), 0.7);
        const fib = sin(48 * (th + 2 * PI * 9 * v)) * 0.5 + sin(77 * (th + 2 * PI * 14 * v) + 1.3) * 0.3; // fibres, twisted the other way
        const fuzz = sin(th * 113 + v * 2 * PI * 31) * sin(th * 59 - v * 2 * PI * 17);
        return r * (0.22 * groove - 0.11 + 0.035 * fib * groove + 0.015 * fuzz);
      },
      paint: () => [0.5, 0.5, 0.5], veins: false,
    })],
  };
}
