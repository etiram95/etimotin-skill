#!/bin/bash
# One vertical reel cut from the episode: vertical render of chosen line groups + end card, audio from the full mix.
set -e; cd "$(dirname "$0")"; source ./py.sh
SEG=$($PY - <<'P'
import json
s=open('timeline.js').read(); TL=json.loads(s[s.index('['):s.index('];')+1]); m={x['id']:x for x in TL}
G=[('h2','h3'),('d1b','d1c'),('d1e','d1f'),('d1h','d1h'),('d1j','d1j'),('d3b','d3c')]
print(' '.join(f"{m[a]['t0']-0.25:.3f}:{m[b]['t1']+0.35:.3f}" for a,b in G))
P
)
DUR=$(KLANG=en $PY render.py info | $PY -c "import json,sys;print(json.load(sys.stdin)['dur'])")
mkdir -p reel; rm -f reel/*.mp4 reel/list.txt; i=0; AF=""; INS=""
for s in $SEG; do a=${s%%:*}; b=${s##*:}
  KFMT=v KLANG=en $PY render.py video $a $b reel/v$i.mp4 | tail -1
  ffmpeg -y -loglevel error -ss $a -to $b -i audio_en.wav -af "afade=t=in:d=0.06,afade=t=out:st=$($PY -c "print($b-$a-0.12)"):d=0.12" reel/a$i.wav
  echo "file 'v$i.mp4'" >> reel/list.txt; i=$((i+1)); done
E=$($PY -c "print($DUR+3.2)")
KFMT=v KLANG=en $PY render.py video $DUR $E reel/v$i.mp4 | tail -1
ffmpeg -y -loglevel error -ss $($PY -c "print($DUR-3.2)") -to $DUR -i audio_en.wav -af "afade=t=in:d=0.2,afade=t=out:st=2.6:d=0.6" reel/a$i.wav
echo "file 'v$i.mp4'" >> reel/list.txt
ls reel/a*.wav | sort -V | sed "s|reel/|file '|;s|$|'|" > reel/alist.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i reel/list.txt -c copy reel/v_all.mp4
ffmpeg -y -loglevel error -f concat -safe 0 -i reel/alist.txt reel/a_all.wav
ffmpeg -y -loglevel error -i reel/v_all.mp4 -i reel/a_all.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 44100 -shortest -movflags +faststart water_tower_reel_en.mp4
echo BUILT water_tower_reel_en.mp4
