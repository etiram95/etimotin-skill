#!/bin/bash
# Рилсы: ./reels.sh [ru en] -> reels/<имя>_<lang>_part<N>.mp4 + .srt (1080x1920@60). Части — PARTS в story.js. Нужны audio_<lang>.wav (после build.sh).
set -e
cd "$(dirname "$0")"; source ./py.sh
NAME=${NAME:-$(basename "$PWD")}; mkdir -p reels
INFO=$(KLANG=ru $PY render.py info)
NP=$(echo "$INFO" | $PY -c "import json,sys;print(len(json.load(sys.stdin)['parts']))")
for L in ${@:-ru en}; do
  for P in $(seq 1 $NP); do
    read T0 T1 <<< "$(echo "$INFO" | $PY -c "import json,sys;p=json.load(sys.stdin)['parts'][$P-1];print(p[0],p[1])")"
    D=$($PY -c "print(round($T1-$T0,3))")
    KFMT=v KPART=$P KLANG=$L $PY render.py video $T0 $T1 reels/v_${L}_${P}.mp4
    FI=$([ $P -gt 1 ] && echo ",afade=t=in:d=0.06" || echo "")
    FO=$([ $P -lt $NP ] && echo ",afade=t=out:st=$($PY -c "print(round($D-0.35,3))"):d=0.35" || echo "")
    ffmpeg -y -loglevel error -i reels/v_${L}_${P}.mp4 -ss $T0 -t $D -i audio_$L.wav -map 0:v:0 -map 1:a:0 -af "volume=0.89${FI}${FO}" -c:v copy -c:a aac -b:a 192k -t $D -movflags +faststart reels/${NAME}_${L}_part${P}.mp4
    $PY -c "import subs,pathlib; subs.write('$L', pathlib.Path('reels/${NAME}_${L}_part${P}.srt'), $T0, $T1)"
    rm reels/v_${L}_${P}.mp4; echo "BUILT reels/${NAME}_${L}_part${P}.mp4"
  done
done
