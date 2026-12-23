# Landing screen + journey map (approved by Youssef, 23 Dec 2026)

## Changes by Youssef after trying it (23 Dec 2026). These win over the text below.
- The swipe goes to the right and moves the film with the finger until it is complete; a tap on YES alone does nothing.
- The opening screen itself is animated while it waits.
- The app opens on a new clip of the two flying, `docs/intro/dubai-flight.mp4` (from `art/film/dubai-flight-v3.mp4`, see `art/film/FILM.md`). It ends on the map, so there are no clouds in between, and the map goes on from there:
  Dubai → Cebu → El Nido → Cebu → Siargao. The Siargao zoom-out opening is gone.
- The map plane is `art/film/plane-top.png`. The scooter film ("Good morning, Philippines!") plays when they land in the Philippines (Cebu);
  its camera zooms out and that goes straight on into the map, then the island hops follow.
- The whole map is alive. Capybaras and quokkas on the islands, dolphins and turtles in the sea, at random places far apart;
  tapping one gives a buzz and it vanishes.
- The faces are animated.

This replaces the swing-still opening and the old `docs/intro/map.webp` in `src/intro.js`.
Approved look: `art/map/1-Dubai.jpg` … `4-Siargao.jpg`. Match them (pins, plane, dotted route, labels, clouds, boats).

## Screen 1: landing
- Full screen, `docs/intro/landing-first.webp` (it is frame 1 of the film, so starting the film is seamless).
  `object-fit:cover`; the film is 2:3, so check on 390×844 that both riders stay fully visible and adjust `object-position`.
- Copy, exactly: title **Ready for the adventure?** · swipe control with a round knob that says **YES** ·
  hint under it **Swipe to travel to the islands!**
- The knob follows the finger (swipe up), springs back if released early, haptic tick when it completes.
  A plain tap on YES must work too. Small Skip button, top right, inside the safe area.

## Screen 2: film
- On YES play `docs/intro/landing.mp4` (7.6 s, H.264 + AAC, 512×768) with sound. (Corrected 23 Dec: iOS wants a tap, a swipe is not enough, hence the "Tap for sound" button. The clip's sound was raised to about -16 LUFS; picture untouched.)
  They ride and shout "Good morning, Philippines!", sun flash, then the camera rises until they are a dot on the road.
- If play() is refused, retry muted; if that fails, go straight to screen 3.

## Screen 3: the camera keeps rising into the map
1. Hold `docs/intro/landing-last.webp`, keep zooming out, soft clouds sweep past and hide the cut.
2. Clouds open on **Siargao**, then one continuous zoom out: Siargao → Siargao wide → Philippines.
3. Travel to **Dubai** (clouds again), pin with the two faces. Plane takes off and flies Dubai → Cebu, camera following.
4. Then Cebu → El Nido → Cebu → Siargao, each leg drawing itself, haptic per landing, label pops in.
5. Button **Let's go 🏝️** opens the app. Total 12–15 s; a tap speeds it up; Skip always works.

## Map engine
- `docs/map/map.json` has the box of every image and the exact place coordinates in Web Mercator (`merc`).
  Never place anything by eye: x = (merc.x − cam.x) × scale. Dubai → Cebu is a great circle; compute it in lon/lat, then project.
- One stage, nested images, one camera {cx, cy, width}. Zoom interpolates log(width). Transform/opacity only.
- Show an image only when it is between about 0.25× and 5× the screen width, fade it in over its parent, and feather its edges
  with a CSS mask (~6%) so no seam shows.
- Limits: `flight.webp` is only 0.1156 tall in merc, so on a portrait phone the view height must stay ≤ 0.112 (never show the whole
  Dubai–Cebu flight at once; follow the plane) and cy is clamped so no empty edge shows.
- iPhone memory: decode at most 3 map images at a time; drop the ones out of range.
- Waves are painted into the images. Add slow life on top: drifting clouds, boats bobbing, a faint moving light over the sea.
- Afterwards the map can be dragged and pinched inside those limits. It is not a maps app: no deep zoom.

## Offline
Service worker: precache `map.json`, the faces, the two landing stills; cache the map images after first load, so it works on the boat.
`.mp4` stays network only; offline → stills and the map.

## Reduce Motion
Landing still → simple fade → Philippines map with the route already drawn.

## Credits (required, put in the Info tab, small)
Satellite: EOxCloudless 2024 (https://cloudless.eox.at) by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2024,
CC BY-NC-SA 4.0. Terrain: data © OpenStreetMap contributors and others, rendering © EOX. Maps are edited versions; non-commercial use only,
and the edited images in `docs/map/` carry the same CC BY-NC-SA 4.0 licence.

## Step 2, only after Youssef approves step 1
The same map becomes the home screen: trip days are numbered levels on the route, faces stand on today's stop
(Dubai with the countdown before the trip), tapping a stop opens that day. Ask him about names, sounds and rewards first.

Built on 23 Dec 2026 in `src/home.js`. Youssef's choices after two mockups: **island by island** (not one long map), **real place names**
(1 Mactan, 2 Laya, 3 Big Lagoon, 4 Matinloc, 5 Nacpan, 6 Cloud 9, 7 Coconut Road, 8 Daku, 9 Sugba Lagoon, 10 General Luna, 11 Dubai),
and as duel **one small challenge a day**: tap who won, the score syncs. Past days get a star. No sounds on the map so far.

Images are made by `tools/map/geo.py` (downloads tiles) and `tools/map/paint2.py` (paints them). No need to rerun them.
