# Dubai flight film (v3, 23 Dec 2026)

`dubai-flight-v3.mp4`: 1080×1920, 24 fps, 12.4 s, engine and wind only, no voices. It replaces the scooter clip as the opening.

| Seconds | What happens |
|---|---|
| 0–2.2 | Business Bay garage: gate opens, propeller starts, wings fold down |
| 2.2–2.7 | Launch, into the orange propeller hub |
| 2.7–4.8 | The hub becomes the sun; the plane climbs over Dubai towards us |
| 4.8–8.6 | The camera circles the plane, the wing sweeps past, sun behind them |
| 8.6–9.8 | Up into a cloud |
| 9.8–12.4 | The cloud opens on the UAE map; the plane turns east |

## Wiring it in
1. Now `python3 tools/fan.py`: it keeps the propeller turning from frame 1, then runs film.py. (Was: `python3 tools/film.py art/film/dubai-flight-v3.mp4`, tested: works, 13.9 MB at crf 20; use about crf 25 to make it lighter).
2. `SCRUB=2` already fits: the finger opens the gate, starts the propeller and unfolds the wings; the full swipe is the launch.
   A tap alone must not play it.
3. `object-position` of `.in-full` was set for the scooter clip. This film is 9:16 with both faces near the middle: start from 50% 50%
   and check at 320, 390 and 430 px that both faces stay visible. Title over the gate, slider over the garage floor.
4. The film ends ON the map, so skip the app's own cloud transition after it. The last frame is this camera:
   centre lon 55.300, lat 25.205, 1.10° of longitude across the 9:16 frame. Start the map there (with the same cover crop)
   and there is no visible cut. Then fly Dubai → Cebu.
5. The map plane is `plane-top.png` (1080×1920 canvas, nose pointing right, same size and place as in the last film frame).
   Use it instead of the old plane, shrinking as the camera pulls back.
6. (Changed by Youssef later the same day: it now plays on landing in Cebu, and its zoom-out runs on into the map.) The scooter film `docs/intro/landing.mp4` ("Good morning, Philippines!") moves to the arrival in Siargao, after the last leg.
   Work outfits in Dubai, island outfits after landing.
7. Reduce Motion and offline: stills only, as now.

`orbit-raw-480p.mp4` is the untouched generated clip.
