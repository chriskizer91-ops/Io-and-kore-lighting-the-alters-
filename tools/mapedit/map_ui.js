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
  const BORDERS = {"mirrormere":[[1430.0,2603.2],[1450.0,2592.8],[1478.0,2587.2],[1494.0,2579.2],[1519.1,2554.0],[1519.9,2534.0],[1516.1,2522.0],[1516.1,2502.0],[1520.8,2490.0],[1539.1,2470.0],[1540.1,2454.0],[1543.9,2442.0],[1543.9,2394.0],[1542.0,2389.3],[1538.0,2388.2],[1518.0,2399.2],[1510.0,2399.1],[1498.0,2387.6],[1491.1,2370.0],[1482.0,2360.9],[1470.0,2360.1],[1458.0,2363.9],[1442.0,2364.1],[1414.0,2371.9],[1386.0,2372.9],[1370.0,2391.1],[1350.0,2391.3],[1330.0,2403.2],[1322.0,2404.8],[1290.0,2420.8],[1250.0,2451.2],[1232.4,2458.0],[1228.9,2462.0],[1224.8,2474.0],[1224.9,2482.0],[1228.0,2486.0],[1274.0,2531.2],[1302.0,2540.8],[1330.0,2567.2],[1338.0,2571.2],[1354.0,2572.8],[1370.0,2580.8],[1378.0,2588.4],[1384.8,2602.0],[1390.0,2607.1],[1414.0,2607.2]],"bogmire":[[1930.0,2504.8],[1946.0,2503.2],[1970.0,2495.2],[1986.0,2487.2],[2011.6,2470.0],[2036.0,2446.0],[2055.2,2418.0],[2063.2,2402.0],[2060.1,2378.0],[2067.2,2362.0],[2067.6,2354.0],[2054.0,2359.2],[2046.0,2359.2],[2036.4,2354.0],[2018.0,2336.8],[2002.0,2328.8],[1990.0,2328.1],[1978.0,2331.9],[1968.4,2330.0],[1964.9,2326.0],[1962.7,2306.0],[1948.0,2294.0],[1940.9,2282.0],[1940.9,2278.0],[1947.2,2266.0],[1947.2,2258.0],[1943.2,2250.0],[1932.8,2238.0],[1927.2,2226.0],[1906.0,2200.9],[1890.0,2196.1],[1882.0,2196.9],[1850.0,2223.2],[1842.0,2227.1],[1830.0,2224.9],[1826.0,2227.2],[1810.0,2228.9],[1798.0,2239.1],[1786.0,2239.2],[1774.0,2232.9],[1770.0,2233.0],[1748.0,2254.0],[1740.8,2266.0],[1740.9,2278.0],[1747.9,2290.0],[1747.1,2298.0],[1730.0,2312.4],[1728.1,2318.0],[1728.9,2358.0],[1734.0,2363.1],[1750.0,2364.9],[1755.1,2370.0],[1755.1,2378.0],[1742.0,2388.5],[1741.0,2394.0],[1755.2,2414.0],[1756.9,2430.0],[1768.0,2446.0],[1792.4,2470.0],[1818.0,2487.2],[1834.0,2495.2],[1858.0,2503.2],[1874.0,2504.8],[1882.0,2507.9],[1926.0,2507.2]],"heartwood":[[1550.0,1607.2],[1562.0,1599.6],[1563.9,1594.0],[1564.8,1562.0],[1571.2,1546.0],[1576.8,1514.0],[1584.8,1498.0],[1598.0,1484.8],[1606.0,1480.8],[1626.0,1479.1],[1631.1,1474.0],[1632.8,1458.0],[1643.2,1438.0],[1643.9,1418.0],[1635.2,1402.0],[1622.0,1384.9],[1594.0,1383.9],[1582.0,1380.1],[1526.0,1380.8],[1494.0,1392.8],[1446.0,1420.8],[1434.0,1432.4],[1428.8,1442.0],[1428.1,1458.0],[1434.0,1479.6],[1438.0,1483.1],[1458.0,1484.8],[1474.0,1492.8],[1483.1,1502.0],[1483.1,1514.0],[1470.0,1524.4],[1464.9,1534.0],[1471.2,1554.0],[1472.8,1574.0],[1480.8,1590.0],[1502.0,1611.1],[1518.0,1615.1]],"northwood":[[1183.6,786.0],[1206.0,760.0],[1218.0,752.8],[1226.0,748.8],[1246.0,744.1],[1262.0,743.2],[1275.6,738.0],[1295.2,718.0],[1307.2,694.0],[1311.9,678.0],[1307.2,662.0],[1296.8,642.0],[1295.2,630.0],[1283.2,594.0],[1278.0,584.4],[1250.0,564.9],[1202.0,548.1],[1182.0,548.1],[1166.0,555.2],[1134.0,563.2],[1110.0,564.8],[1080.4,578.0],[1076.9,582.0],[1071.2,606.0],[1064.8,618.0],[1063.2,634.0],[1056.1,662.0],[1056.8,678.0],[1079.2,722.0],[1080.8,738.0],[1098.0,767.6],[1106.0,775.2],[1146.0,795.2],[1162.0,795.2]],"harvest":[[1882.0,344.1],[1894.0,343.9],[1918.0,338.7],[1928.8,306.0],[1954.0,276.8],[1962.0,272.9],[1978.0,275.1],[1998.0,256.9],[2006.0,256.8],[2018.0,263.1],[2035.6,258.0],[2039.9,250.0],[2039.9,218.0],[2030.7,194.0],[2026.0,192.1],[1994.0,191.2],[1986.0,187.2],[1974.0,176.8],[1958.0,168.8],[1938.0,171.9],[1918.0,164.1],[1886.0,164.1],[1874.0,167.9],[1858.0,168.8],[1840.4,178.0],[1826.0,195.2],[1814.0,199.9],[1794.0,200.9],[1790.0,204.0],[1780.9,214.0],[1780.1,222.0],[1791.2,250.0],[1791.2,258.0],[1788.1,266.0],[1792.9,282.0],[1822.0,312.4],[1832.8,334.0],[1844.4,346.0],[1850.0,347.9],[1874.0,347.2]],"stormwall":[[4339.1,1966.0],[4339.9,1950.0],[4328.9,1926.0],[4328.9,1922.0],[4338.0,1900.4],[4350.0,1888.9],[4362.0,1887.1],[4378.0,1872.8],[4410.0,1856.8],[4427.6,1854.0],[4435.1,1846.0],[4435.9,1830.0],[4432.0,1822.0],[4415.6,1806.0],[4402.0,1803.2],[4390.0,1795.6],[4380.0,1778.0],[4354.0,1756.0],[4334.0,1732.0],[4322.0,1723.6],[4320.1,1718.0],[4320.9,1710.0],[4338.0,1691.6],[4342.0,1680.4],[4354.0,1668.9],[4394.0,1663.2],[4422.0,1647.2],[4434.0,1635.6],[4435.9,1630.0],[4435.9,1614.0],[4428.8,1598.0],[4428.1,1590.0],[4428.9,1586.0],[4439.2,1574.0],[4443.0,1562.0],[4430.0,1552.8],[4390.0,1547.9],[4378.0,1544.1],[4366.0,1543.9],[4354.0,1540.1],[4342.0,1539.9],[4330.0,1536.1],[4314.0,1536.1],[4302.0,1539.9],[4286.0,1540.8],[4262.0,1548.8],[4242.0,1560.0],[4220.8,1582.0],[4192.8,1650.0],[4191.9,1670.0],[4188.1,1682.0],[4188.1,1742.0],[4192.8,1758.0],[4200.8,1774.0],[4219.1,1794.0],[4219.9,1806.0],[4204.8,1846.0],[4203.2,1874.0],[4192.8,1898.0],[4191.9,1926.0],[4185.0,1942.0],[4186.0,1946.6],[4198.0,1951.2],[4238.0,1956.1],[4250.0,1959.9],[4262.0,1960.1],[4274.0,1963.9],[4286.0,1964.1],[4318.0,1971.9],[4334.0,1971.1]],"frostcrown":[[3586.0,939.2],[3618.0,923.2],[3639.6,906.0],[3658.0,883.6],[3675.2,850.0],[3683.2,822.0],[3683.9,778.0],[3675.2,746.0],[3659.2,714.0],[3642.0,692.4],[3619.6,674.0],[3586.0,656.8],[3558.0,648.8],[3514.0,648.1],[3482.0,656.8],[3450.0,672.8],[3426.0,692.4],[3408.8,714.0],[3392.8,746.0],[3384.1,778.0],[3384.9,790.0],[3398.0,800.4],[3399.9,806.0],[3399.1,818.0],[3388.9,830.0],[3388.1,834.0],[3392.8,850.0],[3408.8,882.0],[3426.0,903.6],[3450.0,923.2],[3482.0,939.2],[3510.0,947.2],[3558.0,947.2]],"redmesas":[[3962.0,1695.2],[3994.0,1679.2],[4010.0,1668.0],[4043.2,1634.0],[4067.2,1590.0],[4068.8,1574.0],[4075.2,1562.0],[4075.9,1502.0],[4067.2,1470.0],[4051.2,1438.0],[4040.0,1422.0],[4006.0,1388.8],[3962.0,1364.8],[3934.0,1356.8],[3874.0,1356.1],[3842.0,1364.8],[3810.0,1380.8],[3794.0,1392.0],[3760.8,1426.0],[3736.8,1470.0],[3728.8,1498.0],[3728.1,1558.0],[3736.8,1590.0],[3752.8,1622.0],[3764.0,1638.0],[3798.0,1671.2],[3842.0,1695.2],[3870.0,1703.2],[3934.0,1703.2]],"glass":[[3506.0,2211.2],[3546.0,2191.2],[3559.6,2182.0],[3576.0,2166.0],[3579.0,2162.0],[3578.5,2158.0],[3570.0,2156.1],[3554.0,2159.9],[3534.0,2152.1],[3502.0,2151.1],[3494.0,2144.8],[3478.0,2139.2],[3464.0,2130.0],[3457.0,2122.0],[3460.8,2110.0],[3466.0,2104.8],[3486.0,2096.8],[3506.0,2099.9],[3522.0,2092.8],[3538.0,2091.2],[3558.0,2084.1],[3578.0,2088.0],[3586.0,2087.2],[3602.0,2080.1],[3626.0,2083.1],[3631.1,2078.0],[3632.8,2062.0],[3635.9,2054.0],[3635.9,1990.0],[3634.0,1984.4],[3626.0,1976.9],[3598.0,1971.2],[3574.0,1960.8],[3554.0,1959.2],[3546.0,1955.2],[3532.8,1938.0],[3528.1,1926.0],[3528.8,1914.0],[3542.0,1892.0],[3554.0,1884.8],[3562.0,1883.1],[3567.9,1878.0],[3569.9,1874.0],[3562.0,1864.9],[3550.0,1864.1],[3538.0,1867.9],[3510.0,1868.9],[3490.0,1887.2],[3482.0,1891.2],[3470.0,1891.9],[3454.0,1884.8],[3438.0,1883.2],[3430.0,1879.2],[3412.0,1862.0],[3403.1,1846.0],[3398.0,1842.1],[3384.9,1854.0],[3383.1,1870.0],[3374.0,1880.0],[3370.0,1883.1],[3350.0,1884.9],[3341.0,1894.0],[3341.0,1898.0],[3347.2,1906.0],[3351.9,1918.0],[3351.1,1926.0],[3342.0,1935.1],[3330.0,1935.2],[3318.0,1927.6],[3312.9,1918.0],[3315.9,1906.0],[3315.1,1898.0],[3302.0,1888.8],[3294.0,1888.1],[3288.4,1890.0],[3278.0,1900.4],[3268.8,1914.0],[3248.8,1954.0],[3244.1,1970.0],[3242.0,1986.0],[3255.9,2018.0],[3251.2,2030.0],[3240.9,2042.0],[3240.1,2046.0],[3244.8,2078.0],[3252.0,2094.0],[3275.2,2114.0],[3283.2,2130.0],[3286.0,2151.6],[3314.0,2180.0],[3330.0,2191.2],[3370.0,2211.2],[3406.0,2219.9],[3474.0,2219.2]],"heartisle":[[2394.0,1347.2],[2410.0,1339.2],[2431.2,1318.0],[2439.2,1302.0],[2443.9,1282.0],[2444.1,1238.0],[2447.9,1226.0],[2447.9,1210.0],[2443.2,1190.0],[2431.2,1166.0],[2414.0,1144.0],[2396.4,1134.0],[2385.0,1122.0],[2387.9,1102.0],[2382.0,1088.4],[2362.0,1076.8],[2342.0,1076.1],[2328.4,1082.0],[2320.8,1094.0],[2319.9,1126.0],[2314.0,1139.6],[2302.0,1147.2],[2290.0,1148.8],[2272.4,1158.0],[2258.0,1176.0],[2242.0,1188.4],[2232.8,1202.0],[2224.1,1222.0],[2224.1,1254.0],[2232.8,1282.0],[2244.8,1306.0],[2276.4,1338.0],[2290.0,1347.2],[2318.0,1359.2],[2358.0,1359.2]]};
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
