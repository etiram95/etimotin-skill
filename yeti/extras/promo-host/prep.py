#!/usr/bin/env python3
"""Промо: раскладывает реплики подряд по длительности речи -> lines.json (at/max), timeline.js (TL, DUR), lips.js (огибающая рта 60 к/с)."""
import json, wave, pathlib
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
START, GAP, OUTRO, FPS = 0.9, 0.38, 2.8, 60
d = json.loads((HERE / 'lines.json').read_text())
t, TL, lips = START, [], {}
for lid, v in d['voice'].items():
    w = wave.open(str(HERE / 'tts' / f'ru_{lid}.wav')); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    on = np.where(np.convolve(np.abs(a), np.ones(480) / 480, 'same') > 0.02)[0]       # та же обрезка, что в audio.py
    a = a[max(0, on[0] - int(0.03 * sr)): on[-1] + int(0.08 * sr)]
    a = np.interp(np.arange(0, len(a), 2 ** (v['semi'] / 12)), np.arange(len(a)), a)  # сдвиг тона укорачивает
    dur = len(a) / sr
    v['at'], v['max'] = round(t, 3), round(dur + 0.05, 3)
    hop = sr // FPS; e = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
    e = np.clip(e / (np.percentile(e, 95) + 1e-9), 0, 1) ** 0.7
    lips[lid] = [int(x * 99) for x in e]
    TL.append({'id': lid, 't0': round(t, 3), 't1': round(t + dur, 3), 'txt': v['sub_ru'], 'say': v['ru']})
    t += dur + GAP
DUR = round(t - GAP + OUTRO, 2)
(HERE / 'lines.json').write_text(json.dumps(d, ensure_ascii=False, indent=1))
(HERE / 'timeline.js').write_text(f'const TL={json.dumps(TL, ensure_ascii=False)};\nconst DUR={DUR};\n')
(HERE / 'lips.js').write_text(f'const LIPS={json.dumps(lips)};\n')
for x in TL: print(f"{x['id']} {x['t0']:6.2f}-{x['t1']:6.2f}")
print('DUR', DUR); assert DUR <= 59, 'ролик длиннее 59 с'
