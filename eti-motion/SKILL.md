---
name: eti-motion
description: "eti-motion — directing and motion design for animated videos: promos and ads, explainers, reels and shorts, kinetic typography, logo intros, product and UI videos, infographics, talking hosts, and cartoons. Three core rules: high quality by default, storyboarding before code (3–5 options per scene -> selection), and mandatory post-build refinement. Triggers: 'eti-motion', 'make a motion video', 'animate', 'promo video', 'animated reel', 'kinetic typography', 'logo animation'. Used by the Yeti skill."
metadata:
  version: "1.0"
  author: "Etiram"
  display_name: "eti-motion"
---

# eti-motion — Motion Video Directing

Built from production practice: the "Kolobok" cartoon (2D platformer, RU+EN, reels) and the "Yeti" promo (talking host). User brief constraints (aspect ratio, duration, style, audio) override the defaults below. A simple prompt is enough — make the directing decisions yourself.

## Rule 1. High Quality by Default

- **Format:** MP4 1920×1080 (vertical 1080×1920), 60 fps, H.264 `yuv420p`, 2-channel AAC. Release builds use full quality only; compressed copies are for review.
- **Motion:** nothing sits completely still and nothing jitters. Use easings (ease, overshoot), squash-and-stretch, spring camera physics (critically damped, never linear), and camera shake only on impacts.
- **Depth:** 4–6 parallax layers, foreground/background blur (DOF), and per-layer motion blur proportional to screen velocity.
- **Typography:** large, outlined; treat letters as physical objects (fall, grow, shatter); fit text to available width (`fit`) so it never clips outside the frame or hides behind social UI.
- **Sound:** every event has its own sound; music locks to the tempo grid, animation sync points land on beats; music ducks under voice; peaks ≤ −0.5 dB after AAC encoding.
- **Safe zones:** in vertical `9:16`, the bottom and right edges are covered by social app UI — keep key visuals higher and slightly left.
- **Rights:** original characters, melodies, and assets only. Game styles and mechanics are fine; copying third-party characters, logos, or music is prohibited.

## Rule 2. Directing Before Code

Write `STORYBOARD.md` before writing the first line of animation code.

1. **Thread** — one unifying idea holding the video together (e.g., for Kolobok: "alive while rolling"; for the promo: "one command -> a full cartoon", where the plumber host's pipes act as the pipeline).
2. **Options:** propose 3–5 distinct visual/camera solutions per scene (composition, framing, metaphor) -> pick one with a one-line rationale. Table format: `Scene | Options | Choice`.
3. **Shot cards** for the chosen options: camera, layers, on-screen text, audio, and beat sync points.
4. **Hook** within the first 1–2 s; for reels — story-driven parts ≤ 20 s, each starting with action and ending on a hook.

## Rule 3. Mandatory Post-Build Refinement

The first build is always a draft. Cycle: test stills -> critique -> fix root cause (never symptoms) -> rebuild -> re-verify. Complete at least one full refinement loop after the initial build.

- Render 12–24 test stills at key moments -> contact sheet; then full video at 1 fps; dense strips around cuts and impacts; inspect the final frame.
- Verify file specs (`ffprobe`), zero decode errors, and numeric loudness (`volumedetect`).
- An empty screen while someone speaks is a defect: show a title that fades out when the first visual element arrives.
- On-screen text appears slightly ahead of the spoken word (~0.15 s); subtitles align precisely to speech.
- Independent review: send a lightweight copy (< 18 MB) to another vision model as a hint only (vision reviewers often misread timestamps and hallucinate words visible on screen).
- Report honestly: what was visually verified in frames, what was checked numerically, and what was not listened to.

## Characters: Facing & Limbs (Mandatory)

- **One angle convention for all limbs.** Positive shoulder/hip angle = forward, toward the character's face. Write all poses in this same convention; after any rig edit, render a pose sheet facing BOTH right and left: hands, held props, flashlight beams, and pointing gestures must aim the same way as the face.
- **Facing direction is computed, not hardcoded:** `dir = sign(target.x - x)` — toward who they speak to, look at, hold, or touch. Every character has a target in every scene.
- **Hand actions stay on the face side:** scratching a wall, opening a door, shining a light — the object is in front of the character, never behind their back.
- **Turning is an event, never flicker:** characters turn only at path endpoints or for story reasons, with a 0.2–0.3 s transition; "pacing nervously" = walking with pauses and turns at the edges.
- **Hero + pet pair:** the pet looks at the hero or at the same target as the hero; when moving together, both face the same direction.
- Pre-render check: one test frame per scene showing characters and their target — verify "where they look, where hands point" as a dedicated checklist item.

## Drafts Cheap, Final Expensive

Render test stills, contact sheets, and verification clips at low resolution/frame rate: 960×540 (540×960), 10–15 fps, trimmed to the target segment with a fast preset. Full quality runs once after everything is verified. Never re-render the entire video at full quality just to inspect a small fix.

## Implementation Patterns

- **Determinism:** the entire video is a pure function `renderAt(t)` on Canvas; any frame can be rendered standalone; randomness only via `hash(n)`, never `Math.random()`.
- **Rendering:** Playwright captures frames -> piped to ffmpeg (`-f image2pipe -c:v mjpeg`, filter `scale=in_range=pc:out_range=tv,format=yuv420p`, `libx264` CRF 16).
- **Camera:** per-scene intent -> critically damped spring precomputed at 1/240 s steps -> `camAt(t)` + impact shakes.
- **Layers:** each parallax layer renders onto its own offscreen canvas; motion blur = multi-sample offset along the layer's screen velocity; DOF = `ctx.filter = blur(...)`.
- **Audio from visuals:** `getEvents()` outputs sync timestamps -> music and SFX synthesized in `numpy` directly on those timestamps.
- **Voice:** TTS -> silence trim -> pitch/tempo fit to slot -> music ducking. Verify spoken words via transcription.
- **Talking host:** mouth driven by voice amplitude envelope (60 samples/s), eyebrows and head nod driven by loudness, timed blinking, pose transitions over 0.3 s.
- **Word timing** (subtitles, callouts): word index fraction in the *spoken* text -> timestamp where the cumulative voiced envelope reaches that fraction (silences excluded).
- **Vertical (`9:16`):** same `renderAt` with format flag: tighter camera framing, reflowed HUD, top hook banner, "Part N+1 ->" outro badge.

Ready-to-run reference implementations: Yeti skill (`~/.claude/skills/yeti/template` for 2D platformer animation, `extras/promo-host` for talking host).
