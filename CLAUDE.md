# Isla Habibi

Personal iPhone web app (PWA) for Youssef and Carla's Philippines trip, Wed 12 – Sat 22 May 2027
(Cebu → El Nido → Siargao). Built from the same playbook as Telos.

## How it works
- One self-contained page. **Edit `src/`, never `docs/index.html`.** `python3 build.py` writes `docs/`
  (index.html, sw.js with a fresh version stamp, manifest, `?v=` icon hash).
- `src/style.css`, `src/body.html` (markup), `src/app.js` (trip data: DAYS, FOOD, ACTS, CHK, HOTELS + UI),
  `src/sync.js` (GitHub sync). Build wraps app.js + sync.js in one IIFE.
- Hosted on GitHub Pages: `main` / `docs` → https://haxenbaneyc.github.io/IslaHabibi/ (path is case-sensitive).
- Icons: `art/icon-pixel.png` (112×112 pixel-art master, snapped from ChatGPT art) → `python3 make_icons.py`.

## Intro (src/intro.js, spec in art/map/LANDING.md)
- Landing still + YES knob (swipe up or tap) → `docs/intro/landing.mp4` with sound → clouds → Siargao zooms out to the Philippines →
  clouds → Dubai with the faces → plane to Cebu → El Nido → Cebu → Siargao → "Let's go". About 14 s; a tap speeds it up; Skip always works.
- `story(T)` is a pure function of the clock `T` (key times in `S`). One camera `{cx,cy,w}` in Web Mercator; every picture, pin and dot
  is placed from `docs/map/map.json` in `draw()`. `pick()` keeps at most 3 map pictures decoded; `limit()` keeps the view on the map.
- Opens by itself once per phone, only on a bare URL (`bareOpen` in app.js: `show()` writes the tab into the hash). Replay in Info.
  `LS.introSeen` marks it seen. Tests that need the app itself open `#tab` URLs. Reduce Motion: no film, straight to the finished map.
- Pictures live in the `isla-art` cache, kept across versions, so it works offline. `.mp4` is never cached.
- `docs/intro/swing.webp` and `map.webp` are from the old opening and no longer used.

## Data
- `localStorage['isla_v1']`: shared trip data `{v, ticks, check, custom, names:{a,b,t}, del:{'col/id':time}}`.
  Every item has `t` (last change); merge = newer item wins per id, tombstones in `del` beat older items.
  Loaded through `clean()` which drops anything malformed.
- `localStorage['isla_v1_prefs']`: this phone only (`me` = 'a' him / 'b' her).
- `localStorage['isla_v1_sync']`: token + repo. Token never goes in code, the repo or chat.
- Sync: `data.json` in the **private** repo `HaxenbaneYC/isla-habibi-data` via the GitHub contents API.
  Both phones paste the same fine-grained token (that repo only, Contents read/write). Pull on open,
  on return to foreground and every 45 s; push 2.5 s after a change; 409 → re-pull, merge, retry.

## Rules
- This repo is **public**: no names, tokens or personal notes in code. Names live in the synced data
  (defaults "Him"/"Her").
- Her profile ('b') switches to the pink dolphin/mountain theme.
- Test before saying it works: `python3 build.py && python3 tests/test_app.py && python3 tests/test_intro.py`
  (320/360/390/430 px no sideways scroll, persistence, two-phone sync against a fake GitHub, corrupt data).
- Phone rules: 44 px taps, undo for destructive taps, escape user text.

## Working with Youssef
- Direct, no fluff. Push back when something is a bad idea.
- Involve him in the key choices (names, look, features). Ask before deciding taste questions;
  decide technical details yourself.
- He uses ChatGPT to make pixel art; you clean it up (`art/`, `make_icons.py`) and wire it in.

## Trip facts (already in src/app.js)
- 11 days: Wed 12 May land Cebu ~16:00 · Thu 13 outdoor shooting range (Mactan) then fly to El Nido ·
  El Nido 4 nights at Laya El Nido (tours A/C, Las Cabanas, ATV Nacpan) · Mon 17 fly to Siargao via Cebu ·
  Siargao 5 nights (surf, island hopping, Sugba, Magpupungko, coconut road) · Sat 22 fly home via Cebu.
- Budget ~AED 10,000 per person all-in. Eid falls in the middle; return on a Saturday.

## Next up: landing + journey map, step 2
Step 1 of `art/map/LANDING.md` is built. Step 2 (the map becomes the home screen) starts only after Youssef says yes to step 1;
ask him about names, sounds and rewards first.

## After that: make it personal to the couple
Rename tabs, sections and labels in the couple's own words; custom pixel icons instead of emojis
(tabs, day cards, checklist categories); logo in the header; Carla's pink icon variant; live two-phone
test on real iPhones. Ask him what names/inside jokes to use before writing them.
