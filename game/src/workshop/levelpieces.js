// The pieces a level-up lays on an altar. The rules (src/rules/data/altar-pieces.json) count only the KIND of piece
// (a candle, a jar, a little blade ...); here each kind has the piece that shows it in the home valley. Eight are new
// (the finer candle, the crescent knife, the thorn crown, the bundle of bones, the brass crescent, the star charm,
// the herb bundle and the flower crown); the rest are the workshop's own pieces. Later regions swap the looks
// (docs/lore/4-things-to-find.md, "Altar pieces, by kind"), never the kinds.
import { KIT } from '../altars.js';
import { REGION_LOOKS } from '../props/altar-looks/looks.js';
import { lathe, ell, tube, V3 } from '../kit.js';

const { THREE, crescent, star5, wire, candle, flower, briar, bough, mix, n3, sst, GOLD, IRON, BRASS, WAX, LEAF } = KIT;
const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, abs } = Math;
const brass = (lo = '#6a4214', hi = BRASS) => v => mix(lo, hi, 0.55 + 0.35 * sin(v.y * 90 + v.x * 40));

// the finer candle: a tall lilac drip candle on an iron dish, wax pooled round its foot (Chris's art)
function tallCandle(A) {
  A.add(lathe([[0.001, 0], [0.07, 0.004], [0.11, 0.018], [0.115, 0.03], [0.1, 0.027], [0.001, 0.015]], 20), IRON, 0);
  candle(A, 0, 0.015, 0, 0.46, 0.05, WAX.lilac, { smoke: 2.2, drips: 12 });
  candle(A, 0.075, 0.015, 0.03, 0.16, 0.026, WAX.lilac, { drips: 5 });
}
// Io's little crescent knife, laid on the stone: a moon-curved blade, a wrapped grip, a brass pommel
function crescentKnife(A) {
  const blade = crescent(0.09, 0.006, 0.002); blade.rotateZ(-0.35);
  A.add(blade, v => [mix('#8a8ea0', '#eef0f8', 0.5 + 0.5 * sin(v.x * 60)), -0.3], 0, [0.02, 0.009, 0], [-PI / 2, 0, 0]);
  A.add(tube([V3(-0.07, 0.012, 0.03), V3(-0.12, 0.012, 0.05), V3(-0.17, 0.012, 0.065)], u => 0.011 * (1 - 0.15 * u), 12, 8), v => mix('#3a1a14', '#7a3a24', 0.5 + 0.5 * sin(v.x * 300)), 0);
  A.add(new THREE.TorusGeometry(0.012, 0.004, 6, 14), brass(), -0.3, [-0.068, 0.012, 0.03], [0, 1.2, 0]);
  A.add(new THREE.IcosahedronGeometry(0.014, 1), brass(), -0.3, [-0.177, 0.012, 0.068]);
}
// a crown of briar: thorns and two pale roses
function thornCrown(A) {
  const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU * 1.08; pts.push(V3(cos(a) * 0.11, 0.025 + 0.015 * sin(a * 3), sin(a) * 0.11)); }
  briar(A, pts, 0.008, 3, 4);
  const p2 = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU + 0.7; p2.push(V3(cos(a) * 0.1, 0.015 + 0.02 * sin(a * 2 + 1), sin(a) * 0.1)); }
  bough(A, p2, 0.005, 9, 30, 5, { pal: ['#2e3a22', '#5a6a3a', '#8a9a5a'] });
}
// long-dead little bones, crossed and tied with red thread (never from a beast the witches freed)
function bones(A) {
  const bone = (L, r) => lathe([[0.001, -L / 2 - r * 0.6], [r * 1.5, -L / 2 - r * 0.3], [r * 1.7, -L / 2 + r], [r, -L / 2 + r * 3], [r * 0.85, 0], [r, L / 2 - r * 3], [r * 1.7, L / 2 - r], [r * 1.5, L / 2 + r * 0.3], [0.001, L / 2 + r * 0.6]], 10);
  const col = v => mix('#b8a890', '#f2e8d8', 0.55 + 0.4 * n3(v.x * 70, v.y * 70, v.z * 70));
  A.add(bone(0.2, 0.011), col, 0, [0, 0.014, 0], [PI / 2, 0, 0.5]);
  A.add(bone(0.17, 0.009), col, 0, [0, 0.03, 0], [PI / 2, 0, -0.6]);
  A.add(bone(0.12, 0.008), col, 0, [0.03, 0.012, 0.04], [PI / 2, 0, 1.4]);
  for (let k = 0; k < 3; k++) A.add(new THREE.TorusGeometry(0.016, 0.0028, 5, 14), '#a8182c', 0.08, [0, 0.022, 0], [PI / 2 + k * 0.25, 0, k * 0.5]);
}
// a brass crescent standing in a little foot, a bead hanging from its tip
function brassCrescent(A) {
  A.add(lathe([[0.001, 0], [0.045, 0], [0.048, 0.008], [0.025, 0.016], [0.012, 0.03], [0.001, 0.03]], 18), brass(), -0.2);
  A.add(crescent(0.085, 0.012, 0.003), brass(), -0.55, [0, 0.11, 0], [0, 0, 0.35]);
  A.add(wire([V3(0.04, 0.17, 0), V3(0.045, 0.13, 0)], 0.0012, '#d8aa4a', -0.2, 3, 3), null);
  A.add(new THREE.IcosahedronGeometry(0.008, 1), '#b8e8ff', 0.6, [0.045, 0.125, 0]);
}
// the finer charm: a ten-pointed gold star in a ring, on a slim stand
function starCharm(A) {
  A.add(lathe([[0.001, 0], [0.05, 0], [0.054, 0.01], [0.03, 0.018], [0.01, 0.03], [0.008, 0.16], [0.001, 0.16]], 18), brass(), -0.2);
  A.add(new THREE.TorusGeometry(0.075, 0.006, 6, 48), brass(), -0.4, [0, 0.24, 0]);
  A.add(star5(0.065, 0.01, 10, 0.45), brass('#7a5010', '#ffd27a'), -1.0, [0, 0.24, 0]);
}
// lilac sprigs tied with twine, lying on their side
function herbBundle(A) {
  const R = A.R;
  for (let k = 0; k < 7; k++) {
    const a = (k - 3) * 0.08, L = 0.2 + R() * 0.06, p0 = V3(-0.08, 0.012, (k - 3) * 0.006), p1 = V3(-0.08 + cos(a) * L, 0.016 + R() * 0.01, sin(a) * L);
    A.add(wire([p0, p0.clone().lerp(p1, 0.5).add(V3(0, 0.006, 0)), p1], 0.0022, '#4a6a34', 0, 6, 3), null);
    for (let i = 0; i < 9; i++) { const u = 0.55 + i / 9 * 0.45, p = p0.clone().lerp(p1, u); A.add(new THREE.OctahedronGeometry(0.008 + 0.004 * R(), 0), ['#c9a6e8', '#b48ed8', '#e2ccf4'][i % 3], 0.12, [p.x, p.y + 0.004 * R(), p.z + (R() - 0.5) * 0.02], [R() * 3, R() * 3, 0], [1, 0.6, 1]); }
  }
  for (let k = 0; k < 2; k++) A.add(new THREE.TorusGeometry(0.016, 0.0025, 5, 14), '#b89a64', 0, [-0.035 + k * 0.012, 0.016, 0], [0, PI / 2, 0]);
}
// a woven ring of stems set with small flowers
function flowerCrown(A) {
  const pts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU * 1.05; pts.push(V3(cos(a) * 0.1, 0.012 + 0.006 * sin(a * 5), sin(a) * 0.1)); }
  bough(A, pts, 0.006, 3, 40, 5, { pal: ['#2e4a22', '#4a6a34', '#7a9a5a'] });
  for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; flower(A, cos(a) * 0.1, 0.015, sin(a) * 0.1, 0.004, { col: k % 3 ? '#efe6f6' : '#c9a6e8', s: 1.15, tilt: 0.25 }); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2, m = V3(cos(a) * 0.1, 0.014, sin(a) * 0.1), e = V3(cos(a + 0.25) * 0.13, 0.016, sin(a + 0.25) * 0.13);
    A.soup.quad(m, V3((m.x + e.x) / 2 + 0.01, m.y, (m.z + e.z) / 2), e, V3((m.x + e.x) / 2 - 0.01, m.y, (m.z + e.z) / 2), mix(LEAF[0], LEAF[1], k / 8)); }
}

