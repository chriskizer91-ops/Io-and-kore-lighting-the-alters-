// The altars standing in a region: lesser altars and the great altar. All of them are save and rest points:
//   a lesser altar sleeps in the ground (only its star stone shows) until the witches raise it;
//   a great altar stands dark until it is lit (its rite: the region's milestone). Lighting it is a moment of its own,
//   and it rests and saves by itself (Chris, Nov 29). From then on it is a rest point like the lesser ones.
// Resting saves the game and restores light (the star runs gold for a moment). Each level's altar is built at one of
// them, and its pieces stay there. All of this is remembered in the browser (one small entry) and comes back on a reload.
// onRest(altar, why): the host restores the witches' light and saves its own things; why is 'rest', 'lit' or 'built'.
import * as THREE from 'three';
import { lesserAltar, greatAltar, greatestAltar } from './models.js';
import { geometryFor, itemMatrix } from '../workshop/bench.js';
import { pieceInstance } from '../altars.js';

export const REST_KEY = 'eleven-altars.rests';
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

// sites: [{ id, kind: 'lesser' | 'great' | 'greatest', x, z, rot }]; groundAt(x, z): the land's height there
export function createRestPoints({ scene, sites, region = 'home', groundAt = () => 0, key = REST_KEY, storage = globalThis.localStorage, onRest = null }) {
  const load = () => { try { return JSON.parse(storage.getItem(key)) || null; } catch (_) { return null; } };
  const S = Object.assign({ raised: {}, lit: {}, dressed: {}, last: null, saved: 0 }, load() || {}); S.lit = S.lit || {};
  const persist = () => { try { storage.setItem(key, JSON.stringify(S)); } catch (_) { } };
  const list = sites.map(s => {
    const lit = { value: 0 };
    const model = s.kind === 'lesser' ? lesserAltar({ region, lit, raised: S.raised[s.id] ? 1 : 0, seed: s.id.length }) : s.kind === 'greatest' ? greatestAltar({ lit }) : greatAltar({ region, lit });
    model.grp.position.set(s.x, groundAt(s.x, s.z), s.z); model.grp.rotation.y = s.rot || 0; scene.add(model.grp);
    const o = { ...s, region, model, lit, rising: null, pieces: null, reach: s.kind === 'lesser' ? 3.2 : 7.0 };
    if (S.dressed[s.id]) dress(o, S.dressed[s.id], false);
    return o;
  });
  const byId = id => list.find(o => o.id === id);
  // lay a built altar's pieces on it (workshop items, in the altar's own space)
  function dress(o, items, keep = true) {
    const host = o.model.table || o.model.grp;
    if (o.pieces) { host.remove(o.pieces); o.pieces = null; }
    const g = new THREE.Group(); let tris = 0;
    for (const it of items) { const G = geometryFor(it.id, it.opts || {}, it.seed), inst = pieceInstance(G, o.model.mats); inst.grp.matrixAutoUpdate = false; itemMatrix({ lift: 0, lean: 0, size: 1, turn: 0, n: [0, 1, 0], ...it }, inst.grp.matrix); g.add(inst.grp); tris += G.tris; }
    g.userData.tris = tris; host.add(g); o.pieces = g;
    if (keep) { S.dressed[o.id] = items.map(it => ({ id: it.id, opts: it.opts, seed: it.seed, p: it.p, n: it.n, turn: it.turn, lean: it.lean, lift: it.lift, size: it.size, kind: it.kind })); persist(); }
  }
  const api = {
    list, byId, state: S,
    isRaised: o => o.kind !== 'lesser' || !!S.raised[o.id],
    isLit: o => o.kind === 'lesser' || !!S.lit[o.id],
    // can the witches rest and build here? (a lesser altar raised, a great altar lit)
    isReady: o => (o.kind === 'lesser' ? !!S.raised[o.id] : !!S.lit[o.id]),
    // the nearest altar within reach of a point, or null
    near(x, z) { let best = null, bd = 1e9; for (const o of list) { const d = Math.hypot(o.x - x, o.z - z); if (d < o.reach && d < bd) { bd = d; best = o; } } return best; },
    // set up a lesser altar: it rises out of the ground in about a second and a half
    raise(o) { if (o.kind !== 'lesser' || S.raised[o.id]) return false; S.raised[o.id] = true; persist(); o.rising = 0; return true; },
    // rest here: the star runs gold, light comes back (the host does that), the game is saved (the host saves its own
    // things; this saves where the witches last rested, which altars stand and what is on them)
    rest(o, why = 'rest') { if (!api.isReady(o)) return false; S.last = o.id; S.saved = Date.now(); persist(); if (o.model.rest) o.model.rest(); o.lit.value = 1; if (onRest) onRest(o, why); return true; },
    // light a great altar (its rite is done): a milestone. The star floor, the arch and the brass sky kindle over a few
    // seconds, then it rests and saves by itself.
    light(o) {
      if (o.kind === 'lesser' || S.lit[o.id]) return false;
      S.lit[o.id] = true; S.last = o.id; S.saved = Date.now(); persist();
      if (o.model.milestone) o.model.milestone(); if (onRest) onRest(o, 'lit'); return true;
    },
    dress(o, items) { dress(o, items, true); },
    last: () => byId(S.last),
    update(dt, t) {
      for (const o of list) {
        if (o.rising != null) { o.rising = Math.min(1, o.rising + dt / 1.5); o.model.raise(ease(o.rising)); if (o.rising >= 1) o.rising = null; }
        const target = o.kind === 'lesser' ? (S.raised[o.id] ? (S.last === o.id ? 0.8 : 0.65) : 0.12) : (S.lit[o.id] ? (S.last === o.id ? 0.85 : 0.65) : 0.0);
        o.lit.value += (target - o.lit.value) * Math.min(1, dt * (o.kind === 'lesser' ? 1.5 : 0.6)); // a great altar kindles slowly
        o.model.update(dt, t);
      }
    },
    tris: () => list.reduce((s, o) => s + o.model.tris + (o.pieces ? o.pieces.userData.tris : 0), 0),
    forget() { try { storage.removeItem(key); } catch (_) { } },
  };
  return api;
}
