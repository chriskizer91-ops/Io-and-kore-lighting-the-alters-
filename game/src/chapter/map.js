// A chapter's mini map and full map: the regionkit's RegionMap (this place, and all of Aethermoor), with the chapter's
// own marks on it: the altars (raised and lit in gold, sleeping ones dim), the great altar, the rite, the landing, the
// witches' own altars, and the places found. The same calls main.js makes on the valley's map: drawMini, drawBig, refresh.
import { RegionMap } from '../regions/map.js';

export class ChapterMap extends RegionMap {
  // get() -> { player, ally, camYaw, built, rests }; marks() -> [{ x, z, kind: 'altar' | 'great' | 'rite' | 'landing' | 'place' | 'goal', lit, name }]
  constructor(world, get, marks) {
    super(world, get); this.marks = marks;
    for (const b of document.querySelectorAll('[data-page]')) b.addEventListener('click', () => this.show(b.dataset.page));
  }
  refresh() { }
  drawBig() {
    const t = document.querySelector('#mapTitle'); if (t) t.textContent = this.page === 'here' ? `Map of ${this.W.name}` : 'Aethermoor';
    for (const b of document.querySelectorAll('[data-page]')) b.classList.toggle('on', b.dataset.page === this.page);
    super.drawBig();
    if (this.page !== 'here') return;
    const c = this.bctx, S = this.big.width, k = S / 520 * 1.4, scale = S / 320, g = this.get();
    const dot = (x, z, r, fill, ring = '#140818') => { const [px, py] = this.toPx(x, z, scale); c.beginPath(); c.arc(px, py, r * k, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = ring; c.lineWidth = 1.5; c.stroke(); return [px, py]; };
    const lbl = (px, py, s, col = '#f4e9ff') => { c.font = `600 ${11 * k}px "Cormorant Garamond",Georgia,serif`; c.textAlign = 'center'; c.lineWidth = 3 * k; c.strokeStyle = 'rgba(10,4,16,.85)'; c.strokeText(s, px, py); c.fillStyle = col; c.fillText(s, px, py); };
    for (const m of this.marks()) {
      if (m.kind === 'altar') dot(m.x, m.z, m.lit ? 3.4 : 2.4, m.lit ? '#ffd98a' : 'rgba(207,194,221,.55)');
      else if (m.kind === 'great') { const [px, py] = dot(m.x, m.z, 5, m.lit ? '#ffd98a' : '#6a4a8a', m.lit ? '#fff4d8' : '#ff70f0'); lbl(px, py - 9 * k, m.lit ? 'Great altar' : 'Great altar (dark)', m.lit ? '#ffe7b0' : '#e8b8ff'); }
      else if (m.kind === 'rite') { const [px, py] = dot(m.x, m.z, 3.6, m.lit ? '#cfe6ff' : '#3a5a7a', '#cfe6ff'); lbl(px, py + 15 * k, m.name, '#cfe6ff'); }
      else if (m.kind === 'landing') { const [px, py] = dot(m.x, m.z, 3.6, '#f0c97a', '#fff'); lbl(px, py + 15 * k, 'Noi', '#ffe7b0'); }
      else if (m.kind === 'place' && m.lit) { const [px, py] = dot(m.x, m.z, 2.2, '#bfe0c8'); lbl(px, py - 7 * k, m.name, '#dff0e4'); }
    }
    for (const b of (g.built || [])) dot(b.x, b.z, 3, '#ff8ad6', '#fff');
    // the witches again, on top
    const [px, py] = this.toPx(g.player.pos.x, g.player.pos.z, scale); this.arrow(c, px, py, g.camYaw, k * 1.1, g.player.kind);
  }
}
