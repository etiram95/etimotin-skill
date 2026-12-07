---
name: yeti
description: "Yeti — animated cartoons and motion videos from a single prompt: video-game-style fairy tales (2D platformers, 8-bit, beat-em-up; 3D voxel worlds/obby), narrated stories with hero and dog (survival 'disaster x location', 'what if' explainers), and talking hosts (promos, announcements). Outputs full 16:9 videos + story-driven 9:16 vertical reels + .srt subtitles + thumbnails, backed by niche and competitor research (NotebookLM, yt-viral). Triggers: 'yeti cartoon', 'make a cartoon with yeti', 'yeti: <story> in <game> style', 'yeti: survival story <disaster> x <location>', 'yeti: promo with host'. Best with Claude Opus 5.5+; requires eti-motion (bundled)."
metadata:
  version: "2.0"
  author: "Etiram"
  display_name: "Yeti"
---

# Yeti — Cartoons & Animated Videos

## Modes (Select Based on Prompt)

| Mode | Template | Example | Output |
|---|---|---|---|
| Fairy Tale × 2D Game | `template/` | "Kolobok" (platformer) | 2 full videos (RU+EN) 16:9@60 + reels + .srt |
| Fairy Tale × Cube 3D | `template-voxel/` (three.js) | "The Turnip" (Repka) | Same as above |
| Narrated Story (Hero + Dog) | `template-narrated/` | "Dam Break: 7 Days in a Water Tower" | Long-form 16:9@30 + 9:16 reel + .srt + thumbnail + publishing copy |
| Talking Host | `extras/promo-host/` | Yeti promo, Gosha the Plumber | Vertical video with envelope-driven lip-sync |

Shared references: `references/research.md` (niche & competitors), `references/reels.md` (story-driven reel cutting), `references/narrated.md` (narrated mode), `references/quality.md`, `references/gotchas.md`. Tooling: `tools/one_reel.py` (compile one vertical reel from segments of the full episode).

Cross-cutting rules (mandatory in all modes):
- **Drafts cheap, final expensive:** test stills and checks run at low resolution / 15 fps / trimmed segments (`KDRAFT=1` in `template-narrated`); full quality runs once for final export.
- **Characters face and act properly:** one angle convention (+ = toward face) for arms and legs, facing computed from target, turns only at path edges; render a two-way pose sheet after any rig edit (`eti-motion`, Characters section).
- **Story-driven reels:** 3–4 parts (or one hero cut), each opening with action in the first 1–2 s and ending on a hook — never slice mechanically into equal chunks (`references/reels.md`).
- **Verify voiceovers by transcription** — TTS occasionally drops words.

Narrated mode workflow: research (`references/research.md`) -> 6 story pitches -> selection -> `lines.json` -> `tts.py` -> `prep.py` -> `STORYBOARD.md` (`eti-motion`) -> scenes in `story.js` -> drafts -> `render.py events` -> `audio.py` -> final render -> `reel.sh` -> thumbnail. Details in `references/narrated.md`. The rest of this file covers the "fairy tale in video-game style" mode (the same pipeline applies to other modes).

## "Fairy Tale in Video-Game Style" Mode

Battle-tested pipeline validated on "Kolobok in Sonic-style Hills" (2 videos ~64 s + 8 reels + subtitles). Project template: `template/` next to this file — it works out of the box and rebuilds Kolobok as-is. A new cartoon = a copy of the template with the story layer rewritten.

## 0. Before Starting (Mandatory)

1. **Model.** Claude Opus 5.5 or newer is recommended (long storyboarding + large drawing code + verification loops). On lighter models, do not stop: briefly warn the user once that output quality may require more iterations, and proceed — model choice belongs to the user. The lighter the model, the more strictly you must follow the template and `references/quality.md`.
2. **eti-motion.** Load the `eti-motion` skill and follow its three rules: quality by default, directing before code (3–5 options per scene), mandatory post-build refinement. If missing, copy it from next to `yeti/`: `cp -R eti-motion ~/.claude/skills/eti-motion`.
3. **Environment.** `source <skill>/template/py.sh` finds a Python with `playwright` + `numpy` and `ffmpeg`. If missing, run `<skill>/template/setup.sh` once.
4. **Gemini API Key** for voices: `~/.claude/scripts/gem.py` (optional Keychain helper) or `export GEMINI_API_KEY=...` (Google AI Studio, free tier). Never print the key.
5. **8 GB RAM:** run heavy steps (rendering, audio) strictly one at a time; if `~/.claude/scripts/heavy.py` exists, run through it.

## 1. One-Command Brief

Extract the story and game style from the user's prompt. If no game style is specified, pick one from `references/ideas.md`. Defaults: 60–65 s, 150 BPM (1.6 s per bar), bilingual (`ru` + `en`) or target language, 3–4 story-driven reel parts. Story: original fairy tale (folk tales are public domain). **Games serve strictly as style and mechanics**: no third-party characters, logos, melodies, or recognizable assets (no Sonic rings, Mario mushrooms, or Creepers — build original analogs such as golden bagels instead of rings).