export const LEVEL_PIECES = [
  { id: 'tallcandle', cat: 'lights', name: 'Tall drip candle', build: tallCandle },
  { id: 'crescentknife', cat: 'charms', name: 'Little crescent knife', build: crescentKnife },
  { id: 'thorncrown', cat: 'plants', name: 'Thorn crown', build: thornCrown },
  { id: 'bones', cat: 'hearts', name: 'Bundle of bones', build: bones },
  { id: 'brasscrescent', cat: 'charms', name: 'Brass crescent', build: brassCrescent },
  { id: 'starcharm', cat: 'charms', name: 'Ten-pointed star charm', build: starCharm },
  { id: 'herbbundle', cat: 'plants', name: 'Lilac herb bundle', build: herbBundle },
  { id: 'flowercrown', cat: 'plants', name: 'Flower crown', build: flowerCrown },
];

// which piece shows each kind in the home valley, and the options it starts with
export const KIND_PIECE = {
  candle: { id: 'candle', opts: { height: 'short', wax: 'lilac', smoke: 'off', dish: 'brass' } },
  tallCandle: { id: 'tallcandle' },
  jar: { id: 'bottle', opts: { color: 'violet', size: 'medium' } },
  vessel: { id: 'bottles' },
  blade: { id: 'crescentknife' }, thorn: { id: 'thorncrown' },
  crystal: { id: 'crystal', opts: { color: 'amethyst', size: 'small' } }, galaxyJar: { id: 'jar', opts: { size: 'small' } },
  bone: { id: 'bones' }, skull: { id: 'skull', opts: { size: 'small' } },
  moonCharm: { id: 'brasscrescent' }, starCharm: { id: 'starcharm' },
  herb: { id: 'herbbundle' }, flower: { id: 'flowercrown' },
};
export const PIECE_KIND = Object.fromEntries(Object.entries(KIND_PIECE).map(([k, v]) => [v.id, k]));
// each place's look for a kind counts as that kind (the first kind wins where one look shows two)
for (const m of Object.values(REGION_LOOKS)) for (const [k, id] of Object.entries(m)) if (!PIECE_KIND[id]) PIECE_KIND[id] = k;
