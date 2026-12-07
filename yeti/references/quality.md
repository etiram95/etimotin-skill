# Quality Audit (`eti-motion`, Rule 3: Mandatory Refinement)

Draft -> critique -> fix root causes -> rebuild -> re-verify. Report verification statuses honestly: "verified in frames", "verified numerically", "not listened to".

1. **Test stills** before full render: 12–24 key moments -> contact sheet. Catches unreadable text, upside-down labels, HUD overlaps, `NaN` colors (black blobs), and out-of-frame clipping.
2. **Stream specs (`ffprobe`):** 1920×1080 (reels 1080×1920), `60/1` fps, `yuv420p` (not `yuvj420p`), frame count = duration × 60, stereo AAC, exact duration.
3. **Decode check:** `ffmpeg -v error -i f.mp4 -f null -` -> must output nothing.
4. **Full overview:** 1 fps contact sheet (`fps=1,scale=400:-1,tile=8x8`).
5. **Motion strips:** every 7th frame around cuts and peaks (jumps, hits, transitions, final blow) — catches sluggish pullbacks and unreadable impacts.
6. **Ending:** final frame stays legible; audio and visuals fade cleanly together.
7. **Numeric audio check:** section loudness, SFX jump above bed (are events buried?), `volumedetect` max ≤ −0.5 dB (AAC compression can push peaks to 0 dB — use headroom such as `volume=0.89` in reels).
8. **Independent review:** lightweight copy at 854×480 / 30 fps (< 18 MB) sent to a vision reviewer ("watch and listen, list timestamps"). Treat as hints only: vision models read on-screen text and drift on timestamps.
9. **Multilingual layout:** English strings are often longer — apply `fit()` everywhere, fit scoreboard to frame width, ensure closing title finishes animating on time.
10. **Reels:** hook never overlaps HUD or zone cards, keep bottom edge (Reels UI) free of critical info, show "Part N+1 ->" at the end, apply audio fades.
11. **Facing & limbs:** in every character scene, face, hands, held props, and pet gaze point at the target; zero left/right turn flicker.
12. **Drafts cheap:** render previews and checks at 960×540, 10–15 fps, trimmed to the target segment; run full quality only on the final build.
