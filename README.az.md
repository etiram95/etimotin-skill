🌐 [English](README.md) | **Azərbaycanca** | [Русский](README.ru.md)

# Yeti 2.0 (`yeti`) + `eti-motion`

**Yeti** — Claude Code (və uyğun AI agentlər) üçün hazırlanmış skildir. Tək bir əmrlə tam animasiyalı videolar, videooyun üslubunda nağıllar, səsləndirilmiş uzun hekayələr və danışan aparıcılı şaquli promo çarxlar yaradır.

Komplektə məcburi **`eti-motion`** rejissorluq skili də daxildir: o, kod yazmazdan əvvəl hər səhnə üçün 3–5 variantlı kadr planı (`STORYBOARD.md`), çoxqatlı parallaks animasiya, yay fizikalı kamera və ilk yığımdan sonra məcburi keyfiyyət yoxlaması dövrünü təmin edir.

> **Qeyd:** Skilin daxili `SKILL.md` təlimatları və `yeti/references/` sənədləri rus dilində yazılıb, lakin render konveyeri **RU + EN** dillərində video və altyazı generasiyasını birbaşa dəstəkləyir.

---

## İş rejimləri

| Rejim | Şablon | Əmr nümunəsi | Nəticə |
|---|---|---|---|
| **Nağıl × 2D oyun** | `yeti/template/` | *«собери мультик по скиллу Йети: Колобок в стиле платформера»* | 2 tam video RU + EN (`1920×1080@60`), 3–4 mənalı reels (`1080×1920@60`), `.srt` altyazılar |
| **Nağıl × kubik 3D** | `yeti/template-voxel/` (`three.js`) | *«Йети: Репка в стиле кубического мира»* | 3D voksel üslubunda video RU + EN (`1920×1080@60`), reels, `.srt` |
| **Səsli hekayə (qəhrəman + it)** | `yeti/template-narrated/` | *«Йети: ролик про выживание &lt;fəlakət&gt; × &lt;məkan&gt;»* | Uzun video (`1920×1080@30`), `9:16` reels, `.srt`, üz qabığı |
| **Danışan aparıcı** | `yeti/extras/promo-host/` | *«Йети: промо с ведущим про &lt;mövzu&gt;»* | Səs zərfinə uyğun lip-sync və sözbəsöz altyazılı şaquli efir |

---

## 2.0 versiyasının əsas imkanları

- **Koddan əvvəl rejissorluq (`eti-motion`)**: əvvəlcə vahid süjet xətti qurulur, hər səhnə üçün 3–5 kompozisiya/kamera variantı hazırlanır və yalnız bundan sonra animasiya kodu yazılır.
- **Deterministik render**: bütün kadrlar xalis `renderAt(t)` funksiyası ilə hesablanır (`Math.random()` yoxdur, səs-küy yalnız `hash()` ilə), headless Chromium (Playwright) vasitəsilə çəkilir və `ffmpeg` (`H.264`, `yuv420p`, `AAC`) ilə yığılır.
- **Daxili səs və musiqi mühərriki**:
  - **Gemini TTS** (`tts.py`) ilə səsləndirmə və sözlərin düşməməsi üçün transkripsiya yoxlaması.
  - `audio.py` (`numpy`) içində `getEvents()` zaman nöqtələrinə və BPM ritminə bağlı proqramlı musiqi və SFX sintezi, səsin altında musiqinin avtomatik zəiflədilməsi.
- **Mənalı reels montajı**: `reels.sh` və `tools/one_reel.py` `9:16` videoları zamanla mexaniki bölmək əvəzinə ilk 1–2 saniyədə hərəkətlə başlayır, fasilələri sürətləndirir və maraqlı qarmaqla bitirir.
- **Ucuz qaralama, keyfiyyətli final**: test kadrları və kontakt vərəqləri aşağı ölçüdə və `10–15 fps` (`KDRAFT=1`) ilə çıxarılır, tam keyfiyyət isə yalnız yekun yığımda işlənir.
- **Vahid personaj riqi qaydası**: qol/ayaq bucaqları və baxış istiqaməti hədəfə görə hesablanır, tərs dönən əllər və titrəmə olmur.
- **Nişa və rəqib araşdırması** (`yeti/references/research.md`): `yt-dlp` ilə trend videoların tapılması, NotebookLM ilə rəqib süjetlərinin təhlili.

---

## Tələblər

