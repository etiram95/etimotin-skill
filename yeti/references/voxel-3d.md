# 3D Cube World (`three.js`) — How "The Turnip" (Repka) Works

When the requested game style is volumetric (cube world, obby, voxels), copy `template-voxel/` instead of the 2D engine (working Turnip project: `story.js` is the 3D engine and rebuilds Turnip as-is; generate voices with `tts.py`). The rest of the pipeline is identical: `render.py`, `audio.py`, `tts.py`, `subs.py`, `build.sh`, `reels.sh`.

- **Setup:** bundled `vendor/three.min.js` (r159, MIT) and pixel font `fonts/PressStart2P.ttf` (SIL OFL, includes Latin & Cyrillic). WebGL renders to an offscreen canvas, copies the frame onto a visible 2D canvas, and draws the HUD overlay on top.
- **World:** 1×1×1 blocks using one `InstancedMesh` per block type (grass, dirt, stone, logs, planks, leaves, water...), procedural 16×16 pixel textures (`hash` noise), 6 face materials. Instance matrices (~15k blocks, very fast) are updated every frame — enabling wave-based world generation, cutaway dirt collapse, and growth rings under the giant turnip.
- **Lighting:** sun `DirectionalLight` with shadows (4096, bias −0.0004, normalBias 0.035) tracks the camera target; `HemisphereLight`; sky gradient texture, sun/moon arc, and fog color driven by time-of-day `todAt(t)` (timelapse = fast `tod`).
- **Characters:** articulated voxel boxes with 8×8 character-map face textures (blinking and open mouth swap rows). Hierarchy `root -> yaw -> lean` (pivot at feet) + limb/head hinges; poses via `stateOf(id, t)`. Mouths animate from voice amplitude envelope `lips_<lang>.js` (written by `audio.py`).
- **Camera:** `SHOTS` keyframes (position, target, fov; Catmull-Rom spline; callable keys for tracking), orbits, shakes; motion blur via 2–4 subframes during fast camera moves.
- **Slow-motion:** world time `WT(t)` runs at `×0.35` after the climax while camera and UI stay in real time.
- **Particles:** deterministic emitters (soil, fireworks, smoke) driven by `hash` ballistics.
- **Game UI:** "Generating World..." loading bar, team head hotbar, strength meter, chat lines `<Name> text`, "Achievement Unlocked" toast, and ending scoreboard.
- **Speed:** ~0.12 s/frame on Apple M1 (1920×1080, shadows, subframes) -> ~8 min per language.
