# `template-narrated` — Voice-Driven Narrated Stories (Survival, Explainers, "What If")

Reference project: "Dam Break: 7 Days Trapped Inside a Water Tower" (EN, 6 min 16:9 + 72 s reel). Key difference from fairy-tale mode: **the timeline is driven by the voiceover**, rather than fitting voiceovers into fixed animation slots.

Files:
- `lines.json` — dialogue/narration lines `{voice, style, en, sub, pre}`; in `sub`, `*word*` = yellow highlight, `!word!` = red highlight (at most one colored word per phrase); `pre` = pause before a new day/scene.
- `tts.py en` -> `prep.py` (lays out lines sequentially using actual speech duration, 30 Hz amplitude envelope for word timing) -> outputs `timeline.js`, `vox_en.json`.
- `engine.js` (engine): hero rig (`POSES`, `walkPose`, held item), dog rig (`stand/walk/sit/lie/bark/sniff/alert/howl`), HUD callout cards, lined paper notebook, timer, counter, red banner, "DAY N — HH:MM" stamp, word-by-word karaoke subtitles, film grain, `SHOTS` camera/parallax/transitions (`wipe/zoom/slide/dark/cut`, never repeat the same type twice in a row), `9:16` reframing (focus band `fx`, `vz` + blurred backdrop).
- `story.js` (story): scene draw functions + shot list `S(at, draw, {tr, z, pan, cy, fx, vz})`; timing via `T0(id)` or `wt(id, 'word from sub')` (must match the SUBTITLE text, not the spoken spelling: `"40"`, not `"forty"`).
- `audio.py`: dark ambient bed driven by `mood` events (`calm/warm/tense/hush` — music drops nearly silent at the twist), ≤ 10 SFX, voice ducking, 2-pass `loudnorm` at −14 LUFS / TP −1.5.
- `reel.sh` — vertical reel built from selected line groups + end card; `thumb()` — thumbnail (`render.py stills -1` -> `stills_en/-01.00.jpg`).

Format rules: 5-act structure (hook -> common fatal mistake -> what actually happens with numbers -> what to do -> twist/question); visual change every 1.5–3 s; every named noun appears on screen within ±0.3 s; ≥ 3 cutaway diagrams; safety tips strictly well-known and safe; one colored word per phrase; keep subtitle zone clear of UI overlays.

Voice: Gemini TTS `Charon` EN ≈ 1.9 words/s (700 words ≈ 6 min). Always verify by transcription: the model drops short phrases ("No rise") and mangles numbers ("thirty-four" -> "three four") — spell numbers out in words and regenerate.
