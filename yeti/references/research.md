# Исследование ниши и конкурентов (до сценария)

Проверено на survival-нише (2026-10-27). Порядок дешёвый → дорогой:

1. **Формат-источник** пользователя (PDF/промпты): `~/.local/bin/markitdown file.pdf` → читать только нужное (grep).
2. **Кандидаты:** `yt-dlp --flat-playlist --print "%(view_count)s|%(duration)s|%(channel)s|%(title)s|%(id)s" "ytsearch15:<запрос>"` и топ канала: `.../@канал/videos` с `--playlist-end 40`, сортировка по просмотрам.
3. **Выбросы:** скилл `youtube-agent:yt-viral` (`swipe.py collected.json --min 2.0`) — просмотры к медиане своего канала; формула названия.
4. **Сюжеты конкурентов подробно — NotebookLM** (бесплатно, по транскриптам):
   - вход: `notebooklm login --browser-cookies chrome` (cookies основного Chrome);
   - `notebooklm create "<ниша>"` → `notebooklm use <id>` → `notebooklm source add <youtube url>` (5–6 роликов);
   - по одному ролику, последовательно (не параллельно, без `--new`): `notebooklm ask -s <source_id> "Break down the plot... hook quoted, day-by-day, every number, twists, ending, devices" > research/<имя>.md`.
5. **Веб-факты** — `gem.py --search --verify` (сверять источники, Gemini выдумывает).
6. Итог: `research/competitors.md` (сюжеты + общее), `viral.md`, затем 3 угла питчей (наука/правило, сквозная загадка, место-инвентарь) → 6 своих сюжетов в `PLOTS.md`. Не копировать персонажей и приёмы конкурентов — только формулу.
