🌐 **English** | [Azərbaycanca](README.az.md) | [Русский](README.ru.md)

# Yeti 2.0 (`yeti`) + `eti-motion`

**Yeti** is a production pipeline skill for Claude Code (and compatible AI coding agents) that turns a single prompt into finished animated videos, video-game-style fairy tales, long-form narrated survival/explainer stories, and vertical promo videos with a talking host.

It ships together with **`eti-motion`**, a directing and motion-design skill that enforces storyboarding (`STORYBOARD.md`) with 3–5 options per scene, multi-layer parallax animation, spring camera physics, and a mandatory post-build quality review loop.

> **Note on skill files:** The internal `SKILL.md` prompts and `yeti/references/` guides are written in Russian, while the output pipelines natively support bilingual **RU + EN** video and subtitle generation.

---

## Modes & Capabilities

| Mode | Template | Example Prompt | Output |
|---|---|---|---|
| **Fairy Tale × 2D Game** | `yeti/template/` | *"собери мультик по скиллу Йети: Колобок в стиле платформера"* | 2 full videos RU + EN (`1920×1080@60`), 3–4 story-driven vertical reels (`1080×1920@60`), `.srt` subtitles |
| **Fairy Tale × Cube 3D** | `yeti/template-voxel/` (`three.js`) | *"Йети: Репка в стиле кубического мира"* | 3D voxel-style videos RU + EN (`1920×1080@60`), reels, `.srt` |
| **Narrated Story (Hero + Dog)** | `yeti/template-narrated/` | *"Йети: ролик про выживание &lt;disaster&gt; × &lt;location&gt;"* | Long-form video (`1920×1080@30`), `9:16` reel, `.srt`, thumbnail |
| **Talking Host** | `yeti/extras/promo-host/` | *"Йети: промо с ведущим про &lt;topic&gt;"* | Vertical broadcast with voice-envelope lip-sync and word-synced subtitles |

---

## What's New in 2.0

- **Directing before coding (`eti-motion`)**: defines one unifying narrative thread, explores 3–5 visual/camera variants per scene, and writes `STORYBOARD.md` before any animation code.
- **Deterministic rendering**: frames are computed via a pure `renderAt(t)` function (no `Math.random()`, deterministic `hash()` noise), captured in headless Chromium (Playwright), and encoded with `ffmpeg` (`H.264`, `yuv420p`, `AAC`).
- **Built-in voice & procedural audio pipeline**:
  - Voiceovers via **Gemini TTS** (`tts.py`) with transcript verification so words are never dropped.
  - Procedural music and SFX synthesis in `audio.py` (`numpy`), synced to `getEvents()` timestamps and BPM, with automatic voice ducking and loudness normalization.
- **Story-driven vertical reels**: `reels.sh` and `tools/one_reel.py` build `9:16` reels that start with action in the first 1–2 seconds, speed up pauses, and end on a hook rather than splitting mechanically by time.
- **Cheap drafts, expensive final**: test stills and contact sheets render at reduced resolution and `10–15 fps` (`KDRAFT=1`), reserving full-quality rendering for the final build.
- **Unified character rig convention**: limb angles and facing direction are computed toward the target, preventing backward arms or flickering turns.
- **Niche & competitor research** (`yeti/references/research.md`): outlier detection (`yt-dlp`), competitor breakdowns via NotebookLM, and original plot ideation.

---

## Requirements

- **Claude Code** (CLI or desktop) or another agent supporting `SKILL.md` skills.
  > Frontier reasoning models (e.g., Claude Opus 5.5+) are recommended for long storyboards and multi-pass refinement. Lighter models work as well when following the templates and `yeti/references/quality.md` checklist strictly.
- **macOS or Linux** (tested on macOS Apple M1, 8 GB RAM).
- **System dependencies**: `ffmpeg`, `python3`, `playwright` (Chromium), `numpy`.
- **Google Gemini API key** (`GEMINI_API_KEY`) — required only for generating new Gemini TTS voiceovers and audio verification (free tier available via Google AI Studio).

---

## Installation (One-Time Setup)

1. Clone the repository and copy both skills into your Claude skills directory:

```bash
git clone https://github.com/etiram95/etimotin-skill.git
cd etimotin-skill

mkdir -p ~/.claude/skills
cp -R yeti ~/.claude/skills/yeti
cp -R eti-motion ~/.claude/skills/eti-motion
```

2. Install rendering dependencies (`ffmpeg` + `~/.yeti/venv` with `playwright`, `numpy`, and Chromium):

```bash
bash ~/.claude/skills/yeti/template/setup.sh
```

3. Set your Gemini API key (needed for new voiceovers):

```bash
echo 'export GEMINI_API_KEY="your_google_ai_studio_key"' >> ~/.zshrc
source ~/.zshrc
```

---

## Quick Verification

`yeti/template/` includes a complete working **Kolobok** project with pre-generated voice WAV files (`tts/*.wav`), so you can test the build pipeline even without a `GEMINI_API_KEY`:

```bash
cp -R ~/.claude/skills/yeti/template /tmp/kolobok
cd /tmp/kolobok
./build.sh ru
```

In ~4–5 minutes on an Apple M1, this produces:
- `kolobok_ru.mp4` (`1920×1080`, `60 fps`, `H.264 + AAC`)
- `subs_ru.srt` (timed subtitles)

