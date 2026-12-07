#!/usr/bin/env python3
"""Один рилс из полной вертикальной серии: паузы ускоряются, реплики идут 1:1, можно доложить новые реплики.

one_reel.py <проект> <lang> --video reel_full_en_v.mp4 --seg "0 7.4 1.3; 7.4 46.4 1; ..." --out reels/x.mp4
    [--add "tts/en_x.wav@12.0@1.0@— Subtitle text"]   (время — в шкале полной серии)
Звук — <проект>/audio_<lang>.wav (или --audio), субтитры — из <проект>/subs.py (cues) + добавленные реплики.
"""
import argparse, json, pathlib, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument('proj'); ap.add_argument('lang')
ap.add_argument('--video', required=True); ap.add_argument('--seg', required=True); ap.add_argument('--out', required=True)
ap.add_argument('--add', action='append', default=[])
ap.add_argument('--audio', help='по умолчанию audio_<lang>.wav')
ap.add_argument('--duck', type=float, default=-6.0, help='дБ приглушения фона под добавленной репликой')
a = ap.parse_args()

P = pathlib.Path(a.proj).resolve()
sys.path.insert(0, str(P)); import subs  # noqa: E402
SEG = [tuple(map(float, s.split())) for s in a.seg.split(';') if s.strip()]
assert all(abs(SEG[i][1] - SEG[i + 1][0]) < 1e-6 for i in range(len(SEG) - 1)), 'сегменты должны идти встык'


def out_t(t):
    o = 0.0
    for s0, s1, f in SEG:
        if t <= s1: return o + (max(t, s0) - s0) / f
        o += (s1 - s0) / f
    return o


DUR = out_t(SEG[-1][1])
adds = []
for spec in a.add:
    wav, at, gain, txt = spec.split('@', 3)
    d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(P / wav)]))
    adds.append((P / wav, out_t(float(at)), float(gain), txt, d))

fc, vl, al = [], '', ''
for i, (s0, s1, f) in enumerate(SEG):
    fc.append(f'[0:v]trim=start={s0}:end={s1},setpts=(PTS-STARTPTS)/{f}[v{i}]')
    fc.append(f'[1:a]atrim=start={s0}:end={s1},asetpts=PTS-STARTPTS' + ('' if f == 1 else f',atempo={f}') + f'[a{i}]')
    vl += f'[v{i}]'; al += f'[a{i}]'
fc.append(f'{vl}concat=n={len(SEG)}:v=1:a=0[vout]')
fc.append(f'{al}concat=n={len(SEG)}:v=0:a=1[amain]')
mix = '[amain]'
if adds:  # фон тише под новой репликой (с рампой 0.15 с)
    g = 10 ** (a.duck / 20)
    expr = '*'.join(f"(1-{1 - g:.3f}*clip(min((t-{t0 - 0.15:.3f})/0.15,({t0 + d + 0.15:.3f}-t)/0.15),0,1))" for _, t0, _, _, d in adds)
    fc.append(f"[amain]volume='{expr}':eval=frame[aduck]"); mix = '[aduck]'
    for k, (_, t0, gain, _, _) in enumerate(adds):
        ms = int(round(t0 * 1000)); fc.append(f'[{k + 2}:a]aresample=48000,pan=stereo|c0=c0|c1=c0,adelay={ms}|{ms},volume={gain}[x{k}]'); mix += f'[x{k}]'
    fc.append(f'{mix}amix=inputs={len(adds) + 1}:normalize=0:duration=first[amx]'); mix = '[amx]'
fc.append(f'{mix}atrim=end={DUR:.3f},afade=t=out:st={DUR - 0.4:.3f}:d=0.4,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aout]')

out = P / a.out
cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', str(P / a.video), '-i', str(P / (a.audio or f'audio_{a.lang}.wav'))]
for w, *_ in adds: cmd += ['-i', str(w)]
cmd += ['-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '60',
        '-c:a', 'aac', '-b:a', '192k', '-t', f'{DUR:.3f}', '-movflags', '+faststart', str(out)]
subprocess.run(cmd, check=True)

cs = [(out_t(s), out_t(e), txt) for s, e, txt in subs.cues(a.lang)] + [(t0, t0 + d, txt) for _, t0, _, txt, d in adds if txt]
cs.sort()
for i in range(len(cs) - 1):
    if cs[i][1] > cs[i + 1][0] - 0.04: cs[i] = (cs[i][0], cs[i + 1][0] - 0.04, cs[i][2])
cs = [(s, min(e, DUR), t) for s, e, t in cs if min(e, DUR) - s > 0.3]
out.with_suffix('.srt').write_text('\n'.join(f'{i}\n{subs.ts(s)} --> {subs.ts(e)}\n{t}\n' for i, (s, e, t) in enumerate(cs, 1)), encoding='utf-8')
print(json.dumps({'out': str(out), 'dur': round(DUR, 3), 'cues': len(cs)}))
