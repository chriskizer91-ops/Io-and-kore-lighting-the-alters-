// The mini map and the full map for a region, in the style of the valley's (game/src/ui.js, which is built for the
// valley's 2 km square). The full map has two pages: the region itself (its border in gold, the wall shaded), and all
// of Aethermoor with the eleven places and where the witches are now.
import { WL } from '../world.js';
import WORLD from './aethermoor-small.js';

const $ = s => document.querySelector(s);
const N = 320;                                    // the region's painted map, pixels across

export class RegionMap {
  constructor(world, get) {
    this.W = world; this.get = get;               // get() -> { player, ally, camYaw }
    this.mini = $('#mini'); this.mctx = this.mini.getContext('2d');
    this.big = $('#bigmap'); this.bctx = this.big.getContext('2d');
    this.page = 'here';
    this.world = new Image(); this.world.src = WORLD.img; this.world.onload = () => { if (!$('#mapView').classList.contains('gone')) this.drawBig(); };
    this.paint();
  }
  // the region from above, painted once: north (+z) is up
  paint() {
    const W = this.W, S = W.SIZE, H0 = W.HALF;
    this.base = document.createElement('canvas'); this.base.width = this.base.height = N;
    const x = this.base.getContext('2d'), img = x.createImageData(N, N), d = img.data;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const wx = -H0 + (i + 0.5) / N * S, wz = H0 - (j + 0.5) / N * S, h = W.h(wx, wz), e = 6;
      const shade = Math.max(0.5, Math.min(1.3, 1 + (W.h(wx - e, wz + e) - W.h(wx + e, wz - e)) * 0.035));
      let c;
      if (h < WL - 0.2 && W.b2(wx, wz, 2) > 0.5) c = mix([40, 84, 112], [20, 46, 74], Math.min(1, (WL - h) / 8));
      else if (W.sea && h < W.seaLevel) c = [20, 40, 70];
      else {
        const forest = W.b(wx, wz, 1), rock = W.b(wx, wz, 3), flow = W.b(wx, wz, 2), wet = W.b2(wx, wz, 0);
        c = [92, 132, 70];
        c = mix(c, [150, 120, 190], flow * 0.5);
        c = mix(c, [36, 68, 50], forest * 0.85);
        c = mix(c, [112, 104, 128], rock);
        c = mix(c, [60, 54, 44], wet * 0.4);
        if (W.place && W.place.mapColour) c = W.place.mapColour(W, wx, wz, c);   // (lands8) a place's own ground (snow, red rock, sand, glass)
        c = c.map(v => v * shade);
      }
      if (W.wallDist(wx, wz) < 0) c = c.map(v => v * 0.45);   // past the wall: dimmed
      const k = (j * N + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // the border, in gold
    x.beginPath(); W.D.border.forEach(([bx, bz], n) => { const [px, py] = this.toPx(bx, bz, 1); n ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath();
    x.strokeStyle = 'rgba(255,217,138,.85)'; x.lineWidth = 1.6; x.stroke();
  }
  toPx(wx, wz, scale) { const W = this.W; return [(wx + W.HALF) / W.SIZE * N * scale, (W.HALF - wz) / W.SIZE * N * scale]; }
  arrow(c, x, y, rot, k, kind) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.moveTo(0, -9 * k); c.lineTo(6 * k, 7 * k); c.lineTo(0, 3 * k); c.lineTo(-6 * k, 7 * k); c.closePath();
    c.fillStyle = kind === 'io' ? '#ffd890' : '#ffa0ec'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 1.5; c.stroke(); c.restore();
  }
  drawMini() {
    const g = this.get(), c = this.mctx, S = this.mini.width, scale = 0.5376 * this.W.SIZE / N; // the valley's dial: about 0.54 px a metre
    c.clearRect(0, 0, S, S);
    c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, 7); c.clip();
    c.fillStyle = '#120a1a'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(-g.camYaw);
    const [px, py] = this.toPx(g.player.pos.x, g.player.pos.z, scale); c.translate(-px, -py);
    c.imageSmoothingEnabled = true; c.drawImage(this.base, 0, 0, N * scale, N * scale);
    const [ax, ay] = this.toPx(g.ally.pos.x, g.ally.pos.z, scale);
    c.beginPath(); c.arc(ax, ay, 2.6, 0, 7); c.fillStyle = g.ally.kind === 'io' ? '#ffb070' : '#ff8ae0'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 1.5; c.stroke();
    c.restore();
    this.arrow(c, S / 2, S / 2, 0, 0.9, g.player.kind);
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1.5, 0, 7); c.strokeStyle = 'rgba(240,201,122,.7)'; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(S / 2, S / 2); c.rotate(-g.camYaw); c.fillStyle = '#f0c97a'; c.font = '700 11px Georgia,serif'; c.textAlign = 'center'; c.fillText('N', 0, -S / 2 + 12); c.restore();
  }
  show(page) {
    if (page) this.page = page;
    $('#mapTitle').textContent = this.page === 'here' ? `Map of ${this.W.name}` : 'Aethermoor';
    for (const b of document.querySelectorAll('[data-page]')) b.classList.toggle('on', b.dataset.page === this.page);
    this.drawBig();
  }
  drawBig() {
    const g = this.get(), c = this.bctx, S = this.big.width;
    c.clearRect(0, 0, S, S); c.imageSmoothingEnabled = true;
    const lbl = (x, y, s, k, col = '#f4e9ff') => { c.font = `600 ${13 * k}px "Cormorant Garamond",Georgia,serif`; c.textAlign = 'center'; c.lineWidth = 3.5 * k; c.strokeStyle = 'rgba(10,4,16,.85)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
    const k = S / 520 * 1.4;
    if (this.page === 'here') {
      const scale = S / N; c.drawImage(this.base, 0, 0, S, S);
      const [ax, ay] = this.toPx(g.ally.pos.x, g.ally.pos.z, scale);
      c.beginPath(); c.arc(ax, ay, 3 * k, 0, 7); c.fillStyle = g.ally.kind === 'io' ? '#ffb070' : '#ff8ae0'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 2; c.stroke();
      const [sx, sy] = this.toPx(this.W.SPAWN.x, this.W.SPAWN.z, scale); lbl(sx, sy + 16 * k, 'Start', k * 0.9, '#cfe6ff');
      const [px, py] = this.toPx(g.player.pos.x, g.player.pos.z, scale); this.arrow(c, px, py, g.camYaw, k * 1.1, g.player.kind);
      c.fillStyle = 'rgba(240,201,122,.9)'; c.font = `700 ${12 * k}px Georgia,serif`; c.textAlign = 'center'; c.fillText('N', S / 2, 16 * k);
      // a scale bar: 500 m
      const L = 500 / this.W.SIZE * S; c.fillStyle = 'rgba(244,233,255,.9)'; c.fillRect(14 * k, S - 14 * k, L, 3 * k); lbl(14 * k + L / 2, S - 20 * k, '500 m', k * 0.85);
      return;
    }
    // all of Aethermoor: the picture is 3:2, so it sits in the middle of the square
    const iw = S, ih = S * WORLD.h / WORLD.w, oy = (S - ih) / 2, sx = iw / WORLD.aw, sy = ih / WORLD.ah;
    c.fillStyle = '#0c1c34'; c.fillRect(0, 0, S, S);
    if (this.world.complete) c.drawImage(this.world, 0, oy, iw, ih);
    const P = ([ax, ay]) => [ax * sx, oy + ay * sy];
    for (const [n, B] of Object.entries(WORLD.borders)) {
      c.beginPath(); B.forEach((p, i) => { const [x, y] = P(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath();
      c.strokeStyle = +n === this.W.D.n ? 'rgba(255,217,138,.95)' : 'rgba(207,230,255,.7)'; c.lineWidth = 2 * k * 0.7; c.stroke();
    }
    for (const p of WORLD.places) {
      const [x, y] = P(p.at), here = p.n === this.W.D.n;
      c.beginPath(); c.arc(x, y, (here ? 5 : 3.6) * k * 0.8, 0, 7); c.fillStyle = here ? '#ffd98a' : '#cfc2dd'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 1.5; c.stroke();
      lbl(x, y - 8 * k * 0.8, `${p.n} ${p.name}`, k * 0.62, here ? '#ffe7b0' : '#f4e9ff');
    }
    // the witches, from the region's centre on the atlas (1 atlas pixel = 10 m; +z is north, up the map)
    const A = this.W.D.atlas.centre, [px, py] = P([A[0] + g.player.pos.x / 10, A[1] - g.player.pos.z / 10]);
    this.arrow(c, px, py, g.camYaw, k * 0.7, g.player.kind);
  }
}
