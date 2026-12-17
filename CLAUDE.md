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
- Test before saying it works: `python3 build.py && python3 tests/test_app.py`
  (320/360/390/430 px no sideways scroll, persistence, two-phone sync against a fake GitHub, corrupt data).
- Phone rules: 44 px taps, undo for destructive taps, escape user text.

## Not done yet
- Logo in the header, Carla's pink icon variant, live two-phone test on real iPhones.
