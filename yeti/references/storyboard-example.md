# KOLOBOK — 2D Platformer in "High-Speed Hills" Style (`eti-motion`)

Brief: animated cartoon where Kolobok rolls through a 2D Sonic-inspired world (checkered hill terrain, loops, springs, collectibles, parallax, speed), following the original folk tale (Grandpa & Grandma -> Hare -> Wolf -> Bear -> Fox eats him). Format: MP4 1920×1080, 60 fps, H.264/`yuv420p`, AAC. Duration ~64 s. All characters, world props, and music are 100% original (zero Sega assets or logos).

## Unifying Thread
**Kolobok is alive while rolling.** Speed is his superpower: every predator loses to momentum. The Fox wins not by strength, but by flattery: she convinces him to STOP. Editing grammar proves the thesis: the camera and parallax race continuously throughout the story, until the Fox scene where the world slows down for the first time — music drags like tape stopping, parallax freezes, HUD timer halts -> "SNAP!". His cumulative song ("I rolled away from Grandpa...") grows on the HUD like a defeated-boss checklist.

World: "Fairy Hills" — checkered earth, loops, and springs, but golden bagels instead of rings, birch trees and sunflowers instead of palms, carved wooden posts, cottage with shutters, and an onion dome on the horizon. Zones shift palettes: daylight -> twilight pine woods -> golden waterfall -> sunset.

## Scenes (Options -> Choice)

| # | Time | Options | Choice & Rationale |
|---|---|---|---|
| 1 Once upon a time | 0–6.4 | (a) title on black; (b) sky crane down through clouds toward cottage, handwritten sky title; (c) storybook opens into level; (d) pixel loading screen | **b** — establishes world depth immediately with continuous camera motion |
| 2 Baked | 6.4–11.2 | (a) grandma kneads dough; (b) flour letters "swept the barn, scraped the bin" swirl into a dough ball -> oven flash -> golden bun; (c) oven timer; (d) bun drops from cloud | **b** — typography literally becomes the hero |
| 3 Launch | 11.2–13.6 | (a) simply rolls away; (b) windowsill leap + colorful zone title card landing on the downbeat; (c) 3-2-1 countdown; (d) elders shouting | **b** — high energy, musical drop syncs with landing |
| 4 Hills | 12.8–19.2 | (a) flat run; (b) golden bagels + loop-de-loop + spring, camera tilts with slope; (c) chasing a butterfly; (d) platform hops | **b** — showcases high-speed platformer physics |
| 5 Hare | 19.2–28.8 | (a) hare drops from above; (b) threats fall as heavy red letters forming a wall, song syllables launch skyward, Kolobok spin-dashes through the wall and under the leaping hare; (c) chess boss; (d) speech bubbles | **b** — letters as physical obstacles, causal action |
| 6 Wolf | 28.8–38.4 | (a) repeat hare; (b) wolf lunges from woods, threat grows as "fang-letters", Kolobok bounces off a spring over the wolf and enters a loop — wolf flies off the top; (c) tunnel chase; (d) net trap | **b** — new mechanic (spring + loop), comedic gravity |
| 7 Bear | 38.4–48 | (a) bear chases; (b) roar drops giant letters, paw slam -> shockwave launches Kolobok flying across a waterfall, beehive drops onto bear's head; (c) bear sits; (d) honey trap | **b** — scale and big air, wide camera pullback |
| 8 Fox | 48–58.4 | (a) fox pounces; (b) pink ribbon of handwritten flattery wraps Kolobok and lifts him onto her nose; world, music, and timer slow down; (c) river crossing; (d) masked fox | **b** — visualizes the core thread: stopping = defeat |
| 9 SNAP! | 58.4–64 | (a) fade to black; (b) jaw snap -> black frame, giant "SNAP!" shatters into crumbs, then scoreboard "escaped: ..., fox ✗" and "The End"; (c) Game Over; (d) text moral | **b** — faithful fairy-tale ending, crisp final frame |

## Shot Cards (Summary)
- Camera: sky crane -> zoom into window -> launch behind Kolobok -> lead-ahead tracking, slope/loop tilt, subtle arc & push-in on speaker during encounters; impact shakes; slow-motion push-in to close-up DOF on Fox.
- Layers: sky/sun -> distant peaks & dome (0.1) -> clouds (0.15) -> birch hills (0.35–0.6) -> track, characters, bagels (1.0) -> foreground grass/flowers (1.5, DOF blurred). Per-layer motion blur proportional to screen velocity; Kolobok stays sharp while tracked and blurs during spin-dash.
- Typography: handwritten (`Marck Script`) for tale lines & fox flattery; red `Impact` for physical falling/growing threats; gold `Montserrat Black` for Kolobok's sung syllables synced to melody notes; italic `Montserrat Black` for HUD & zone cards.
- Audio: original 150 BPM score (folk pluck intro -> main theme -> minor key for Wolf -> heavy drums for Bear -> music box with tape-stop slowdown for Fox -> silence -> "SNAP!" -> closing cadence). SFX: pickups, jumps, spring, skid, letter thuds, spin-dash, jaw snap, roar, shockwave, beehive, ribbon, crunch.
- Sync points: beat drop at 11.2 = landing; letter impacts on beats; song syllables = melody notes; spin-dash 27.6 / spring 35.3 / paw slam 45.2 = accents; 58.4 "SNAP!" = music cutoff.

## Main Risk & Test
Render speed at 1080p60 with per-layer motion blur in headless Chromium and legibility of hand-drawn characters. Probe: render a few frames across varied scenes and measure per-frame time before launching the full render.
