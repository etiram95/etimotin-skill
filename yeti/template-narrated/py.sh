# подбирает Python, в котором есть playwright и numpy (source ./py.sh)
for c in "$YETI_PY" "$HOME/.yeti/venv/bin/python" "$HOME/.local/share/uv/tools/pycaps/bin/python" python3; do
  [ -n "$c" ] && "$c" -c "import playwright, numpy" 2>/dev/null && PY="$c" && break
done
[ -z "$PY" ] && { echo "Нет Python с playwright+numpy. Запусти ./setup.sh"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Нужен ffmpeg: brew install ffmpeg"; exit 1; }
