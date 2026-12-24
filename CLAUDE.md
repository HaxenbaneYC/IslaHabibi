# Isla Habibi

Personal iPhone web app (PWA) for Youssef and Carla's Philippines trip, Wed 12 – Sat 22 May 2027
(Cebu → El Nido → Siargao). Built from the same playbook as Telos.

## How it works
- One self-contained page. **Edit `src/`, never `docs/index.html`.** `python3 build.py` writes `docs/`
  (index.html, sw.js with a fresh version stamp, manifest, `?v=` icon hash).
- `src/style.css`, `src/body.html` (markup), `src/app.js` (trip data: DAYS, FOOD, ACTS, CHK, HOTELS + UI),
  `src/sync.js` (GitHub sync), `src/travel.js` (travel times). `src/home.js` (the map home screen). Build wraps travel.js + app.js + sync.js + home.js + intro.js in one IIFE.
- Travel times: `BASE` at the top of `src/travel.js` holds the three starting points; a new hotel = change the name there and re-check the minutes
  of that block. Always "~", rounded to 5 min, looked up (sources in `art/TRAVEL.md`), never guessed; no reliable time = left out and listed in `NOTIME`.
  `DAYGO` follows the order of `DAYS`: adding or moving a stop means adding or moving its line. Tests check every card has one.
- Hosted on GitHub Pages: `main` / `docs` → https://haxenbaneyc.github.io/IslaHabibi/ (path is case-sensitive).
- Icons: `art/icon-pixel.png` (112×112 pixel-art master, snapped from ChatGPT art) → `python3 make_icons.py`.

## Intro (src/intro.js, spec in art/map/LANDING.md, changed by Youssef on 23 Dec: see its top section)
- Opening screen + YES slider: swipe **right**, from anywhere on the picture. The finger is the film's play head: it scrubs the first `SCRUB`
  seconds, letting go early rewinds, a full swipe (or a real flick past halfway) lets it run on with sound. A tap alone only hops the knob.
  The film ends on the map; the plane flies Dubai → Cebu and lands; the scooter film; its rising camera carries on into the map; then El Nido → Cebu → Siargao, "Let's go"
  (map about 12 s + film 7.5 s). A tap speeds the map up or ends the scooter film; Skip works.
- The opening screen is alive while it waits: words land and ripple letter by letter (`lively()`), picture breathes (`.in-scene`), sun glints, knob tugs.
  Youssef wants the motion in the text and controls, not cartoons drawn over the film. `hold()` settles
  the picture to exactly the film's size when a finger lands, so there is no jump.
- The propeller never stands still (Youssef, 23 Dec): `dubai-flight-first.webp` is frame 1 with the blades taken out, `fan.webp` the real blades, turned by CSS on the nose (`HUB`, `FANR`)
  until the swipe; the film's own first frames have the same turning blades. All of it comes from `python3 tools/fan.py` (needs opencv-python-headless).
- **Sound on iPhone needs a real tap; the end of a swipe does not count.** Any tap on the opening, or the "Tap for sound" button, calls `wake()`: propeller purr (`fan.wav`, Web Audio) while waiting,
  then both films speak. Without a tap the films play silently and keep the button up. Never unmute outside `sing()`: iOS stops the film. `sound*` in the tests imitate an iPhone.
- Opening film = `docs/intro/dubai-flight.mp4`, made with `python3 tools/fan.py`, which runs `tools/film.py` (notes in `art/film/FILM.md`). The tool makes every
  scrubbed frame a keyframe (needed for smooth seeking on iPhone) and writes the first still; `film_file` in the tests checks it was done.
- **No cut from film to map**: the film's last frame is the map at `ENDCAM`, and `home()` crops it the way `object-fit:cover` does, so `.in-full` must stay `object-position:50% 50%`.
  The map lies ready underneath and the film fades off it. The plane (`docs/map/plane.webp`, from `tools/map/plane.py`, `BOX` equal in both files) starts exactly on the one in the film,
  then shrinks. `hand_over` in the tests compares the two frames at three phone sizes. A new film needs a new ENDCAM/BOX/MID/TILT.
- Landing in Cebu = the scooter film, `docs/intro/landing.mp4` (`arrival()`; Youssef moved it here from Siargao): it grows out of the pin while the map behind it dives into `HILLS`,
  the greenest patch of the Cebu picture. `rise()`: the film's last frame (`landing-last.webp`, soft edges) shrinks and melts while the map zooms out from there (`S.rise`), one upward move.
  It plays in the same `<video>`, because iPhones only allow sound in an element a touch has started. Offline only that last frame shows, then the same rise. Reduce Motion: neither.
- `story(T)` is a pure function of the story time `T` (key times in `S`). One camera `{cx,cy,w}` in Web Mercator; every picture, pin and dot
  is placed from `docs/map/map.json` in `draw()`. `pick()` keeps at most 3 map pictures decoded; `limit()` keeps the view on the map.
- Speed (Youssef noticed lag, 23 Dec): the dotted route is one canvas (`route()`), soft picture edges are baked into the files (`python3 tools/map/feather.py` after any new map
  picture or `landing-last.webp`), no CSS masks or filters on the map, and nothing hidden or off screen may keep animating. `living_map` in the tests guards this.
