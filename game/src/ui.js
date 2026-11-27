// Mini map, full map and the Grimoire (all the lore of the Moonwood).
import { SIZE, HALF, WL, SPAWN, LAKE } from './world.js';

const $ = s => document.querySelector(s);
const N = 256;

export class MapUI {
  constructor(world, get) {
    this.world = world; this.get = get; // get() -> { player, ally, camYaw, spires, altars, wraiths, star }
    this.base = document.createElement('canvas'); this.base.width = this.base.height = N;
    this.mini = $('#mini'); this.mctx = this.mini.getContext('2d');
    this.big = $('#bigmap'); this.bctx = this.big.getContext('2d');
    this.refresh();
  }
  // paint the land once (again whenever the curse retreats)
  refresh() {
    const W = this.world, x = this.base.getContext('2d'), img = x.createImageData(N, N), d = img.data;
    const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const wx = -HALF + (i + 0.5) / N * SIZE, wz = HALF - (j + 0.5) / N * SIZE; // north (+z) is up
      const h = W.h(wx, wz), e = 4;
      const shade = Math.max(0.55, Math.min(1.25, 1 + (W.h(wx - e, wz + e) - W.h(wx + e, wz - e)) * 0.06));
      let c;
      if (h < WL - 0.2) c = mix([24, 52, 78], [40, 84, 110], Math.min(1, (WL - h) / 6) < 0.5 ? 1 : 0.4);
      else {
        const forest = W.b(wx, wz, 1), rock = W.b(wx, wz, 3), flow = W.b(wx, wz, 2);
        c = [92, 132, 70];
        c = mix(c, [150, 120, 190], flow * 0.5);
        c = mix(c, [36, 68, 50], forest * 0.85);
        c = mix(c, [112, 104, 128], rock);
        if (h > 60) c = mix(c, [150, 144, 168], Math.min(1, (h - 60) / 80));
      }
      c = c.map(v => v * shade);
      const cu = W.curse(wx, wz);
      if (cu > 0.05) c = mix(c, [70, 16, 92], Math.min(0.75, cu * 0.8));
      const k = (j * N + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }
  toPx(wx, wz, scale) { return [(wx + HALF) / SIZE * N * scale, (HALF - wz) / SIZE * N * scale]; }
  markers(ctx, scale, labels, iconK = 1) {
    const g = this.get(), t = performance.now() / 1000;
    const dot = (wx, wz, r, fill, stroke) => { const [x, y] = this.toPx(wx, wz, scale); ctx.beginPath(); ctx.arc(x, y, r * iconK, 0, 7); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.lineWidth = 1.5 * iconK; ctx.strokeStyle = stroke; ctx.stroke(); } return [x, y]; };
    const label = (x, y, s) => { if (!labels) return; ctx.font = `600 ${12 * iconK}px "Cormorant Garamond",Georgia,serif`; ctx.fillStyle = '#f4e9ff'; ctx.strokeStyle = 'rgba(10,4,16,.85)'; ctx.lineWidth = 3; ctx.textAlign = 'center'; ctx.strokeText(s, x, y - 9 * iconK); ctx.fillText(s, x, y - 9 * iconK); };
    // the Rift and the Hollow Star
    if (g.star.phase < 3) { const [x, y] = this.toPx(0, 0, scale); ctx.beginPath(); ctx.arc(x, y, 6 * iconK + Math.sin(t * 2) * iconK, 0, 7); ctx.strokeStyle = g.star.phase === 2 ? '#ffd890' : '#d060ff'; ctx.lineWidth = 2 * iconK; ctx.stroke(); label(x, y - 2 * iconK, 'The Hollow Star'); }
    for (const m of g.marks || []) { const [x, y] = dot(m.x, m.z, 2.6, '#a8d8ff', '#101828'); label(x, y, m.name); }
    for (const a of g.altars) { const [x, y] = dot(a.x, a.z, 3.2, a.kindled ? '#ffc870' : '#6a5a78', '#1a0e22'); label(x, y, a.name.replace(' Altar', '')); }
    for (const s of g.spires) {
      const [x, y] = this.toPx(s.x, s.z, scale), r = 5 * iconK;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.7, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.7, y); ctx.closePath();
      ctx.fillStyle = s.cleansed ? '#ffe2a0' : '#b040ff'; ctx.fill(); ctx.strokeStyle = '#140818'; ctx.lineWidth = 1.5; ctx.stroke(); label(x, y - 2 * iconK, s.name);
    }
    for (const w of g.wraiths) if (w.state === 'fight' || w.state === 'rising') dot(w.pos.x, w.pos.z, 4 + Math.sin(t * 6), '#ff3a8a', '#200010');
    dot(g.ally.pos.x, g.ally.pos.z, 2.6, g.ally.kind === 'io' ? '#ffb070' : '#ff8ae0', '#140818');
  }
  drawMini() {
    const g = this.get(), c = this.mctx, S = this.mini.width, scale = 4.2; // 1600 m -> 1075 px: about 190 m across the dial
    c.clearRect(0, 0, S, S);
    c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, 7); c.clip();
    c.fillStyle = '#120a1a'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(-g.camYaw);
    const [px, py] = this.toPx(g.player.pos.x, g.player.pos.z, scale);
    c.translate(-px, -py);
    c.imageSmoothingEnabled = true; c.drawImage(this.base, 0, 0, N * scale, N * scale);
    this.markers(c, scale, false, 1);
    c.restore();
    // the witch at the centre, always pointing the way the camera looks
    c.save(); c.translate(S / 2, S / 2);
    c.beginPath(); c.moveTo(0, -8); c.lineTo(5.5, 6); c.lineTo(0, 3); c.lineTo(-5.5, 6); c.closePath();
    c.fillStyle = g.player.kind === 'io' ? '#ffd890' : '#ffa0ec'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 1.5; c.stroke();
    c.restore();
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1.5, 0, 7); c.strokeStyle = 'rgba(240,201,122,.7)'; c.lineWidth = 2; c.stroke();
    // north tick
    c.save(); c.translate(S / 2, S / 2); c.rotate(-g.camYaw); c.fillStyle = '#f0c97a'; c.font = '700 11px Georgia,serif'; c.textAlign = 'center'; c.fillText('N', 0, -S / 2 + 12); c.restore();
  }
  drawBig() {
    const g = this.get(), c = this.bctx, S = this.big.width, scale = S / N;
    c.clearRect(0, 0, S, S); c.imageSmoothingEnabled = true; c.drawImage(this.base, 0, 0, S, S);
    this.markers(c, scale, true, S / 520 * 1.4);
    const [px, py] = this.toPx(g.player.pos.x, g.player.pos.z, scale), k = S / 520 * 1.6;
    c.save(); c.translate(px, py); c.rotate(g.camYaw);
    c.beginPath(); c.moveTo(0, -9 * k); c.lineTo(6 * k, 7 * k); c.lineTo(0, 3 * k); c.lineTo(-6 * k, 7 * k); c.closePath();
    c.fillStyle = g.player.kind === 'io' ? '#ffd890' : '#ffa0ec'; c.fill(); c.strokeStyle = '#140818'; c.lineWidth = 2; c.stroke(); c.restore();
  }
}

