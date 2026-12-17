# Intro + map artwork

Cartoon style (the logo stays pixel art). Made in ChatGPT from Youssef's photos; `character-sheet.png` is the
master every image copies. Originals are PNG here; `web/` has WebP versions (quality 82, 222–342 KB) ready for the app.

| File | What it is |
|---|---|
| `character-sheet.png` | Both of us, front + side, outfits. Reference only, not shown in the app |
| `intro-1-surf.png` | Scene 1: surfing a wave at sunset, limestone islands |
| `intro-2-swing.png` | Scene 2: rope swing over the jungle bay at sunset |
| `intro-3-cabanas.png` | Scene 3: Las Cabañas beach bar, piña coladas in coconuts, dolphins jumping |
| `map.png` | *(coming)* Cartoon route map: Cebu, El Nido, Siargao + Dubai inset, no labels |

All scenes are 1024×1536 portrait with calm sky at the top (title) and calm ground at the bottom (button).

## Agreed intro approach (hybrid)
- Each scene gets a ~5 s seamless video loop made in Higgsfield from these stills (first frame = last frame,
  ambient motion only: waves, swing, dolphins, hair; tiny camera moves). Clips will be added to `video/` here.
- The app's own code handles the swipe: swipe-up "Go" pill, swipe transitions between the 3 scenes, titles,
  final "Swipe to travel to the Philippines" with a plane taking off into the app.
- Show the WebP still instantly as the poster; play the muted, inline video loop on top once it's loaded.
- Reduce Motion, or no video yet → stills with light code animation. Never a black screen.
- Plays once per phone; Skip button; replay from Info. Service worker caches stills + clips for offline.
