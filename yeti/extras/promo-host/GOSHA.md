# Сантехник Гоша — паспорт персонажа (не менять)

Свой персонаж (не Nintendo): ведущий «эфира», вертикаль 1080×1920. Три выпуска уже одинаковые: ep0 (промо Йети, RU), ep1 (EN), ep2 «Репка» (EN) — `drawHost` побайтно совпадает.

## Как сделать новый выпуск без отличий
1. Скопировать **ep2_turnip_en/** целиком как шаблон (`cp -R ep2_turnip_en gosha_ep3`). Удалить `tts/*.wav`, `lines.json` переписать.
2. **Не трогать** в story.js: `drawHost`, `POSES`, `REST`, `glove`, `drawArm`, `ell`, `drawDesk`, `lipAt`, константы `OL, HX=540, HY=1350, SX/SY/SW/SH` (экран), фон-студию (кирпич, зелёные трубы, манометр, вентиль, микрофон, плашка «GOSHA THE PLUMBER» / «САНТЕХНИК ГОША», «LIVE»/«В ЭФИРЕ» + счётчик зрителей). Меняются только экранные сцены `SCR.*`, картинки `img/` и реплики.
3. Голос — Gemini TTS: `voice: "Puck"`, `semi: 0`, `gain: 1.0`, style **дословно**:
   - EN: `As an energetic, friendly cartoon plumber hosting a live tech stream, warm, fun and upbeat`
   - RU (промо): `As an energetic, friendly cartoon plumber hosting a live tech stream, fast, warm and fun`
   Не писать в style действия — TTS читает их вслух.
4. Сборка: `tts.py <lang>` → `prep.py` (реплики подряд + `lips.js`, рот по огибающей 60 к/с) → `build.sh` (`KFMT=v`). Сверить слова расшифровкой.
5. Сверка: кадр нового выпуска рядом с `reference_frames/ep2_9s.png` — силуэт, цвета, позиции должны совпасть.

## Внешность (из кода)
- Оранжевая каска `#ff8a1f`/`#d9650a` с белым кругом и синим гаечным ключом; кожа `#f7c49c`, румянец `#f4a07e`/`#e8a07e`.
- Большие голубые глаза, густые тёмно-коричневые усы `#4a2a12`/`#5a3418`, нос-картошка.
- Жёлтая рубашка `#f2b631`, бирюзовый комбинезон `#1f9a92` с лямками и пуговицами, белые перчатки.
- Контур `#1b1530` (толстый). Позы: rest, wave, open, pointUp, one, two, type, thumb, present, pointDown — переход 0.3 с.
- Референсы: `reference_frames/*.png` (промо и ep2, одинаковые позы).
