// Io and Kore's map of Aethermoor: the page's own controls, replacing Coven's "where Io is" demo.
// It draws the ten regions as ten-sided outlines on the land, their names, the airship's route between them,
// and a pin where the witches are. Everything here reads the map only through its public handle (WorldMap / map.P).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // the ten regions: atlas pixels (1 = 10 m); each a ten-sided cut 2 km across (crest 970 m from the middle)
  const REGIONS = [
    { id: 'home', n: 1, name: 'Home Isle', at: [420, 2732], land: "Io and Kore's valley, in an island's heart" },
    { id: 'mirrormere', n: 2, name: 'Mirrormere', at: [1396, 2452], land: 'A lake among the pines' },
    { id: 'bogmire', n: 3, name: 'Bogmire Fen', at: [1900, 2332], land: 'Reed fen and winding rivers' },
    { id: 'northwood', n: 4, name: 'Northwood', at: [1180, 676], land: 'Deep pine forest' },
    { id: 'harvest', n: 5, name: 'Harvest Downs', at: [1900, 244], land: 'Farmland and patchwork fields' },
    { id: 'heartisle', n: 6, name: 'The Heartisle', at: [2356, 1252], land: 'The central island and its castle' },
    { id: 'saltcliff', n: 7, name: 'Saltcliff Coast', at: [3436, 340], land: 'Sea cliffs on the north shore' },
    { id: 'frostcrown', n: 8, name: 'Frostcrown Peaks', at: [3532, 796], land: 'Snowfields high in the peaks' },
    { id: 'redmesas', n: 9, name: 'Red Mesas', at: [3916, 1492], land: 'Red flat-topped rock and canyons' },
    { id: 'glass', n: 10, name: 'Glass Desert', at: [3436, 2020], land: 'Open desert, where the entities come through' },
  ];
  const APO = 97; // the crest's distance from the middle, in atlas pixels
  const test = /[?&]test/.test(location.search);
  const asked = (location.search.match(/[?&]detail=(phone|laptop)/) || [])[1];
  const big = Math.min(screen.width, screen.height) >= 700 && window.matchMedia('(pointer: fine)').matches;
  const detail = asked || (big ? 'laptop' : 'phone');
  const at0 = (location.search.match(/[?&]at=([a-z]+)/) || [])[1];
  let here = REGIONS.find((r) => r.id === at0) || REGIONS[0]; // where the witches are
  let look = here;                                              // the region the chip names
  const map = WorldMap.create($('map'), { art: window.MAP_ART, detail, open: [1, 2, 3, 4] });

  function showChip() { $('chip-place').textContent = look.name; $('chip-zone').textContent = 'Region ' + look.n + ' of 10 · ' + look.land; }
  const flyTo = (r, dist) => { look = r; showChip(); return map.flyTo(r.at[0], r.at[1], dist || 900, undefined, 0, 0.8); };

  // ---- drawn on the land: the outlines, the route, and the labels ----
  function decorate() {
    const T = window.THREE, { scene, camera } = map.P, AW = WorldMap.AW, AH = WorldMap.AH;
    const ground = (ax, ay) => Math.max(0, map.heightAt(ax, ay));
    const P3 = (ax, ay, lift) => new T.Vector3(ax - AW / 2, ground(ax, ay) + lift, ay - AH / 2);
    const gold = new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.9, depthWrite: false, side: T.DoubleSide });
    const goldHome = new T.MeshBasicMaterial({ color: 0xc9b6ff, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide });
    // each region's edge: a ribbon 50 m wide lying on the ground, following the land's rise and fall
    for (const r of REGIONS) {
      const rv = APO / Math.cos(Math.PI / 10), pts = [];
      for (let k = 0; k < 10; k++) {
        const a0 = Math.PI / 10 + k * Math.PI / 5, a1 = a0 + Math.PI / 5;
        const x0 = r.at[0] + rv * Math.cos(a0), y0 = r.at[1] + rv * Math.sin(a0), x1 = r.at[0] + rv * Math.cos(a1), y1 = r.at[1] + rv * Math.sin(a1);
        for (let s = 0; s < 16; s++) { const t = s / 16; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); }
      }
      const pos = [], idx = [], W = 2.5;
      pts.forEach(([x, y], i) => {
        const dx = x - r.at[0], dy = y - r.at[1], d = Math.hypot(dx, dy), ox = dx / d * W, oy = dy / d * W;
        const a = P3(x - ox, y - oy, 2.5), b = P3(x + ox, y + oy, 2.5); pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
        const j = (i + 1) % pts.length; idx.push(i * 2, i * 2 + 1, j * 2, i * 2 + 1, j * 2 + 1, j * 2);
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new T.Mesh(g, r === here ? goldHome : gold); m.renderOrder = 5; scene.add(m);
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
        const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !(pinOn && t.r === here && dist < 2600);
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
  $('sheet-x').addEventListener('click', () => { $('sheet').hidden = true; });
  $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) $('sheet').hidden = true; });
})();
