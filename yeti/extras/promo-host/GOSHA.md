# Gosha the Plumber — Character Spec (Do Not Alter)

Original character (not Nintendo): vertical `1080×1920` live-stream host. Three episodes share identical rendering: `ep0` (Yeti promo, RU), `ep1` (EN), `ep2` "Turnip" (EN) — `drawHost` is byte-identical.

## Creating a New Episode With Zero Drift
1. Copy **ep2_turnip_en/** as a whole template (`cp -R ep2_turnip_en gosha_ep3`). Delete `tts/*.wav` and rewrite `lines.json`.
2. **Do not modify** in `story.js`: `drawHost`, `POSES`, `REST`, `glove`, `drawArm`, `ell`, `drawDesk`, `lipAt`, constants `OL, HX=540, HY=1350, SX/SY/SW/SH` (monitor bounds), or studio background (brick wall, green pipes, pressure gauge, valve, mic, badge `"GOSHA THE PLUMBER"`, `"LIVE"` + viewer counter). Only update `SCR.*` monitor scenes, `img/` screenshots, and dialogue lines.
3. Voice — Gemini TTS: `voice: "Puck"`, `semi: 0`, `gain: 1.0`, `style` **verbatim**:
   - EN: `As an energetic, friendly cartoon plumber hosting a live tech stream, warm, fun and upbeat`
   - RU (promo): `As an energetic, friendly cartoon plumber hosting a live tech stream, fast, warm and fun`
   Never put physical actions inside `style` — TTS will read them aloud.
4. Build: `tts.py <lang>` -> `prep.py` (sequential lines + `lips.js`, 60 Hz mouth envelope) -> `build.sh` (`KFMT=v`). Verify words via transcription.
5. Visual check: compare a frame side-by-side against `reference_frames/ep2_9s.png` — silhouette, colors, and positions must match.

## Visual Specs (From Code)
- Orange hard hat `#ff8a1f`/`#d9650a` with white badge & blue wrench; skin `#f7c49c`, blush `#f4a07e`/`#e8a07e`.
- Large blue eyes, thick dark-brown mustache `#4a2a12`/`#5a3418`, potato nose.
- Yellow shirt `#f2b631`, teal overalls `#1f9a92` with straps & buttons, white gloves.
- Outline `#1b1530` (thick). Poses: `rest, wave, open, pointUp, one, two, type, thumb, present, pointDown` — 0.3 s smooth transitions.
- References: `reference_frames/*.png`.