- **Claude Code** (CLI və ya desktop) və ya `SKILL.md` dəstəkləyən digər AI agent.
  > Uzun rejissorluq və kod generasiyası üçün güclü modellər (məsələn, Claude Opus 5.5+) tövsiyə olunur. Sadə modellərdə `yeti/references/quality.md` yoxlama siyahısına daha sıx əməl etmək lazımdır.
- **macOS və ya Linux** (macOS Apple M1, 8 GB RAM üzərində yoxlanılıb).
- **Sistem paketləri**: `ffmpeg`, `python3`, `playwright` (Chromium), `numpy`.
- **Google Gemini API açarı** (`GEMINI_API_KEY`) — yalnız yeni səsləndirmə və səs yoxlaması üçün lazımdır (Google AI Studio-da pulsuz kvota mövcuddur).

---

## Quraşdırma (bir dəfə)

1. Repozitoriyanı klonlayın və hər iki skili Claude-un skills qovluğuna köçürün:

```bash
git clone https://github.com/etiram95/etimotin-skill.git
cd etimotin-skill

mkdir -p ~/.claude/skills
cp -R yeti ~/.claude/skills/yeti
cp -R eti-motion ~/.claude/skills/eti-motion
```

2. Render mühitini quraşdırın (`ffmpeg` + `playwright`, `numpy` və Chromium olan `~/.yeti/venv`):

```bash
bash ~/.claude/skills/yeti/template/setup.sh
```

3. Gemini API açarını əlavə edin (yeni səsləndirmələr üçün):

```bash
echo 'export GEMINI_API_KEY="google_ai_studio_açarınız"' >> ~/.zshrc
source ~/.zshrc
```

---

## Sürətli yoxlama

`yeti/template/` qovluğunda hazır **Kolobok** layihəsi və səs faylları (`tts/*.wav`) artıq var — ona görə ilk testi `GEMINI_API_KEY` olmadan da işə sala bilərsiniz:

```bash
cp -R ~/.claude/skills/yeti/template /tmp/kolobok
cd /tmp/kolobok
./build.sh ru
```

Apple M1-də təxminən 4–5 dəqiqəyə bunlar yaranacaq:
- `kolobok_ru.mp4` (`1920×1080`, `60 fps`, `H.264 + AAC`)
- `subs_ru.srt` (zamanlanmış altyazılar)

Şaquli `9:16` reels videoları da yığmaq üçün:

```bash
./reels.sh ru
```

---

## İstifadə qaydası

Claude Code-u açıb belə əmrlərdən birini yazın:

- **2D oyun üslubunda nağıl:**
  ```text
  собери мультик по скиллу Йети: Теремок в стиле платформера
  ```
- **3D voksel nağıl:**
  ```text
  собери мультик по скиллу Йети: Репка в стиле кубического мира
  ```
- **Səsli sağqalma hekayəsi:**
  ```text
  Йети: ролик про выживание наводнение × маяк
  ```
- **Yalnız rejissorluq (`eti-motion`):**
  ```text
  по eti-motion сделай промо-ролик про...
  ```

Oyun üslubu göstərilməzsə, agent uyğun variantı `yeti/references/ideas.md` bankından seçir.

### Konveyer mərhələləri

1. **Brif** — nağıl/mövzu və oyun üslubunun seçimi, uyğun şablonun kopyalanması, irəliləyişin `NEXT.md` faylında saxlanması.
2. **Kadr planı (`STORYBOARD.md`)** — əsas süjet xətti, səhnə başına 3–5 variant, plan kartları və reels qarmaqları.
3. **Animasiya (`story.js`)** — parallaks qatları, personaj riqləri, kamera fizikası və tam renderdən əvvəl `render.py stills` yoxlaması.
4. **Səslər (`tts.py`)** — `lines.json` əsasında Gemini TTS səsləndirməsi və transkripsiya ilə söz yoxlaması.
5. **Səs və musiqi (`audio.py`)** — `getEvents()` hadisələrinə bağlı musiqi və SFX sintezi.
6. **Yığım (`./build.sh` və `./reels.sh`)** — final `16:9` videolar, `9:16` reels və `.srt` faylları.
7. **Məcburi keyfiyyət yoxlaması (`yeti/references/quality.md`)** — `ffprobe`, xətasız dekod, saniyədə 1 kadr kontakt vərəqi, `volumedetect` pik yoxlaması (≤ −0.5 dB) və düzəlişlər.

