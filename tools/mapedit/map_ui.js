// Io and Kore's map of Aethermoor: the page's own controls, replacing Coven's "where Io is" demo.
// It draws the eleven places on the land (the real borders of those cut so far), their names, the airship's route between them,
// and a pin where the witches are. Everything here reads the map only through its public handle (WorldMap / map.P).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // the eleven places, in the story's order (docs/regions.md, docs/lore/2-chapters.md): atlas pixels (1 = 10 m).
  // size: across, in atlas pixels, for a place not yet cut from the map (drawn faint); a cut place draws its real border.
  const REGIONS = [
    { id: 'home', n: 1, name: 'Home Isle', at: [420, 2732], land: "Io and Kore's valley, in an island's heart" },
    { id: 'mirrormere', n: 2, name: 'Mirrormere', at: [1396, 2452], land: 'A lake among the pines' },
    { id: 'bogmire', n: 3, name: 'Bogmire Fen', at: [1900, 2332], land: 'Reed fen and black water' },
    { id: 'heartwood', n: 4, name: 'The Heartwood', at: [1500, 1500], land: "Old forest, small lakes, Coven's towns in ruins" },
    { id: 'northwood', n: 5, name: 'Northwood', at: [1180, 676], land: 'Deep pine forest', size: 150 },
    { id: 'harvest', n: 6, name: 'Harvest Downs', at: [1900, 244], land: 'Ruined farms and patchwork fields', size: 250 },
    { id: 'stormwall', n: 7, name: 'The Stormwall', at: [4300, 1750], land: 'High sea cliffs on the east coast', size: 200 },
    { id: 'frostcrown', n: 8, name: 'Frostcrown Peaks', at: [3532, 796], land: 'Snowfields high in the peaks', size: 300 },
    { id: 'redmesas', n: 9, name: 'Red Mesas', at: [3916, 1492], land: 'Red flat-topped rock and canyons', size: 250 },
    { id: 'glass', n: 10, name: 'Glass Desert', at: [3436, 2020], land: 'Open desert, where the entities come through', size: 400 },
    { id: 'heartisle', n: 11, name: 'The Heartisle', at: [2356, 1252], land: 'The central island and its ruined castle', size: 200 },
  ];
  // the real borders of the places cut so far (tools/regionkit/out/<id>.border.json, borderAtlas)
  const BORDERS = {"mirrormere":[[1430.0,2603.2],[1450.0,2592.8],[1478.0,2587.2],[1494.0,2579.2],[1519.1,2554.0],[1519.9,2534.0],[1516.1,2522.0],[1516.1,2502.0],[1520.8,2490.0],[1539.1,2470.0],[1540.1,2454.0],[1543.9,2442.0],[1543.9,2394.0],[1542.0,2389.3],[1538.0,2388.2],[1518.0,2399.2],[1510.0,2399.1],[1498.0,2387.6],[1491.1,2370.0],[1482.0,2360.9],[1470.0,2360.1],[1458.0,2363.9],[1442.0,2364.1],[1414.0,2371.9],[1386.0,2372.9],[1370.0,2391.1],[1350.0,2391.3],[1330.0,2403.2],[1322.0,2404.8],[1290.0,2420.8],[1250.0,2451.2],[1232.4,2458.0],[1228.9,2462.0],[1224.8,2474.0],[1224.9,2482.0],[1228.0,2486.0],[1274.0,2531.2],[1302.0,2540.8],[1330.0,2567.2],[1338.0,2571.2],[1354.0,2572.8],[1370.0,2580.8],[1378.0,2588.4],[1384.8,2602.0],[1390.0,2607.1],[1414.0,2607.2]],"bogmire":[[1930.0,2504.8],[1946.0,2503.2],[1970.0,2495.2],[1986.0,2487.2],[2011.6,2470.0],[2036.0,2446.0],[2055.2,2418.0],[2063.2,2402.0],[2060.1,2378.0],[2067.2,2362.0],[2067.6,2354.0],[2054.0,2359.2],[2046.0,2359.2],[2036.4,2354.0],[2018.0,2336.8],[2002.0,2328.8],[1990.0,2328.1],[1978.0,2331.9],[1968.4,2330.0],[1964.9,2326.0],[1962.7,2306.0],[1948.0,2294.0],[1940.9,2282.0],[1940.9,2278.0],[1947.2,2266.0],[1947.2,2258.0],[1943.2,2250.0],[1932.8,2238.0],[1927.2,2226.0],[1906.0,2200.9],[1890.0,2196.1],[1882.0,2196.9],[1850.0,2223.2],[1842.0,2227.1],[1830.0,2224.9],[1826.0,2227.2],[1810.0,2228.9],[1798.0,2239.1],[1786.0,2239.2],[1774.0,2232.9],[1770.0,2233.0],[1748.0,2254.0],[1740.8,2266.0],[1740.9,2278.0],[1747.9,2290.0],[1747.1,2298.0],[1730.0,2312.4],[1728.1,2318.0],[1728.9,2358.0],[1734.0,2363.1],[1750.0,2364.9],[1755.1,2370.0],[1755.1,2378.0],[1742.0,2388.5],[1741.0,2394.0],[1755.2,2414.0],[1756.9,2430.0],[1768.0,2446.0],[1792.4,2470.0],[1818.0,2487.2],[1834.0,2495.2],[1858.0,2503.2],[1874.0,2504.8],[1882.0,2507.9],[1926.0,2507.2]],"heartwood":[[1550.0,1607.2],[1562.0,1599.6],[1563.9,1594.0],[1564.8,1562.0],[1571.2,1546.0],[1576.8,1514.0],[1584.8,1498.0],[1598.0,1484.8],[1606.0,1480.8],[1626.0,1479.1],[1631.1,1474.0],[1632.8,1458.0],[1643.2,1438.0],[1643.9,1418.0],[1635.2,1402.0],[1622.0,1384.9],[1594.0,1383.9],[1582.0,1380.1],[1526.0,1380.8],[1494.0,1392.8],[1446.0,1420.8],[1434.0,1432.4],[1428.8,1442.0],[1428.1,1458.0],[1434.0,1479.6],[1438.0,1483.1],[1458.0,1484.8],[1474.0,1492.8],[1483.1,1502.0],[1483.1,1514.0],[1470.0,1524.4],[1464.9,1534.0],[1471.2,1554.0],[1472.8,1574.0],[1480.8,1590.0],[1502.0,1611.1],[1518.0,1615.1]]};
  const APO = 97; // the crest's distance from the middle, in atlas pixels
  const test = /[?&]test/.test(location.search);
  const asked = (location.search.match(/[?&]detail=(phone|laptop)/) || [])[1];
  const big = Math.min(screen.width, screen.height) >= 700 && window.matchMedia('(pointer: fine)').matches;
  const detail = asked || (big ? 'laptop' : 'phone');
  const at0 = (location.search.match(/[?&]at=([a-z]+)/) || [])[1];
  let here = REGIONS.find((r) => r.id === at0) || REGIONS[0]; // where the witches are
  let look = here;                                              // the region the chip names
  const map = WorldMap.create($('map'), { art: window.MAP_ART, detail, open: [1, 2, 3, 4] });

  function showChip() { $('chip-place').textContent = look.name; $('chip-zone').textContent = 'Place ' + look.n + ' of 11 · ' + look.land; }
  const flyTo = (r, dist) => { look = r; showChip(); return map.flyTo(r.at[0], r.at[1], dist || 900, undefined, 0, 0.8); };

  // ---- drawn on the land: the outlines, the route, and the labels ----
  function decorate() {
    const T = window.THREE, { scene, camera } = map.P, AW = WorldMap.AW, AH = WorldMap.AH;
    const ground = (ax, ay) => Math.max(0, map.heightAt(ax, ay));
    const P3 = (ax, ay, lift) => new T.Vector3(ax - AW / 2, ground(ax, ay) + lift, ay - AH / 2);
    const gold = new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: T.DoubleSide }); // drawn over the trees, so every border reads
    const goldHome = new T.MeshBasicMaterial({ color: 0xc9b6ff, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: T.DoubleSide });
    // each region's edge: a ribbon 50 m wide lying on the ground, following the land's rise and fall
    const faint = new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false, side: T.DoubleSide });
    for (const r of REGIONS) {
      let pts = [];
      if (BORDERS[r.id]) {   // the real border, filled in every 2 atlas pixels so the ribbon follows the ground
        const B = BORDERS[r.id];
        for (let i = 0; i < B.length; i++) { const [x0, y0] = B[i], [x1, y1] = B[(i + 1) % B.length], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2));
          for (let s = 0; s < n; s++) { const t = s / n; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } }
      } else {
        const apo = r.size ? r.size / 2 : APO, rv = apo / Math.cos(Math.PI / 10);
        for (let k = 0; k < 10; k++) {
          const a0 = Math.PI / 10 + k * Math.PI / 5, a1 = a0 + Math.PI / 5;
          const x0 = r.at[0] + rv * Math.cos(a0), y0 = r.at[1] + rv * Math.sin(a0), x1 = r.at[0] + rv * Math.cos(a1), y1 = r.at[1] + rv * Math.sin(a1);
          for (let s = 0; s < 16; s++) { const t = s / 16; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); }
        }
      }
      const pos = [], idx = [], W = 2.5;
      pts.forEach(([x, y], i) => {
        const [px, py] = pts[(i + pts.length - 1) % pts.length], [nx, ny] = pts[(i + 1) % pts.length], tx = nx - px, ty = ny - py, d = Math.hypot(tx, ty) || 1, ox = ty / d * W, oy = -tx / d * W;
        const a = P3(x - ox, y - oy, 2.5), b = P3(x + ox, y + oy, 2.5); pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        const j = (i + 1) % pts.length; idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2);
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, r === here ? goldHome : (BORDERS[r.id] || r.id === 'home') ? gold : faint); m.renderOrder = 5; scene.add(m);
    }
    // the airship's route: a dashed line high over the land, region to region in story order
    const route = [];
    for (let i = 0; i < REGIONS.length - 1; i++) {
      const a = REGIONS[i].at, b = REGIONS[i + 1].at, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s <= 40; s++) {
        const t = s / 40, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
        const lift = 60 + Math.sin(t * Math.PI) * Math.min(220, L * 0.12);
        const p = P3(x, y, 0); p.y = Math.max(p.y, 0) + lift; route.push(p);
      }
    }
    const rg = new T.BufferGeometry().setFromPoints(route);
    const line = new T.Line(rg, new T.LineDashedMaterial({ color: 0xffe2a6, dashSize: 18, gapSize: 12, transparent: true, opacity: 0.75 }));
    line.computeLineDistances(); scene.add(line);
    // the labels: a number and a name over each region, and the witches' pin
    const labels = document.createElement('div'); labels.className = 'ik-labels'; $('map').appendChild(labels);
    const tags = REGIONS.map((r) => {
      const d = document.createElement('div'); d.className = 'ik-tag' + (r === here ? ' here' : '');
      d.innerHTML = '<i>' + r.n + '</i><span>' + r.name + '</span>';
      d.addEventListener('click', () => flyTo(r)); labels.appendChild(d);
      return { r, d, pos: P3(r.at[0], r.at[1], 40) };
    });
    const pin = document.createElement('div'); pin.className = 'ik-pin'; pin.innerHTML = '<b>Io &amp; Kore</b><span></span>'; labels.appendChild(pin);
    const v = new T.Vector3();
    (function place() {
      const Wd = labels.clientWidth, Hd = labels.clientHeight, dist = map.view.dist;
      pin.querySelector('span').textContent = here.name;
      const pp = P3(here.at[0], here.at[1], 40); v.copy(pp).project(camera);
      const pinOn = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      pin.style.display = pinOn ? '' : 'none';
      if (pinOn) pin.style.transform = 'translate(' + ((v.x + 1) / 2 * Wd) + 'px,' + ((1 - v.y) / 2 * Hd) + 'px)';
      for (const t of tags) {
        v.copy(t.pos).project(camera);
        const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !(pinOn && t.r === here);
        t.d.style.display = on ? '' : 'none';
        if (on) { t.d.style.transform = 'translate(' + ((v.x + 1) / 2 * Wd) + 'px,' + ((1 - v.y) / 2 * Hd) + 'px)'; t.d.classList.toggle('far', dist > 4200); }
      }
      requestAnimationFrame(place);
    })();
  }

  map.ready.then(async () => {
    decorate();
    $('load').classList.add('gone'); setTimeout(() => { $('load').hidden = true; }, 700);
    showChip(); $('chip').hidden = false; $('find').hidden = false; $('move').hidden = false;
    if (test) { window.__map = map; window.__regions = REGIONS; window.__fly = (id, d) => flyTo(REGIONS.find((r) => r.id === id), d); window.__ready = true; return; }
    await new Promise((r) => setTimeout(r, 1300)); // a moment on the whole of Aethermoor, then down to the witches
    await flyTo(here, 1000);
    setTimeout(() => $('hint').classList.add('gone'), 3500);
  }).catch((e) => { $('loadmsg').textContent = 'Something went wrong: ' + e.message; });
  map.onTouch = () => $('hint').classList.add('gone');
  $('find').addEventListener('click', () => flyTo(here, 1000));
  // the list of regions
  const list = $('sheet-list');
  for (const r of REGIONS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'region'; b.dataset.id = r.id;
    b.innerHTML = '<i>' + r.n + '</i><span><b>' + r.name + '</b><small>' + r.land + '</small></span>';
    b.addEventListener('click', () => { $('sheet').hidden = true; flyTo(r); });
    list.appendChild(b);
  }
  $('move').addEventListener('click', () => {
    for (const b of list.querySelectorAll('.region')) b.classList.toggle('on', b.dataset.id === look.id);
    const n = map.numbers(); $('sheet-nums').textContent = (n.fps ? n.fps + ' frames a second' : 'frame rate: measuring…') + ' · ' + Math.round(n.triangles / 1000) + ',000 triangles drawn';
    $('sheet').hidden = false;
  });
  for (const d of ['phone', 'laptop']) { $('d-' + d).classList.toggle('on', d === detail); $('d-' + d).addEventListener('click', () => { if (d !== detail) location.search = '?detail=' + d + '&at=' + here.id; }); }

  // ---- travel (the airship slip): opened from the game with ?travel=1, the map is where the witches choose where Noi
  // flies them. Only places already reached, and the next in the story, can be chosen (the game sends them: open=...).
  // The saves travel after the # (the ticket) and are passed on untouched to the page of the place chosen.
  const TQ = new URLSearchParams(location.search);
  if (TQ.get('travel')) (function travel() {
    const PL = [  // the eleven places, in the story's order (game/src/airship/places.js)
      ['home', 'Home Isle', 420, 2732, 'eleven-altars.html'], ['mirrormere', 'Mirrormere', 1396, 2452], ['bogmire', 'Bogmire Fen', 1900, 2332],
      ['heartwood', 'The Heartwood', 1500, 1500], ['northwood', 'Northwood', 1180, 676], ['harvest', 'Harvest Downs', 1900, 244],
      ['stormwall', 'The Stormwall', 4300, 1750], ['frostcrown', 'Frostcrown Peaks', 3532, 796], ['redmesas', 'Red Mesas', 3916, 1492],
      ['glass', 'Glass Desert', 3436, 2020], ['heartisle', 'The Heartisle', 2356, 1252]].map(([id, name, x, y, page], i) => ({ id, n: i + 1, name, at: [x, y], page: page || 'region-' + id + '.html' }));
    const at = PL.find((p) => p.id === TQ.get('at')) || PL[0], open = (TQ.get('open') || at.id).split(','), ticket = location.hash;
    const pages = {}; for (const kv of (TQ.get('pages') || '').split(',')) { const i = kv.indexOf(':'); if (i > 0) pages[kv.slice(0, i)] = kv.slice(i + 1); }
    const back = TQ.get('back') || '../play/eleven-altars.html';
    const pageOf = (p) => { const u = new URL(pages[p.id] || p.page, back); u.searchParams.set('arrive', p.id); u.searchParams.set('from', at.id); return u.href + ticket; };
    document.title = 'Io and Kore: where to?';
    const css = document.createElement('style'); css.textContent = `
      .tv{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9;width:min(440px,94vw);max-height:56vh;display:flex;flex-direction:column;
        background:rgba(14,12,34,.9);border:1px solid rgba(255,217,138,.45);border-radius:18px;padding:12px 12px 10px;color:#f1eeff;font:14px "Atkinson Hyperlegible",system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}
      .tv h2{margin:0 0 2px;font:22px "IM Fell English",Georgia,serif;color:#ffd98a;text-align:center}
      .tv .noi{margin:0 0 8px;text-align:center;font:italic 15px "IM Fell English",Georgia,serif;color:#e7e2ff}
      .tv .list{overflow:auto;padding-right:2px}
      .tv .region[disabled]{opacity:.42;cursor:default}
      .tv .region small.here{color:#c9b6ff}
      .tv .row{display:flex;gap:8px;margin-top:8px}
      .tv .row button{flex:1;appearance:none;min-height:46px;border-radius:14px;border:1px solid rgba(255,217,138,.5);background:rgba(40,36,80,.7);color:#fff4dc;font:17px "IM Fell English",Georgia,serif}
      .tv .row button.go{background:rgba(150,120,40,.6);border-color:#ffd98a}
      .tv .row button[disabled]{opacity:.4}
      #move,#hint,#find{display:none!important}`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.className = 'tv';
    box.innerHTML = '<h2>Where to?</h2><p class="noi">Noi: "Wind\'s fair. Where to?"</p><div class="list"></div><div class="row"><button type="button" class="stay">Stay here</button><button type="button" class="go" disabled>Fly</button></div>';
    document.body.appendChild(box);
    let pick = null; const go = box.querySelector('.go'), list = box.querySelector('.list');
    for (const p of PL) {
      const ok = open.includes(p.id) && p !== at, b = document.createElement('button'); b.type = 'button'; b.className = 'region'; b.dataset.id = p.id; if (!ok) b.disabled = true;
      const what = p === at ? '<small class="here">You are here</small>' : ok ? '<small>' + (TQ.get('reached') && TQ.get('reached').split(',').includes(p.id) ? 'Been here' : 'Next in the story') + '</small>' : '<small>Not yet</small>';
      b.innerHTML = '<i>' + p.n + '</i><span><b>' + p.name + '</b>' + what + '</span>';
      if (ok) b.addEventListener('click', () => { pick = p; for (const o of list.children) o.classList.toggle('on', o === b); go.disabled = false; go.textContent = 'Fly to ' + p.name; map.flyTo(p.at[0], p.at[1], 1500, undefined, 0, 0.8); });
      list.appendChild(b);
    }
    box.querySelector('.stay').addEventListener('click', () => { location.href = pageOf(at); });
    // the flight: a little lit ship crosses the map along the airship's route while the view follows her
    go.addEventListener('click', () => {
      if (!pick) return; go.disabled = true; box.style.display = 'none'; $('chip').hidden = true;
      const T = window.THREE, { scene } = map.P, AW = WorldMap.AW, AH = WorldMap.AH, ship = new T.Group();
      const gold = new T.MeshBasicMaterial({ color: 0xffd98a }), sail = new T.MeshBasicMaterial({ color: 0xfff4dc, side: T.DoubleSide });
      const hull = new T.Mesh(new T.ConeGeometry(9, 40, 8), gold); hull.rotation.x = Math.PI / 2; ship.add(hull);
      const s1 = new T.Mesh(new T.PlaneGeometry(26, 30), sail); s1.position.set(0, 20, 2); ship.add(s1);
      const lamp = new T.Mesh(new T.SphereGeometry(5, 8, 6), new T.MeshBasicMaterial({ color: 0xffc070 })); lamp.position.set(0, 4, 22); ship.add(lamp);
      ship.scale.setScalar(2.6); scene.add(ship); window.__flight = { to: pick.id, t: 0 };
      const a = at.at, b = pick.at, L = Math.hypot(b[0] - a[0], b[1] - a[1]), secs = Math.min(9, 4 + L / 900), t0 = performance.now();
      map.flyTo(b[0], b[1], 1600, secs, 0, 0.8);
      (function step() {
        const k = Math.min(1, (performance.now() - t0) / 1000 / secs), e = k * k * (3 - 2 * k), x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e;
        const lift = 60 + Math.sin(e * Math.PI) * Math.min(220, L * 0.12);
        ship.position.set(x - AW / 2, Math.max(0, map.heightAt(x, y)) + lift + 40, y - AH / 2); ship.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
        window.__flight.t = k;
        if (k < 1) requestAnimationFrame(step); else { window.__flight.done = true; window.__flight.url = pageOf(pick); if (!TQ.get('stay')) location.href = window.__flight.url; }
      })();
    });
    window.__travel = { at: at.id, open, pick: (id) => list.querySelector('[data-id="' + id + '"]').click(), fly: () => go.click() };
  })();
  $('sheet-x').addEventListener('click', () => { $('sheet').hidden = true; });
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) $('sheet').hidden = true; });
})();
