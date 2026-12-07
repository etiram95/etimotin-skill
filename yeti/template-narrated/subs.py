#!/usr/bin/env python3
"""Субтитры YouTube: subs_<lang>.srt из точных таймингов озвучки (vox_<lang>.json, пишет audio.py) + строки песен из lines.json."""
import json, pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent
D = json.loads((HERE / 'lines.json').read_text())


def ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02d}:{m:02d}:{s:02d},{ms:03d}'


def cues(lang, t0=0.0, t1=1e9):
    vox = json.loads((HERE / f'vox_{lang}.json').read_text())
    cs = sorted([(a, max(b, a + 1.0), D['voice'][lid].get(f'sub_{lang}', D['voice'][lid][lang])) for lid, a, b in vox] + [tuple(x) for x in D.get('songs', {}).get(lang, [])])
    out = []
    for i, (a, b, txt) in enumerate(cs):
        if i + 1 < len(cs): b = min(b, cs[i + 1][0] - 0.04)
        a, b = max(a, t0), min(b, t1)
        if b - a > 0.3: out.append((a - t0, b - t0, txt))
    return out


def write(lang, path, t0=0.0, t1=1e9):
    path.write_text('\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{txt}\n' for i, (a, b, txt) in enumerate(cues(lang, t0, t1), 1)), encoding='utf-8')


if __name__ == '__main__':
    for lang in sys.argv[1:] or D['langs']:
        write(lang, HERE / f'subs_{lang}.srt'); print(f'subs_{lang}.srt', len(cues(lang)), 'cues')
