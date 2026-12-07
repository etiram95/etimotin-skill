# Known Pitfalls & Fixes (Production Lessons)

- `ffmpeg zoompan` breaks clip duration (−60% on re-encoded footage). For punch-ins: cut window -> fixed `crop+scale` -> concat.
- MJPEG pipe yields `yuvj420p` -> always pass `-vf scale=in_range=pc:out_range=tv,format=yuv420p`.
- Blended palettes produce `rgb(...)` strings -> color parser must handle both `#hex` and `rgb()`, otherwise `NaN` turns grass/foliage black.
- Right-to-left curved text renders upside down -> "ribbon flowing from mouth": first letter leads, rotate `+π`. In narrow vertical frames, render as a text block instead.
- Narrow letters (e.g. `E`) clip behind neighbors when skewed with thick outlines -> avoid skew, add letter tracking.
- Wide palette transitions can bleed into the adjacent scene -> place zone boundary after the scene ends.
- `transition_glitch` and crossfades eat timeline duration -> recalculate timestamps from actual concatenated length.
- TTS clip duration ≠ time slot: measure actual speech bounds (envelope threshold) and regenerate a shorter take if needed.
- Gemini TTS occasionally drops a word -> always verify via transcription.
- Gemini video review: hallucinates sung lyrics (reads on-screen text) and compresses timestamps -> use only as hints.
- `zsh` does not split `$var` on whitespace and fails on unmatched globs `*` -> write shell scripts in `bash`.
- HuggingFace CDN (`cdn-lfs.huggingface.co`) may be unreachable in restricted networks -> skip HF-hosted local Whisper weights when blocked; API/Azure endpoints work.
- Noise filtered with double `hp()` sounds harsh -> add a gentle `lp(2)` on the noise bus.
- In reels, a zone card during the first 2.6 s clashes with the hook banner -> suppress zone cards in reel intros.
- AAC encoding raises peaks by 1–1.5 dB: `build.sh` applies `volume=0.89`; if `max_volume` still exceeds −0.5 dB, drop to `0.82`.
- Estimating word timestamps by character share in subtitles drifts when spoken differently ("Opus 5.5" vs "Opus five point five") and ignores pauses. Correct method: character share in *spoken* text mapped to cumulative voiced envelope (`voicedTime` in `extras/promo-host/story.js`).
- Never leave the screen blank while the host introduces a section: show a section title that fades out when the first element appears.
- Gemini TTS reads stage directions aloud if placed in `style` ("bark once, then call" gets spoken verbatim). Keep `style` strictly vocal ("As an excited cartoon dog"); put spoken words in the text field. If audio comes back empty (`finishReason OTHER`), `tts.py` retries up to 3 times; if it persists, rephrase the line.
- Short emotional lines are delivered slowly (with pauses): budget 1.5–2× your fast estimate and verify speech duration (trimming as in `audio.py`) before final assembly.
- `pad()` / instruments return tails longer than `dur`: multiply envelopes using `len(x)` or `dec(x, k)`, otherwise numpy throws a broadcast error.
- A camera tracking a moving object must read position from the same pure time function (`flightPos(t)`), not cached object state: call order within a frame otherwise creates a 1-frame lag.
- Vertical mode in 3D: when pulling the camera back, scale distance horizontally (`xz`) only, otherwise low-angle shots sink underground.
- `three.js`: ES modules fail to load from `file://` URLs -> bundle the classic UMD build `three.min.js` (last release with it is r159, `npm pack three@0.159.0`).
- Texture filtering: `NearestFilter` for magnification + `NearestMipmapLinearFilter` with mipmaps for minification — crisp pixels up close, zero shimmering at distance.

## Single Reel from Full Episode (2026-10-27)
- Never concat pre-cut part reels: they contain intro hooks, "Part N/4", and "Part N+1 ->". Render the full episode in vertical (`KFMT=v KPART=0`), then use `tools/one_reel.py` to speed up pauses (`×1.25–1.3`, `atempo` preserves pitch), keep dialogue/songs `1:1`, and recalculate subtitles.
- Gemini TTS EN mispronounces "Kolobok" (reads as Kookaburra) -> spell phonetically as `"Ko-lo-bok"`. Avoid ending `style` with `"quick"` as the model may speak it aloud.
- `ffmpeg alimiter` can miss float peaks > 1.0 in `audio_*.wav` -> normalize with `loudnorm` (`I=-16, TP=-1.5`). Check stereo peaks (`ebur128` true peak), not mono downmix (`-ac 1` sums channels and inflates peaks).

## Characters (Survival Ep. 1, 2026-10-27)
- Hero arms stayed behind the back across most of the video: `arm()` mapped positive angles forward, but poses used negative angles. Enforce one convention ("+ = toward face") for arms and legs + render a two-way pose sheet.
- Hero/dog facing was set manually per scene -> characters missed targets and the dog flickered left/right. Compute `dir` from target; turn only at path endpoints. See `eti-motion`, Characters section.
