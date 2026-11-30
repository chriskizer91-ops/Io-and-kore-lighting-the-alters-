# Slip: chapter2

Branch `slip/chapter2`. Opus 5.5 at extra-high effort if usage allows, otherwise high.

## The job
Make **Chapter II, Moonlight in the Mere**, fully playable at Mirrormere, and in doing it make the **chapter page**
that every later chapter reuses. Today Mirrormere is only land (`play/region-mirrormere.html`: walk, glide, no
creatures, no altars). When this slip is done, Chris can fly there with Noi and play the whole chapter.

1. **Load a place in the real game.** One game, many places: `main.js` learns to start in a region (the region
   builder's hooks 1 to 6, `docs/slips/regionkit.md`, "Hooks for the hub": `RegionWorld`, the start spot,
   `holdInside`, altar sites by `wallDist`, skipping the valley-only parts). Each place is built as **its own page with
   only its own data** (the creatures report's hook 3, `docs/slips/creatures.md`), so the home valley's file does not
   grow: `play/chapter-mirrormere.html`. The home valley (`play/eleven-altars.html`) must look and play exactly as now:
   prove it with before and after screenshots and its load time.
2. **Everything the home valley has, here:** both witches, spells, blades, the Witching Hour, the HUD, the pause
   menu, the map, the benchmark (the region's own stops), the rules' level and gear carried over (the same saves:
   `eleven-altars.rules` and the rest), the edges (wind, walls, far land) and the save altars.
3. **Mirrormere's chapter** (read `docs/lore/2-chapters.md` II and `docs/lore/3-places.md` 2 first; the lore wins):
   its beasts (heron, pike, dragonfly, otter, lake elk cow and bull: already built in `game/src/creatures2/`, loaded with
   `preload`, `makeNow`, `CLOCK`), cursed and calmed; the great beast (Stillwater, the Heron Queen); the Gnaw (the
   Snarls and the False Moon, cut loose with blades and great rituals); lesser altar sites on this land and the great
   altar (lit when the False Moon is cut loose: it rests and saves by itself, the sunstone takes a charge, Noi comes);
   the rite of this place (its prop, the three turning standing stones, built by `CLAUDE.md`'s model rules; the puzzle
   teaches its spell as the home valley's rites do); its things to find (`docs/lore/4-things-to-find.md`, Mirrormere).
   Story beats as short lines, the way the home valley tells them (no new story scenes yet).
4. **The airship both ways:** "Climb aboard" in the home valley takes the map's route and lands at Mirrormere's jetty
   (`Airship.fromTicket`); leaving Mirrormere goes home or on. The stand-in page (`play/airship-standin.html`) retires.
5. **Phone budget:** Chris's Pixel 7a is smooth up to about 1.8 million triangles drawn (`docs/design.md`, Budget).
   Every benchmark stop on Phone stays under that, creatures included.

## Read first
`CLAUDE.md`, `docs/BOARD.md`, `docs/decisions.md`, `docs/design.md`, the reports at the top of `docs/slips/regionkit.md`,
`creatures.md`, `deer.md`, `altars.md`, `airship.md`, `edges.md`, `blades.md`, and `game/src/creatures2/README.md`.

## You own
- `game/src/main.js` and `game/build.mjs` (the hub will not touch them until this slip is merged).
- New `game/src/chapter/` (the chapter page's own parts, and `chapter/mirrormere/` for its rite, sites and lines).
- `game/src/airship/places.js` (the pages), `play/chapter-mirrormere.html`, `play/airship-standin.html` (to retire).
- Everything else (`regions/`, `creatures2/`, `rules/`, `altars2/`, `edges/`, `blades/`) is read only here: other
  sessions own them this round. If you need a change there, write it as a hook for the hub.

## Done means
- Screenshots: arriving by airship; a beast cursed, then calmed; Stillwater; the False Moon fight and it cut loose;
  a lesser altar raised and a level built; the great altar lit; the rite solved; leaving with Noi; the phone screen.
- The home valley before and after (same picture, same load time, no errors).
- Load times and benchmark numbers on all three settings; Phone under 1.8 million drawn at every stop.
- Report for the hub at the top of this slip; hooks for the hub; anything Chris must decide.