To build vertical `9:16` reels as well:

```bash
./reels.sh ru
```

---

## Usage

Open Claude Code and run a prompt such as:

- **2D game-style fairy tale:**
  ```text
  собери мультик по скиллу Йети: Теремок в стиле платформера
  ```
- **3D voxel fairy tale:**
  ```text
  собери мультик по скиллу Йети: Репка в стиле кубического мира
  ```
- **Narrated survival story:**
  ```text
  Йети: ролик про выживание наводнение × маяк
  ```
- **Standalone motion directing (`eti-motion`):**
  ```text
  по eti-motion сделай промо-ролик про...
  ```

If no game style is specified, the agent selects one from `yeti/references/ideas.md`.

### Pipeline Stages

1. **Brief** — pick story/topic and game style, copy the matching template, track state in `NEXT.md`.
2. **Storyboard (`STORYBOARD.md`)** — central narrative thread, 3–5 variants per scene, shot cards, reel hooks.
3. **Animation (`story.js`)** — parallax layers, character rigs, camera physics, and `render.py stills` checks before full render.
4. **Voices (`tts.py`)** — Gemini TTS generation from `lines.json` and transcript verification.
5. **Audio (`audio.py`)** — procedural score and SFX synced to `getEvents()`.
6. **Build (`./build.sh` & `./reels.sh`)** — final `16:9` videos, `9:16` reels, and `.srt` files.
7. **Quality audit (`yeti/references/quality.md`)** — `ffprobe` checks, error-free decode, 1 fps contact sheet, `volumedetect` peak check (≤ −0.5 dB), and targeted fixes.

---

## Uploading Subtitles to YouTube

1. Open **YouTube Studio** → select video → **Subtitles**.
2. Choose language → **Add** → **Upload file** → **With timing**.
3. Upload `subs_ru.srt` (or `subs_en.srt` / `.srt` files from `reels/`).

---

## Repository Structure

```text
etimotin-skill/
├── README.md                         # English documentation (default)
├── README.az.md                      # Azerbaijani documentation
├── README.ru.md                      # Russian documentation
├── .gitignore
├── eti-motion/                       # Directing & motion skill (→ ~/.claude/skills/eti-motion)
│   └── SKILL.md                      # 3 core rules, character rig convention & techniques
└── yeti/                             # Main Yeti 2.0 skill (→ ~/.claude/skills/yeti)
    ├── SKILL.md                      # 9-stage pipeline instructions
    ├── references/                   # Guides & checklists
    │   ├── engine-map.md             # 2D engine map (story.js)
    │   ├── game-styles.md            # Game style recipes & mechanics
    │   ├── gotchas.md                # Lessons learned & edge cases
    │   ├── ideas.md                  # 30 fairy tales × game styles
    │   ├── narrated.md               # Voice-driven narrated mode guide
    │   ├── quality.md                # Mandatory QA checklist
    │   ├── reels.md                  # Story-driven vertical reel guide
    │   ├── research.md               # Niche & competitor research workflow
    │   ├── storyboard-example.md     # Complete storyboard example (Kolobok)
    │   ├── voices.md                 # Gemini TTS voices & lines.json schema
    │   └── voxel-3d.md               # 3D voxel template architecture (three.js)
    ├── template/                     # Working 2D template (Kolobok)
    │   ├── story.js, index.html      # Canvas animation (renderAt(t))
    │   ├── render.py                 # Playwright frame capture → ffmpeg
    │   ├── audio.py                  # Music, SFX & voice mixing
    │   ├── tts.py, lines.json        # Gemini TTS generator & script lines
    │   ├── subs.py                   # .srt subtitle generator
    │   ├── build.sh, reels.sh        # 16:9 and 9:16 build scripts
    │   ├── setup.sh, py.sh           # Environment setup
    │   └── tts/                      # Pre-generated sample WAVs for Kolobok
    ├── template-voxel/               # Working 3D three.js r159 template (Turnip)
    │   ├── STORYBOARD.md
    │   ├── fonts/                    # Press Start 2P (SIL OFL)
    │   └── vendor/                   # three.min.js r159 (MIT)
    ├── template-narrated/            # Narrated story template (hero + dog)
    │   ├── STORYBOARD.md
    │   ├── engine.js, story.js
    │   ├── prep.py, reel.sh
    │   └── fonts/                    # JetBrains Mono (SIL OFL)
    ├── extras/promo-host/            # Talking host template (lip-sync + studio)
    │   ├── GOSHA.md, STORYBOARD.md
    │   └── story.js, prep.py, lines.json, index.html
    └── tools/
        └── one_reel.py               # Single reel builder with pause speedup
```

---

## Content Rules & Third-Party Licenses

- **IP & stories**: folk tales are public domain; game genres are used strictly for mechanics and visual style without copying third-party characters, logos, music, or recognizable assets.
- **Bundled fonts & libraries**:
  - `three.js` r159 (`yeti/template-voxel/vendor/three.min.js`) — MIT License (`three.LICENSE`).
  - `Press Start 2P` and `JetBrains Mono` — SIL Open Font License (`OFL.txt`).

---

Author: **Etiram** · Version: **2.0**
