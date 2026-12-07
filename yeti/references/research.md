# Niche & Competitor Research (Before Scripting)

Validated on the survival niche (2026-10-27). Order from cheapest to deepest:

1. **User source docs** (PDFs/prompts): convert via `markitdown file.pdf` -> read only relevant sections (`grep`).
2. **Candidates:** `yt-dlp --flat-playlist --print "%(view_count)s|%(duration)s|%(channel)s|%(title)s|%(id)s" "ytsearch15:<query>"` and channel top list `.../@channel/videos` with `--playlist-end 40`, sorted by views.
3. **Outliers:** analyze views relative to the channel's median; extract title formulas.
4. **Detailed competitor plot breakdowns via NotebookLM** (free, transcript-based):
   - login: `notebooklm login --browser-cookies chrome`
   - `notebooklm create "<niche>"` -> `notebooklm use <id>` -> `notebooklm source add <youtube url>` (5–6 videos)
   - query one video at a time sequentially (never in parallel, without `--new`): `notebooklm ask -s <source_id> "Break down the plot... hook quoted, day-by-day, every number, twists, ending, devices" > research/<name>.md`.
5. **Fact-checking** — verify claims against primary sources (never rely on unverified model memory).
6. Output: `research/competitors.md` (plots + patterns), `viral.md`, then 3 pitch angles (science/rule, overarching mystery, location-inventory) -> 6 original story pitches in `PLOTS.md`. Never copy competitor characters or signature bits — extract the underlying structural formula only.
