#!/bin/bash
# Полные ролики: ./build.sh [ru en] -> <имя папки>_<lang>.mp4 (1920x1080@60, H.264 yuv420p, AAC) + subs_<lang>.srt
set -e
cd "$(dirname "$0")"; source ./py.sh
NAME=${NAME:-$(basename "$PWD")}
LANGS=${@:-ru en}
for L in $LANGS; do
  KLANG=$L $PY render.py events
  $PY tts.py $L
  $PY audio.py $L
  DUR=$(KLANG=$L $PY render.py info | $PY -c "import json,sys;print(json.load(sys.stdin)['dur'])")
  KLANG=$L $PY render.py video 0 $DUR video_noaudio_$L.mp4
  ffmpeg -y -loglevel error -i video_noaudio_$L.mp4 -i audio_$L.wav -map 0:v:0 -map 1:a:0 -af volume=0.89 -c:v copy -c:a aac -b:a 192k -t $DUR -movflags +faststart ${NAME}_$L.mp4
  echo "BUILT ${NAME}_$L.mp4"
done
$PY subs.py $LANGS
