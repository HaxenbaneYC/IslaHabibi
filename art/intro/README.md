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

## Agreed intro: anime story (supersedes the ambient-loop plan)
Silent-start story made in Higgsfield with Kling 4.5 (480p drafts, 9:16). Each clip starts on the matching still,
so the poster and the first video frame are identical and the swipe looks seamless.

1. **App opens** on `intro-2-swing` (frozen) with two chat bubbles: him: *"Ready to see the turtulas?"*
   (pet word, pronounced tur-TOO-las, never "turtles"), her: *"Sí, gordi"* 🥰.
2. **Swipe up** → `video/01-turtulas.mp4`: they say those two lines, camera tilts down to sea turtles.
3. → `video/02-surf.mp4`: surfing, he wipes out, she laughs.
4. → `video/03-cabanas.mp4`: piña coladas clink, dolphins leap, zoom out to a calm sunset.
5. Final frame holds with *"Swipe to travel to the Philippines"* → plane takes off → app opens.

Notes for the build
- Clips have AI audio (01 has the dialogue). iOS blocks autoplay with sound, so the first swipe is the user
  gesture that unmutes. Offer a mute toggle. Bubbles also show the lines as text.
- Cross-fade or cut between clips at their ends; preload the next clip while the current one plays.
- Plays once per phone; Skip button; replay from Info; Reduce Motion → stills + bubbles only.
- Service worker caches stills + clips for offline. Keep clips small (480p H.264, no re-encode needed).
- Videos are uploaded by Youssef into `art/intro/video/` (Higgsfield downloads are blocked from Claude's sandbox).
