# Reels: Story-Driven Cuts, Not Equal Slices

Never divide a video mechanically into 4 equal chunks. Cut **3 or 4** reels (or 1 "best-of" compilation, see below) strictly on narrative boundaries.

Each reel:
1. **First 1–2 s = action, not an intro.** Open on movement or conflict: impact, jump, siren, wave, sharp line. Never start on a title card, landscape pan, or "once upon a time". If the strongest beat sits mid-scene, trim the start so it lands on frame 1 and give one line of context in the top hook banner.
2. **One idea / one mini-arc** from setup to payoff or cliffhanger; 15–30 s (for longer 61–75 s vertical formats, compile the whole episode into one fast reel).
3. **End on a hook:** question, looming threat, "Part N+1 ->", or "Full episode on channel".
4. Visual beats change every 1.5–3 s inside the reel; pauses > 0.6 s are sped up (`tools/one_reel.py`).

How to pick boundaries: list storyboard events with timestamps and an action score (0–3) -> each part starts on a score-3 event -> ends at the nearest hook. Parts may overlap or run out of chronological order if the hook is stronger.

Implementation:
- Fairy-tale cartoons (`template/`, `template-voxel/`): `PARTS` in `story.js` defines 3–4 story intervals; `S.hooks` holds one hook per part; build with `./reels.sh`.
- One reel from the full episode: render full episode vertically (`KFMT=v KPART=0`) -> `tools/one_reel.py --seg "t0 t1 speed; ..."` (cherry-picked segments, sped-up pauses, recalculated subtitles).
- Narrated mode (`template-narrated/`): `reel.sh` takes line groups `G=[(first, last), ...]`, opens with the strongest action group, and ends with `"WHAT HAPPENS ...? FULL EPISODE ON THE CHANNEL"`.
- Sanity check: render the first frame of every reel as a still image — is something already happening on frame 1?
