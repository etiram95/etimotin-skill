#!/usr/bin/env python3
"""Narration-first timeline: lays lines.json voice lines back to back by real speech length.
-> timeline.js (TL: id, t0, t1, txt, env = voice envelope 30/s for word timing; DUR), vox_en.json (for audio/subs).
Line fields: en (spoken), sub (caption text; *word* = yellow, !word! = red), pre (extra pause before, s)."""
import json, wave, pathlib
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
START, GAP, OUTRO, FPS = 0.6, 0.3, 3.0, 30


def speech(path):
    w = wave.open(str(path)); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    on = np.where(np.convolve(np.abs(a), np.ones(480) / 480, 'same') > 0.02)[0]
    a = a[max(0, on[0] - int(0.03 * sr)): on[-1] + int(0.08 * sr)]
    return a, sr


if __name__ == '__main__':
    d = json.loads((HERE / 'lines.json').read_text())
    t, TL, vox = START, [], []
    for lid, v in d['voice'].items():
        t += v.get('pre', 0)
        a, sr = speech(HERE / 'tts' / f'en_{lid}.wav')
        dur = len(a) / sr
        hop = sr // FPS
        e = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
        e = np.clip(e / (np.percentile(e, 95) + 1e-9), 0, 1) ** 0.7
        TL.append({'id': lid, 't0': round(t, 3), 't1': round(t + dur, 3), 'txt': v.get('sub', v['en']), 'env': [int(x * 99) for x in e]})
        vox.append({'id': lid, 't0': round(t, 3), 't1': round(t + dur, 3), 'text': v.get('sub', v['en']).replace('*', '').replace('!', '')})
        t += dur + GAP
    DUR = round(t - GAP + OUTRO, 2)
    (HERE / 'timeline.js').write_text(f'const TL={json.dumps(TL, ensure_ascii=False)};\nconst DUR={DUR};\n')
    (HERE / 'vox_en.json').write_text(json.dumps(vox, ensure_ascii=False, indent=0))
    for x in TL: print(f"{x['id']:>5} {x['t0']:7.2f}-{x['t1']:7.2f}  {x['txt'][:60]}")
    print('DUR', DUR)
