> **Superseded for the opening and the map:** see `art/map/LANDING.md`. The rest is background.

# Intro + map artwork

Cartoon style (the logo stays pixel art). Made in ChatGPT from Youssef's photos; `character-sheet.png` is the
master every image copies. Originals are PNG here; `web/` has WebP versions (quality 82, 222–342 KB) ready for the app.

| File | What it is |
|---|---|
| `character-sheet.png` | Both of us, front + side, outfits. Reference only, not shown in the app |
| `intro-1-surf.png` | Scene 1: surfing a wave at sunset, limestone islands |
| `intro-2-swing.png` | Scene 2: rope swing over the jungle bay at sunset |
| `intro-3-cabanas.png` | Scene 3: Las Cabañas beach bar, piña coladas in coconuts, dolphins jumping |
| `map.png` | Cartoon route map, no labels. Approx. pin anchors as fraction of width/height: Dubai inset (0.16, 0.10) · El Nido (0.13, 0.45) · Cebu/Mactan lechon resort (0.52, 0.57) · Siargao surfer + boardwalk (0.80, 0.58). Fine-tune by eye |

All scenes are 1024×1536 portrait with calm sky at the top (title) and calm ground at the bottom (button).

## Agreed intro: cinematic anime journey (~60 s, Kling 4.5 480p drafts, 9:16)
App opens frozen on `intro-2-swing` with chat bubbles: him *"Ready to see the turtulas?"* (pet word, said
tur-TOO-las, never "turtles"), her *"Sí, gordi"* 🥰. Swipe up → the film plays shot by shot (swipe or auto-advance).

| # | File in `video/` | Shot | Mood |
|---|---|---|---|
| 1 | `01-turtulas.mp4` | Swing, the two lines spoken, tilt down to sea turtles (starts on intro-2-swing) | sweet |
| 2 | `02-island-hop.mp4` | Bangka through El Nido cliffs, cliff jump, underwater turtle | fun/challenge |
| 3 | `03-tarzan.mp4` | Vine swing, he hits a tree, machete through vines | challenge |
| 4 | `04-monsters.mp4` | Vine monsters, back-to-back pistols, monsters burst into leaves/fireflies | action |
| 5 | `05-surf.mp4` | Surfing, he wipes out (starts on intro-1-surf) | fun |
| 6 | `06-coconut-road.mp4` | Golden-hour scooter on Siargao's palm road | chill |
| 7 | `07-transformation.mp4` | She spins on the beach, outfit → her mint/chocolate stripe dress (start + end frames from ChatGPT) | magic |
| 8 | `08-stars.mp4` | Night boardwalk, fireflies, she's in the dress | romance |
| 9 | `09-dolphin-ride.mp4` | Dawn dolphin ride, leap across the sun → hold for "Swipe to travel to the Philippines" | epic |
| 10 | *(built in code, no video)* | After the swipe: fly-to-map transition made in the app, see below | handover |

## Fly to the map (code, not a generated clip — saves credits, stays sharp)
Triggered by the swipe on the held dolphin frame ("Swipe to travel to the Philippines").
1. Freeze the last dolphin frame as a still (or the clip's poster). The text button fades out.
2. 0–0.9 s: the still scales up toward the moon (transform-origin on the moon), slight upward drift, a white/gold
   bloom grows from the moon and fills the screen. A few soft cloud PNGs/CSS blurs slide past the camera.
3. 0.9–1.3 s: cross-fade the bloom into `map.png`, which starts at ~3.5× scale centred on the Dubai inset
   (0.16, 0.10), so it feels like flying down onto Dubai.
4. 1.3–2.4 s: ease the map out to 1× (cubic-bezier(.2,.8,.2,1)), slight rotation settle (−3° → 0°).
5. 2.4 s+: the dotted route draws itself (SVG stroke-dashoffset) Dubai → Cebu → El Nido → Cebu → Siargao → home
   using the README pin anchors; then the avatars hop onto today's node and the game map UI fades in.
- transform/opacity only, 60 fps on iPhone; haptic tick when the route lands on each island.
- Reduce Motion: plain 400 ms cross-fade from the still to the map, route shown already drawn.
- Skip button skips to step 5's end state.

## How the app opens after the film: the map is a game
The last video frame equals `map.png`, so the app fades in on the identical map (no visible cut), then:
- The dotted route draws itself Dubai → Cebu → El Nido → Siargao → home.
- **Level map like a mobile game world map**: each trip day is a "level" node on the path, numbered.
- **Their two avatars** (small cartoon heads from the character sheet) stand on the current level; before the trip
  they wait at Dubai with a countdown ("146 days to the turtulas"); during the trip they hop to today's node.
- Levels unlock as days arrive; tapping a level opens that day's plan (existing day view).
- **Stars per level** (0–3) from that day's ticked activities/food in the synced data, game-style.
- Bottom carousel of day cards stays in sync with the selected node.
- Ask Youssef before choosing names, sounds and rewards (taste decisions).

## Build notes
- Clips have AI audio (01 has the dialogue). iOS blocks autoplay with sound: the first swipe is the gesture that
  unmutes. Mute toggle. Bubbles also show the lines as text.
- Preload the next clip while one plays; cut/cross-fade between clips.
- Plays once per phone; Skip; replay from Info; Reduce Motion → stills + bubbles only.
- Service worker caches stills + clips for offline. Clips are 480p H.264, keep as is.
- Youssef uploads clips into `art/intro/video/` (Higgsfield downloads are blocked from Claude's sandbox).