## 2. Project Setup

```bash
cp -R <skill>/template ~/yeti-projects/<slug>   # ASCII slug: turnip, teremok...
cd ~/yeti-projects/<slug> && rm -f tts/*.wav
```
Work in stages and update `NEXT.md` after each stage (what is done, next command) so work can resume seamlessly across session limits.

## 3. Directing Before Code

Write `STORYBOARD.md` following `eti-motion`: one unifying thread (for Kolobok: "alive while rolling" — the fox wins by making him stop; the world and music slow down), 3–5 distinct options per scene -> choice, shot cards (camera, layers, text, audio, beat sync points). Mark 3–4 story-driven reel segments (not equal slices: each opens with action in 1–2 s, covers one beat/thought, ends on a hook; `references/reels.md`) and a hook title per part. Reference example (Kolobok storyboard): `references/storyboard-example.md`.

## 4. Animation Code (`story.js`)

File map: `references/engine-map.md`. Summary:
- **Keep (engine):** utilities, camera (`camIntent` -> spring `initCamera` -> `camAt`), layers & `comp()` with per-layer motion blur, DOF filters, typography (`glyph`, `fit`, `letters`, `songLine`), zone cards (`zoneCard`/`zoneCardV`), HUD, `drawReel`, `renderAt`, `getEvents`, vertical mode `VERT/PART`, string table `S` (`ru`/`en`).
- **Rewrite (story):** `T` (timings), `VK` (hero speed), track/loops/jumps, zone palettes `PAL`, characters `draw*/...State`, props, `initWorld/initText`, `S.ru`/`S.en` strings, `PARTS`, `S.hooks`.
- Game style recipes: `references/game-styles.md`.
- **3D voxel/obby style:** instead of the 2D engine, use Three.js 3D: copy `template-voxel/` (working "Turnip" project), see `references/voxel-3d.md`.
- Everything is deterministic from `t`: zero `Math.random()`, only `hash()`.

Test stills: `KLANG=en $PY render.py stills 3 12.5 20 ...` -> contact sheet `ffmpeg ... tile=4x3` -> inspect and fix. Vertical check: `KFMT=v KPART=2 ...`.

## 5. Voices (Gemini TTS)

`lines.json`: for each line define `voice, style, ru, en, sub_ru, sub_en, at, max, semi, gain` (see `references/voices.md`). Then run `$PY tts.py ru && $PY tts.py en`. **Verify words by transcription** — the TTS model sometimes drops short words. Never cram long lines using > 1.45× speedup; regenerate a shorter phrasing matching on-screen text.

## 6. Audio

`audio.py`: shared synthesis engine; rewrite the score section (`section(t0, t1, chords, style, melody)`, song melodies aligned to syllables from `getEvents()`), and add branches in `sfx()` for new event types. Check mix balance numerically (`volumedetect`, SFX spike over background at events), not by guessing.

## 7. Build

```bash
./build.sh ru en     # events -> voice -> audio -> frames -> MP4 + subs_<lang>.srt   (~4 min/lang on M1)
./reels.sh ru en     # 3–4 story-driven reels per language (PARTS) + .srt per reel  (~7 min)
```

## 8. Mandatory Verification (`eti-motion`, Rule 3)

The first build is a draft. Checklist: `references/quality.md`: `ffprobe` (1920×1080 / 1080×1920, 60/1, `yuv420p`, AAC, exact duration), clean decode with zero errors, 1 fps contact sheet, dense frame strips around cuts, final frame check, `max_volume` ≤ −0.5 dB, and optional lightweight (< 18 MB) review copy via Gemini as a hint only (vision models tend to read on-screen text and misplace timestamps). Fix root causes -> rebuild -> re-verify. Report statuses honestly: visually checked in frames, verified numerically, or not listened to.

## 9. Delivery

`<slug>_ru.mp4`, `<slug>_en.mp4`, `subs_ru.srt`, `subs_en.srt`, `reels/<slug>_<lang>_part1..N.mp4` (`N = 3–4`) + `.srt`. Remind the user how to upload timed subtitles (YouTube Studio -> Subtitles -> Upload file -> With timing). Known pitfalls and fixes: `references/gotchas.md`.

## Extra: Talking Host

The skill promo video (Gosha the Plumber hosting a live stream, vertical `9:16`, envelope-driven lip-sync, word-by-word subtitles, dynamic monitor content synced to lines) lives in `extras/promo-host/`: `prep.py` lays out lines sequentially and writes `timeline.js` + `lips.js`; `story.js` renders the studio, host, and monitor. Ideal for announcements and explainers: copy next to `template/` (reuses its `render.py`, `audio.py`, `tts.py`, `build.sh`) and run `KFMT=v ./build.sh en` (or `ru`). Replace `SCR.*` screen scenes and `img/` assets (extract sample frames with `ffmpeg`) for your topic.
