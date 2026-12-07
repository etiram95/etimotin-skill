# `story.js` Architecture Map (Using "Kolobok" as Reference)

Section order inside `story.js` and what to do for a new cartoon. ENGINE = keep; STORY = rewrite.

| Block | Purpose | New Cartoon |
|---|---|---|
| `QS, VERT, PART, W, H, FPS, DUR` | format (`16:9` / `?fmt=v` `9:16`), reel part index, duration | ENGINE; update `DUR` |
| `S = {ru, en}[LANG]` | ALL on-screen strings + reel `hooks`, `part` labels | STORY: fill `ru` and `en` |
| `PARTS` | 4 `[t0, t1]` intervals for reels (≤ 20 s, 0.4 s overlap) | STORY |
| `T`, `VK`, `vel`, `U` | event timestamps; hero velocity keyframes -> path `U(t)` | STORY (run/walk style) |
| `hills, FLATS, ground, LOOPS, track` | terrain profile (flattened under scenes), loops, track | STORY / game style |
| `initWorld` | scene positions (`KH/HX...`), jumps, springs, collectibles, dust, shakes, `EV` events | STORY |
| `kState/kFace/drawKolobok` | hero state from `t` (pose, squash, face) and rendering | STORY (your hero) |
| `E, P, eye, stars` | outlined cartoon drawing primitives | ENGINE |
| `hareState/drawHare...drawFox` | NPCs: `state(t)` + rendering | STORY |
| `PAL, palAt, zoneF` | zone color palettes and smooth transition by world `x` | STORY (colors) |
| `setWorld/setLayer/viewX` | world camera and parallax layers (`f = 0.1...1.55`) | ENGINE |
| `drawSky/Far/Mid/Props/Terrain/Fg` | sky, mountains, hills/trees, props, terrain, DOF foreground | GAME STYLE (redraw motifs) |
| `glyph, fit, measure, letters, songLine, curSyl` | typography: outlined glyphs, width fitting, physical letters, song syllables | ENGINE |
| `initText/drawWorldText/drawSongTok` | text events (threat walls, sung lines, refrains) | STORY |
| `pathPts/atLen/drawFoxText` | curved ribbon text; stacked block in vertical mode | ENGINE + story |
| `badge, drawHUD` | game HUD (timer, counter, defeated list) | STORY (labels), ENGINE (layout) |
| `zoneCard/zoneCardV` | title & zone cards (`16:9` and `9:16`) | ENGINE |
| `drawIntroText/drawAM` | opening title, finale impact + scoreboard | STORY (copy) |
| `drawReel` | reel overlay: "Part N/4" pill, 2.4 s hook, "Part N+1 ->" | ENGINE |
| `camIntent` | camera intent per scene (wide, dialogue, flight, close-up) | STORY |
| `initCamera/camRaw/shakeAt/camAt` | critically damped spring (precomputed), shakes; vertical `z×0.8, y−100` | ENGINE |
| `LY, comp, SHUT` | offscreen layer canvases and per-layer screen-velocity motion blur | ENGINE |
| `renderAt(t)` | frame composition: sky -> far -> mid -> world -> hero -> world text -> foreground -> lighting -> UI -> finale -> vignette -> reel | ENGINE (call list = story) |
| `getEvents()` | audio sync points: `{t, type, ...}` + song syllables `syl` | ENGINE |

Rules: everything is a pure function of `t` (deterministic, any frame standalone); noise only via `hash()`; world-space text renders on a crisp dedicated layer; character `state(t)` stays separate from drawing; scene coordinates are derived from the hero's path, not placed by hand.
