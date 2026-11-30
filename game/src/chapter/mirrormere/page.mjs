// The chapter page's own words on the game's page (game/src/index.html), put in by game/build.mjs at build time:
// its title, the start plate, and the map panel's two pages (this place and all of Aethermoor).
export function page(html) {
  const rep = (a, b) => { if (!html.includes(a)) throw new Error('chapter page: cannot find ' + a.slice(0, 60)); html = html.replace(a, b); };
  rep('<title>Io &amp; Kore: Eleven Altars</title>', '<title>Moonlight in the Mere · Io &amp; Kore: Eleven Altars</title>');
  rep('<h1>Io &amp; Kore<small>Eleven Altars</small></h1>', '<h1>Io &amp; Kore<small>Chapter II · Moonlight in the Mere</small></h1>');
  html = html.replace(/<p class="lore">[^<]*<\/p>/, '<p class="lore">Mirrormere: a round lake in a crater of pines, so still it was called the Mirror. Tonight it holds two moons, and one of them is not in the sky.</p>');
  rep('<h2>Map of the Moonwood</h2>', '<h2 id="mapTitle">Map of Mirrormere</h2>');
  html = html.replace(/<p class="hint">Gold diamonds are unbound Spires[^<]*<\/p>/, '<p class="hint">Gold dots are altars standing, dim ones still asleep; the big one is the great altar. Pale blue: the standing stones. Noi lands by the jetty.</p><div class="tabs"><button data-page="here" class="on">Mirrormere</button><button data-page="world">Aethermoor</button></div>');
  rep('</style>', '.tabs{display:flex;gap:8px;justify-content:center;margin-top:10px}.tabs button{min-height:44px;padding:6px 16px;border-radius:22px;border:1px solid rgba(240,201,122,.45);background:rgba(42,18,54,.8);font-size:16px}.tabs button.on{background:rgba(240,201,122,.3);color:#fff3df}\n</style>');
  // on a phone held upright the story's lines sit high, clear of the thumb buttons (the hub may want this at home too)
  rep('</style>', '@media (pointer: coarse) and (orientation: portrait){#toast{bottom:auto;top:24vh}}</style>');
  html = html.replace(/<h1>Unbound<small>[^<]*<\/small><\/h1>/, '<h1>Mirrormere<small>The Mirror holds one moon again</small></h1>');
  return html;
}
