// The signs carved on the three standing stones of the Still Mere, in pairs: each sign and its reflection in the lake
// (the water flips them top to bottom). The rite: turn the stones until their reflections spell the star on the dais.
// Each sign is a few strokes in a 100 x 100 box (y down), used for the panel (SVG) and for carving and painting the stones.
export const SIGNS = {
  newmoon: { name: 'the new moon', flip: 'oldmoon', d: 'M22 38 Q50 92 78 38 Q50 66 22 38 Z' },               // a cup
  oldmoon: { name: 'the old moon', flip: 'newmoon', d: 'M22 62 Q50 8 78 62 Q50 34 22 62 Z' },                 // a cap
  dawn: { name: 'the sun rising', flip: 'dusk', d: 'M14 70 L86 70 M28 70 A22 22 0 0 1 72 70 M50 40 L50 26 M30 48 L22 38 M70 48 L78 38' },
  dusk: { name: 'the sun setting', flip: 'dawn', d: 'M14 30 L86 30 M28 30 A22 22 0 0 0 72 30 M50 60 L50 74 M30 52 L22 62 M70 52 L78 62' },
  risen: { name: 'a star risen', flip: 'fallen', d: 'M50 14 L59 42 L88 42 L64 58 L73 86 L50 68 L27 86 L36 58 L12 42 L41 42 Z' },
  fallen: { name: 'a star fallen', flip: 'risen', d: 'M50 86 L59 58 L88 58 L64 42 L73 14 L50 32 L27 14 L36 42 L12 58 L41 58 Z' },
};
// the four faces of each stone (front first, then turning right), and what the dais shows for each stone
export const STONES = [['dusk', 'newmoon', 'dawn', 'risen'], ['oldmoon', 'fallen', 'newmoon', 'dusk'], ['risen', 'dawn', 'fallen', 'oldmoon']];
export const DAIS = ['dusk', 'oldmoon', 'risen'];        // the reflections must read this: so the stones show dawn, newmoon, fallen
export const START = [0, 0, 0];
export const solvedBy = faces => faces.every((f, i) => SIGNS[STONES[i][f]].flip === DAIS[i]);
export function svg(key, o = {}) {
  const s = SIGNS[key], fill = s.d.includes('Z') ? (o.fill || 'currentColor') : 'none';
  return `<svg viewBox="0 0 100 100" width="${o.size || 56}" height="${o.size || 56}" style="${o.style || ''}"><path d="${s.d}" fill="${fill}" stroke="${o.stroke || 'currentColor'}" stroke-width="${o.w || 6}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
// draw a sign into a 2D canvas context (for the stones' painted faces): at (x, y), size px
export function drawSign(g, key, x, y, size, o = {}) {
  const p = new Path2D(SIGNS[key].d); g.save(); g.translate(x, y); g.scale(size / 100, size / 100);
  g.lineWidth = o.w || 7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = o.stroke || '#fff'; g.fillStyle = o.fill || o.stroke || '#fff';
  if (SIGNS[key].d.includes('Z')) g.fill(p); g.stroke(p); g.restore();
}