---

## YouTube-a altyazı yükləmək

1. **YouTube Studio** → video → **Subtitles (Altyazılar)**.
2. Dili seçin → **Add (Əlavə et)** → **Upload file (Fayl yüklə)** → **With timing (Zamanlama ilə)**.
3. `subs_ru.srt` (və ya `subs_en.srt` / `reels/` içindəki `.srt` fayllarını) yükləyin.

---

## Repozitoriya strukturu

```text
etimotin-skill/
├── README.md                         # İngilis dili (əsas)
├── README.az.md                      # Azərbaycan dili
├── README.ru.md                      # Rus dili
├── .gitignore
├── eti-motion/                       # Rejissorluq skili (→ ~/.claude/skills/eti-motion)
│   └── SKILL.md                      # 3 əsas qayda, personaj riqi konvensiyası və üsullar
└── yeti/                             # Əsas «Yeti» 2.0 skili (→ ~/.claude/skills/yeti)
    ├── SKILL.md                      # 9 mərhələli konveyer təlimatı
    ├── references/                   # Bələdçilər və yoxlama siyahıları
    │   ├── engine-map.md             # 2D mühərrik xəritəsi (story.js)
    │   ├── game-styles.md            # Oyun üslubları və mexanikalar
    │   ├── gotchas.md                # Praktikada rast gəlinən xətalar və həllər
    │   ├── ideas.md                  # 30 nağıl × oyun üslubu ideya bankı
    │   ├── narrated.md               # Səsli hekayə rejimi bələdçisi
    │   ├── quality.md                # Məcburi keyfiyyət yoxlama siyahısı
    │   ├── reels.md                  # Mənalı reels montajı qaydaları
    │   ├── research.md               # Nişa və rəqib araşdırması
    │   ├── storyboard-example.md     # Tam kadr planı nümunəsi («Kolobok»)
    │   ├── voices.md                 # Gemini TTS səsləri və lines.json formatı
    │   └── voxel-3d.md               # three.js 3D şablonunun arxitekturası
    ├── template/                     # İşlək 2D şablon («Kolobok»)
    │   ├── story.js, index.html      # Canvas animasiyası (renderAt(t))
    │   ├── render.py                 # Playwright ilə kadrlar → ffmpeg
    │   ├── audio.py                  # Musiqi, SFX və səs miksi
    │   ├── tts.py, lines.json        # Gemini TTS generasiyası və replikalar
    │   ├── subs.py                   # .srt altyazı generatoru
    │   ├── build.sh, reels.sh        # 16:9 və 9:16 yığım skriptləri
    │   ├── setup.sh, py.sh           # Mühitin quraşdırılması
    │   └── tts/                      # Test yığımı üçün hazır WAV faylları
    ├── template-voxel/               # three.js r159 3D şablonu («Repka»)
    │   ├── STORYBOARD.md
    │   ├── fonts/                    # Press Start 2P (SIL OFL)
    │   └── vendor/                   # three.min.js r159 (MIT)
    ├── template-narrated/            # Səsli hekayə şablonu (qəhrəman + it)
    │   ├── STORYBOARD.md
    │   ├── engine.js, story.js
    │   ├── prep.py, reel.sh
    │   └── fonts/                    # JetBrains Mono (SIL OFL)
    ├── extras/promo-host/            # Danışan aparıcı şablonu (lip-sync + studiya)
    │   ├── GOSHA.md, STORYBOARD.md
    │   └── story.js, prep.py, lines.json, index.html
    └── tools/
        └── one_reel.py               # Fasilələri sürətləndirərək tək şaquli reels yığımı
```

---

## Qaydalar və üçüncü tərəf lisenziyaları

- **Müəllif hüquqları**: xalq nağılları ictimai mülkiyyətdir; oyun üslubları yalnız mexanika və vizual estetika kimi istifadə olunur — başqa oyunların personajları, loqotipləri, musiqisi və tanınan aktivləri kopyalanmır.
- **Şablonlardakı şriftlər və kitabxanalar**:
  - `three.js` r159 (`yeti/template-voxel/vendor/three.min.js`) — MIT lisenziyası (`three.LICENSE`).
  - `Press Start 2P` və `JetBrains Mono` — SIL Open Font License (`OFL.txt`).

---

Müəllif: **Etiram** · Versiya: **2.0**
