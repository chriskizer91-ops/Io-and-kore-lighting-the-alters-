// Small changes a chapter makes to its region's land after it is built (the region's own code is the regionkit's):
// clearing the trees, rocks and ferns from where the chapter puts things (the landing, the lodge, the altars...).
export function clearProps(W, spots, kinds = ['oak', 'birch', 'willow', 'pine', 'cap', 'rock', 'bush', 'crystal', 'fern', 'shroom', 'reed']) {
  const CELL = W.CELL, CN = W.CN, H0 = W.HALF; let gone = 0;
  for (const name of kinds) {
    const K = W.kinds && W.kinds[name]; if (!K) continue;
    for (const s of spots) {
      const r = s.r + (name === 'fern' || name === 'shroom' || name === 'reed' ? 0 : 3);
      const i0 = Math.max(0, Math.floor((s.x - r + H0) / CELL)), i1 = Math.min(CN - 1, Math.floor((s.x + r + H0) / CELL));
      const j0 = Math.max(0, Math.floor((s.z - r + H0) / CELL)), j1 = Math.min(CN - 1, Math.floor((s.z + r + H0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const c = j * CN + i, a = K.cells[c], keep = [];
        for (const idx of a) { if (Math.hypot(K.pos[idx * 4] - s.x, K.pos[idx * 4 + 2] - s.z) < r) gone++; else keep.push(idx); }
        if (keep.length !== a.length) K.cells[c] = Int32Array.from(keep);
      }
    }
  }
  return gone;
}