- Living map: `docs/map/life.json` holds the spots for waves and palms, plus many `land` / `sea` places where a friend may turn up, each checked
  against the map pixels by `tools/map/life.py`. Things off screen don't animate.
- Friends (`gather()`, `fauna()`, `caught()`): capybaras and quokkas on land, dolphins and turtles at sea, about six, at random places far apart and
  clear of the signs. All there the moment the plane lands, and they stay until tapped: buzz, hearts, gone. When the last one is found a new
  group turns up elsewhere. Youssef does not want them popping in and out by themselves.
- Faces: `him/her.webp` plus closed-eye copies from `tools/map/blink.py`; sway and blink are CSS.
- Before that page the gift link plays Youssef's own video (his wish, 24 Dec 2026): a cover with one tap (an iPhone needs it for sound), no skip, once per phone, never inside the icon.
  The video is private and this repo is public: `GIFT_KEY=... python3 tools/lock_hello.py his-video.mov`, then build; only `docs/intro/hello.bin` (locked) is committed, never the open video.
  No hello.bin = no video, and `HELLO_ON = False` in build.py hides it again (only the `&test` address plays it). It plays one time only: he does not want a replay button. `&test` in the address plays it every time, with the stand-in `hello-test.mp4` while there is no real one. Any trouble leads to the next page. Test: `hello`.
