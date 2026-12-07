#!/bin/bash
# Одноразовая установка окружения Йети: ~/.yeti/venv (playwright + numpy + Chromium) и проверка ffmpeg.
set -e
command -v ffmpeg >/dev/null || { echo "Ставлю ffmpeg"; brew install ffmpeg; }
python3 -m venv ~/.yeti/venv
~/.yeti/venv/bin/pip install -q --upgrade pip playwright numpy
~/.yeti/venv/bin/playwright install chromium
echo "Готово: ~/.yeti/venv. Ключ Gemini: export GEMINI_API_KEY=... (Google AI Studio, бесплатно) или ~/.claude/scripts/gem.py"