// ------------------------------------------------------------------ the Grimoire
// Lore follows Chris's settled world (Thareia, Aethermoor, Auros, the sky names, the coven) from
// Coven of the Moon Faire; the Moonwood, the Hollow Star, the Spires and the Wraiths are this game's own.
export const GRIMOIRE = [
  { id: 'world', title: 'The World', entries: [
    { name: 'Thareia', text: 'Our world is Thareia, and Aethermoor is one of its continents. Between the worlds lies the aether: not empty space but a sea you could drown in sweetly, for breathing it puts you into a blissful sleep.' },
    { name: 'Auros, the moon', text: 'Auros goes round Thareia once every five hundred years. Its people, the Aurosi, are the wealthiest of anyone, for Auros holds more aether crystal than any other place known.' },
    { name: 'The sky', text: 'Two suns light Thareia: the Cresset, big and gold, and the Taper, small and blue-white, circling it. Folk still just say "the sun". Far off burns the red star, the Vigil. From the suns outward wheel Brasa the Fire-Eater, Saffren the Outrider, then Thareia with Auros, then Pavane the Hoop-Dancer and Glaswen the Straggler.' },
    { name: 'The Amberwake', text: 'A band of free crystal drifts across the night. Captains call it the Drift. Lamplighters say the Taper spilled it carrying fire out to light the Vigil. Aether crystal is the same amber stone as an airship\'s sunstone, and starlight charges it.' },
  ] },
  { id: 'coven', title: 'The Coven', entries: [
    { name: 'Four witches', text: 'The coven is four witches who work together: Io the Herbal Witch, Kore the Jester, Europa the Fox and Callisto the Ranger. Callisto is the moment, Io is healing, Europa is chaos and the fabric of reality, and Kore is the duality of life and death, and infinity. Strongest magic first: Kore, Europa, Io, Callisto.' },
    { name: 'Io, the Herbal Witch', text: 'The red horned hat, the herbs, strong heals, and summons with a paladin\'s energy. Io\'s magic is asked for, never owned: plants answer because she tends them, and old powers answer because she keeps her vows. She holds on to things. Home, letters, the people she loves.' },
    { name: 'Kore, the Jester', text: 'The strongest of them. She has been below and walked back out laughing. She sees how every story ends, and as a licensed fool she is the one who may say true things. She had never had anything she could not bear to lose, until Io. Kore lets go.' },
    { name: 'Io and Kore', text: 'Very close friends, not sisters. Where Io holds on, Kore lets go, and between the two of them most things can be mended.' },
  ] },
  { id: 'moonwood', title: 'The Moonwood', entries: [
    { name: 'The valley', text: 'A walled valley of meadow, glowcap glades and old forest, ringed by mountains you can climb if your legs and your glide are good. A lake lies to the north-west, ringed with lantern willows.' },
    { name: 'The Hollow Star', text: 'Something fell from between the stars into the middle of the Moonwood and left a rift. It is a star that has forgotten it was one: a single eye, a shell of shards, tentacles in the ground. Its forgetting leaks out as the curse.' },
    { name: 'The curse', text: 'Where the curse lies, grass goes black-violet with burning tips, trees grow thorns instead of leaves, and veins of magenta light run under the soil. When it lifts, the land heals in a rolling wave.' },
    { name: 'The Spires', text: 'Three twisted obelisks, the Ember, the Hollow and the Tide, pin the curse to the land and seal the Star\'s shell. Each is guarded. Unbind all three and the Star must open its eye.' },
    { name: 'Blight Wraiths', text: 'The corruption itself, given a body: a tall shape of night with magenta veins, a crown of black crystal and too many eyes. One rises to guard each Spire and shields it while it stands. Small spells barely touch a Wraith. The witches\' great rituals banish them.' },
  ] },
  { id: 'creatures', title: 'Creatures', entries: [
    { key: 'stag', name: 'Rot-Stag', text: 'A great stag whose antlers carry the forest. Cursed, it charges anything that moves. Freed, it grazes the meadows and will come to stand by a witch who is still.' },
    { key: 'hound', name: 'Thornhound', text: 'Fast, pack-minded and thorned along the spine. Cursed hounds hunt in threes. A freed one wags hard enough to shake its whole body.' },
    { key: 'stoat', name: 'Wickstoat', text: 'A long, low, quick-eyed stoat that lives in the hedgerows. Cursed, it lunges from the grass.' },
    { key: 'cap', name: 'Glowcap', text: 'A little walking mushroom of the glowcap glades. It waddles, it glows, and when the curse is on it, it charges with surprising spite.' },
    { key: 'moth', name: 'Gloam Moth', text: 'A pale luna moth the size of a cloak. Cursed, its wings bruise violet and it swoops at the witches\' heads. Freed, it drifts like moonlight.' },
  ] },
  { id: 'spells', title: 'Spells', entries: [
    { name: 'Starbolt (Io)', text: 'A homing mote of rose-gold light that unweaves a little of a curse wherever it lands.' },
    { name: 'Moonwell (Io)', text: 'Io plants her feet and a ring of moonlight bursts out around her, unweaving every curse close by.' },
    { name: 'Jest Sparks (Kore)', text: 'Three bright sparks thrown at once, each finding its own mark.' },
    { name: 'Mirth Mirage (Kore)', text: 'Kore leaves a laughing double of confetti behind and dashes away. Cursed things chase the double, and it unweaves them a little while they do.' },
    { name: 'Sealed Fate (Kore\'s great ritual)', text: 'Eyes closed, she draws the seal over her palm. The ground under her becomes the night sky. A new moon the size of a coin is lit between her hands and lifted in thin rings. She throws the seal and a black hole falls on her foe, drinking it in with spiralling purple dust.' },
    { name: 'Lunara\'s Answer (Io\'s great ritual)', text: 'Io prays inside a circle of blooming herbs and moonlit runes. A column of moonlight opens from the sky and Lunara, the moth goddess, comes down through it to circle over the witches, mend them, and lance the foe with moonlight.' },
    { name: 'Moonleap', text: 'Jump, then jump again in the air, and the witch leaps toward the moon, a dozen times her own height. Hold jump and she glides down slowly while you steer; let go and she drops about three times faster; dash to swoop. One leap each time her feet touch the ground.' },
  ] },
  { id: 'altars', title: 'Altars', entries: [
    { name: 'Moon Circle Altar', text: 'A stone table inside a ring of rune stones near where the witches enter the valley. A runner shows the phases of the moon.' },
    { name: 'Rootcradle Altar', text: 'A mossy mound held in great roots by the lake, hung with a brass crescent and little glowing bottles. A nest with three eggs sits on it.' },
    { name: 'Hollow Stump Altar', text: 'A great stump in the east forest. A galaxy glows in its hollow, and an open spellbook lies on it, its writing still lit.' },
    { name: 'Glowcap Altar', text: 'A giant flat mushroom under bigger ones in the west, with potion bottles and an iron cauldron full of stars.' },
    { name: 'Thornroot Altar', text: 'A stepped stone cairn in the north-east under an arch of thorny briars with pale roses, with crescent-and-star banners.' },
    { name: 'Borrowed Flame Altar', text: 'A dressed stone table at the north edge of the valley with a gabled triptych behind it. The skull rests on a gilt pedestal under a sunburst, and three little oath-lamps burn before it.' },
    { name: 'Briar Bell Altar', text: 'A pointed stone arch in the south-west, wrapped in briars and pale roses, with a starry chapel wall painted inside. Three bronze bells hang from its beam, and once the altar is kindled they begin to swing.' },
    { name: 'Glasswater Altar', text: 'A celadon basin on the west shore of the lake. Its water holds a galaxy, a shell-spouted ewer stands beside it, and a great luna moth is painted on the round board behind.' },
    { name: "Weaver's Altar", text: 'A walnut loom on a stone table near where the witches enter. Four coloured silks cross from its heddle to their bobbins, and the tapestry shows a hand reaching for a star.' },
    { name: 'Star Orrery Altar', text: 'An armillary sphere on a geared stone base in the north, with a star chart standing behind. Kindle it and its rings begin to turn around a heart of galaxy.' },
    { name: 'Alderroot Altar', text: 'A living stump in the far south-west under an arch of boughs in leaf. A spring, three glowing grafts and a dry bud sit on the cut, before a painting of the tree of life.' },
    { name: 'Your own altars', text: 'Press B, or Build at the top right, to raise one of your three altars a few steps ahead of you. The workshop opens around that spot and the rest of the valley rests while you build. Build again near it to change it, or anywhere else to move it there.' },
    { name: 'Kindling', text: 'Cast any spell at a dark altar to kindle it. A kindled altar restores the witches\' light while they rest by it, and it is where they wake if the curse overwhelms them.' },
  ] },
];

export class Grimoire {
  constructor(found) {
    this.found = found; this.cur = GRIMOIRE[0].id;
    const nav = $('#gNav');
    nav.innerHTML = GRIMOIRE.map(ch => `<button data-ch="${ch.id}">${ch.title}</button>`).join('');
    nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.show(b.dataset.ch); });
  }
  show(id = this.cur) {
    this.cur = id;
    for (const b of document.querySelectorAll('#gNav button')) b.classList.toggle('on', b.dataset.ch === id);
    const ch = GRIMOIRE.find(c => c.id === id);
    $('#gPage').innerHTML = `<h3>${ch.title}</h3>` + ch.entries.map(e => {
      const seen = !e.key || this.found.has(e.key);
      return `<article class="${seen ? '' : 'faint'}"><h4>${e.name}${e.key && seen ? ` <span class="seal">${e.seal || 'freed'}</span>` : ''}</h4><p>${e.text}</p>${seen ? '' : `<p class="note">${e.note || 'Not yet freed. Unbind one to mark it here.'}</p>`}</article>`;
    }).join('');
    $('#gPage').scrollTop = 0;
  }
}
