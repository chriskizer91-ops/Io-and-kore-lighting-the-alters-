// travel.js: carrying the saved progress from one page to the next (one page per region keeps phones fast).
//
// How it works, in plain words: when the witches board, the game packs every save it keeps in the browser (everything
// stored under "eleven-altars." and "altar-workshop.", so the rules' XP and levels, learned rites, kindled altars, the
// witches' own altars and the settings all travel, whatever new saves are added later) into one "ticket". The ticket is
// written twice: into the browser's storage, and squeezed into the link of the next page (after the #). The next page
// reads the link first, then the storage, checks the ticket is whole (a checksum) and not already used, writes the saves
// back, and takes the ticket out of the link. The copy in the link is what makes it work when pages don't share storage
// (for example two pages put up as separate artifacts, or opened from different places).
//
//   const t = await packTicket({ from: 'home', to: 'mirrormere' });   // the saves + the journey
//   location.href = url + '#ticket=' + t.code;
//   const got = await takeTicket();   // on the new page, before the game reads its saves: { ticket, from, to } or null

export const PREFIXES = ['eleven-altars.', 'altar-workshop.'];
const KEEP_OUT = ['eleven-altars.ticket', 'eleven-altars.bench'];      // the ticket itself, and a benchmark mid-run
export const TICKET_KEY = 'eleven-altars.ticket';
export const TRAVEL_KEY = 'eleven-altars.travel';                       // where the witches are and where they have been

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (_) { } },
  keys() { try { return Object.keys(localStorage); } catch (_) { return []; } },
};

export function readTravel() { try { return Object.assign({ at: 'home', reached: ['home'], lit: [], visits: {} }, JSON.parse(store.get(TRAVEL_KEY)) || {}); } catch (_) { return { at: 'home', reached: ['home'], lit: [], visits: {} }; } }
export function writeTravel(t) { store.set(TRAVEL_KEY, JSON.stringify(t)); }

function sum(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const b64u = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function squeeze(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') return 'j' + b64u(raw);
  const out = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  return 'z' + b64u(out);
}
async function unsqueeze(code) {
  const u = unb64u(code.slice(1));
  if (code[0] === 'j') return new TextDecoder().decode(u);
  return new TextDecoder().decode(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}

// what the browser holds now, ready to travel
export function gatherSaves() {
  const saves = {};
  for (const k of store.keys()) if (PREFIXES.some((p) => k.startsWith(p)) && !KEEP_OUT.includes(k)) saves[k] = store.get(k);
  return saves;
}

export async function packTicket(journey) {
  const body = { v: 1, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), made: Date.now(), journey, saves: gatherSaves() };
  const text = JSON.stringify(body), ticket = { ...body, check: sum(text) };
  store.set(TICKET_KEY, JSON.stringify(ticket));
  const code = await squeeze(JSON.stringify(ticket));
  return { ticket, code, bytes: text.length, linkBytes: code.length };
}

function whole(t) { if (!t || t.v !== 1 || !t.saves) return false; const { check, ...body } = t; return sum(JSON.stringify(body)) === check; }

// On arriving: read the ticket (the link's copy first), write its saves into this page's storage, and take it out of
// the link so a reload does not apply it twice. Returns null when there is no ticket, or it was already used.
export async function takeTicket(o = {}) {
  let t = null, from = null;
  const m = location.hash.match(/[#&]ticket=([A-Za-z0-9_-]+)/);
  if (m) { try { t = JSON.parse(await unsqueeze(m[1])); from = 'link'; } catch (_) { t = null; } }
  if (!whole(t)) { try { t = JSON.parse(store.get(TICKET_KEY)); from = 'storage'; } catch (_) { t = null; } }
  if (m) { const h = location.hash.replace(/[#&]ticket=[A-Za-z0-9_-]+/, '').replace(/^#?&?/, ''); history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); }
  if (!whole(t)) return null;
  const used = store.get(TICKET_KEY + '.used');
  if (used === t.id && !o.again) return null;
  for (const [k, v] of Object.entries(t.saves)) if (v != null) store.set(k, v);
  store.set(TICKET_KEY + '.used', t.id);
  return { ticket: t, came: from, journey: t.journey };
}