- The gift link in an iPhone's browser never opens the app: `gate()` in intro.js shows only how to put it on the Home Screen, in the words of that Safari
  (27+: lines on the left, Share, View More; 26: dots on the right; older: Share in the bar; other apps: copy the link into Safari). The present waits inside the icon (Youssef's wish, 24 Dec 2026).
  A quiet 'Open it here' comes after 45 s. Computers, Android and addresses without `?gift=` go straight to the present. When a new iOS moves the buttons, change `steps`. Test: `add_first`.
- Vibration: Android really vibrates. An iPhone gives a web app only its one light system tick, one per tap: no strength, no double tick (checked Dec 2026).
  Since iOS 26.5 a switch flipped by code no longer ticks; only a finger on a switch does. So every button and row that should be felt carries `TICK` (app.js): a clear label over it
  that hands the finger's own tap to a hidden switch. Youssef feels it on his iPhone (24 Dec 2026). A handler that redraws its own button must wait a moment (`setTimeout 0`),
  or the switch is gone before it ticks. Tests: `tick` and `ticks` in tests/test_home.py.
- Opens by itself once per phone, only on a bare URL (`bareOpen` in app.js: `show()` writes the tab into the hash). Replay in Info.
  `LS.introSeen` = the number of the opening a phone has seen (`SEEN` in intro.js, same number in build.py): raise it for a new opening, or phones that saw the last one never see it. Tests that need the app itself open `#tab` URLs. Reduce Motion: no film, straight to the finished map.
- First open (about 15 MB with everything, film ready after ~6 s on 9 Mbps): the first picture is in the page itself, tiny and blurred (`--tiny`, `html.opening`), then sharp; the film downloads
  before the map pictures, the scooter film last. Swiped before the film is there: picture and propeller wait up to 10 s, then the map. `stock()` saves the map also on phones that skip the opening.
- Pictures live in the `isla-art` cache, kept across versions, so it works offline. `.mp4` is never cached.
- `docs/intro/swing.webp`, `map.webp` and `landing-first.webp` are from older openings and no longer used.

## Home screen (src/home.js, step 2 of LANDING.md; Youssef's choices of 23 Dec: "Island by island", real place names, a daily challenge)
- The app opens on the map (`#plan`): one island at a time, days are levels. `#list` is the plain day list (round button top right, "Back to the map" in the list). Tapping the first tab always goes to the map.
- `LV`: name, island, lon/lat per day. Levels sit on the real place, moved apart just enough for a thumb (Siargao most). A changed plan = change `DAYS`, `LV` and `DUEL` together: same order, 11 each.
- `layout()` fits the levels between the title and the island bar on any phone; `seat()` puts the two faces above or beside their level, where they cover nothing; `folk()` puts animals on free spots of
  `life.json` (they stay until tapped). `tests/test_home.py` checks at four phone sizes, on six kinds of day, that nothing covers a level or a name.
- Before the trip they wait in Dubai under the countdown sign (`headline()` in app.js: their own private countdown line if there is one); after it all levels have a star.
- `open(i)`: the camera flies there, the card slides up: `stopsHTML()` and `foodCard()` are shared with the list and the Food tab. Swipe down, ✕, Escape or a tap on the map closes it.
- The duel is a normal tick `d-1`..`d-11` with `win:'a'|'b'`, so it syncs, merges and survives like any other tick, also through a phone on an older version.
- Two pictures per island, let go as soon as another tab or the opening is on screen. Clouds (`to()`) hide the swap. The camera only runs while it flies. Pictures that failed on weak signal retry (`again()`).
- `Intro.kit` hands the drawings and small effects of the opening to this file: no copies.

## Data
- `localStorage['isla_v1']`: shared trip data `{v, ticks, check, custom, names:{a,b,t}, del:{'col/id':time}}`.
  Every item has `t` (last change); merge = newer item wins per id, tombstones in `del` beat older items.
  Loaded through `clean()` which drops anything malformed.
- `localStorage['isla_v1_prefs']`: this phone only (`me` = 'a' him / 'b' her).
- `localStorage['isla_v1_sync']`: token + repo. Token never goes in code, the repo or chat.
- Sync: `data.json` in the **private** repo `HaxenbaneYC/Isla-habibi-data` via the GitHub contents API.
  One fine-grained token (that repo only, Contents read/write). He pastes it once; the gift link (`&sync=<token>`, made on his phone, only when sync works) carries it to hers.
  Each link counts once (`cfg.link`), so an old Home Screen address never undoes a newer token. Pull on open,
  on return to foreground and every 45 s; push 2.5 s after a change; 409 → re-pull, merge, retry.

## Rules
- This repo is **public**: no tokens, nicknames, inside jokes or personal notes in code. Only the two first names may be in it,
  as the default profile names (Youssef decided this on 23 Dec 2026). A name changed with the pencil lives in the synced data.
- Her profile ('b') switches to the pink dolphin/mountain theme.
- Profile icons (`PET` in app.js): the blue quokka with goggles ('a') and the capybara with the flower ('b') from the opening film, drawn as SVG.
- Test before saying it works: `python3 build.py && python3 tests/test_app.py && python3 tests/test_intro.py && python3 tests/test_home.py`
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

## The tabs (23 Dec 2026, Youssef's decision)
- **Plan by days opens first, always.** He needs it while travelling. Each day has "See it on the map".
- **Map is its own tab and a real map** (`src/home.js`): drag in every direction, pinch, double tap, glide. One world from Dubai to Siargao.
  Tapping a day (number on the map or day bar) zooms out, flies there and zooms in, then opens that day's card. Zoomed out, each island is one sign.
  Never go back to swiping from island to island.
- `#plan` = day plan, `#map` = map. The five words they can rename do not include Map (`WTABS`).

## The present and our song (`src/song.js`)
- The app is a gift. First screen: a present "For Carla"; her tap opens it and is the tap an iPhone needs before it plays sound. There is no sound button.
- `docs/intro/tune-open.bin` (opening), `tune-soft.bin` (the same, quieter, under the film's voice) and `tune-app.bin` (inside the app) are mp4/AAC files locked with AES-GCM. **The key is never in this repo, in a commit or in a test.**
  It comes with the gift link `?gift=<key>&me=b`, stays in that phone's prefs, and without it the app simply has no song.
- **An iPhone only plays a song that is already loaded when the finger taps.** Started later, it stays silent: that was the bug Youssef heard in the web app (24 Dec 2026; in Safari it came and went, because there the file was sometimes saved).
  So `Song.ready()` holds the present back ("One moment…") until the song is there **and its player is ready** (`rs 4` in the status line). A download that breaks off starts again (`sure()`).
  The film loads after it, and that tap starts one player and nothing else. The side players are prepared 0.65 s later. A tap on the closed present wakes nothing.
  After 45 s without a song the present opens in silence, so nobody is stuck. Never start a player for the first time outside a tap: `start()` only lays a late song ready.
  `help()` shows "🎵 Tap for our song" once the song is loaded but not playing. `tap before open` in the status line = tapped before the file was there. Test: `song_late`.
- Plain media players in `#players`, no Web Audio and no `navigator.audioSession`. Levels are baked into the files, because a page cannot set the loudness on an iPhone.
  With the song on, both films stay muted and speak through `dubai-flight.m4a` / `landing.m4a`: a video with sound pauses every other sound. Without the gift key the films speak themselves. The `song` test imitates all of this.
- `&test` in the address shows one status line at the bottom (`Song.report()`): version, icon or browser, key, file, playing or paused, last error. Ask Youssef for a screenshot of it instead of guessing.
- The music plays by itself; the only switch sits at the very bottom of Info (his wish).
- Do not strip `?gift=` from the address: on the Home Screen an iPhone starts a fresh copy of the app from that address (the manifest is removed for it).
- `tune-app` loops whole (2:40, faded at both ends) at about -26 LUFS; `tune-open` -14.5, `tune-soft` -28. New song files must be locked with the same key (Youssef has it).

- Tapping a face gives hearts and a buzz, no sound. Drawn kiss sounds were tried and he found them unrealistic; only real recordings would do.

## Next up
**The clips stay out of the app** until he says the plan is final and "start working on it" (24 Dec 2026). Until then the plan is open and every button works; nothing hints at videos.
Then: his final plan goes in, and the clips by day. Still to test on real iPhones: song after the tap, Home Screen icon with song and sync.
Ideas not decided yet: secret missions, wheel, team goal (see the couples game he liked). Ask him first.

## After that: make it personal to the couple
Rename tabs, sections and labels in the couple's own words; custom pixel icons instead of emojis
(tabs, day cards, checklist categories); logo in the header; Carla's pink icon variant; live two-phone
test on real iPhones. Ask him what names/inside jokes to use before writing them.
