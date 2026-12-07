# Voices (Gemini TTS) & `lines.json`

Model: `gemini-2.5-flash-preview-tts` (fallbacks: `gemini-3.1-flash-tts-preview`, `gemini-3.8-flash-tts`). Style is passed as prefix: `"<style>, say in <Language>: <text>"`. Tested voices: `Charon` — narrator; `Puck` — energetic (hare, host); `Fenrir` — growling (wolf); `Algenib` — deep raspy (bear); `Aoede` — sweet/cunning (fox); `Kore` — grandma. Other available voices: `Zephyr`, `Leda`, `Orus`, `Achird`, `Sulafat`, etc.

Line fields: `voice, style, ru, en` (spoken text), `sub_ru, sub_en` (subtitle display text; line breaks), `at` (start second), `max` (max slot duration), `semi` (pitch shift in semitones: hare +3, wolf −2, bear −3, fox +1; optional `semi_en`), `gain`.

`audio.py`: trims silence, shifts pitch, speeds up only if clip exceeds `max` (≤ 1.45×), ducks music under speech (−7.5 dB with ramps), writes `vox_<lang>.json` with actual intervals (used to generate subtitles).

Rules: (1) transcribe with Gemini after generation and verify every word; (2) if too long, regenerate shorter wording rather than over-speeding; (3) never let dialogue overlap the hero's singing; (4) spoken voice and on-screen captions must match word-for-word; (5) animate character mouth/jaw during their line window (in `...State` from the same `at`).
