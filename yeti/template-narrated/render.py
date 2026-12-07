#!/usr/bin/env python3
"""Рендер story.js через Playwright -> ffmpeg. `render.py info` (dur, parts) | `events` -> events_<lang>.json | `stills 1.0 12.5 ...` | `video [start end] [out.mp4]`.
Окружение: KLANG=ru|en, KFMT=v (вертикаль 1080x1920), KPART=1..4 (часть рилса)."""
import json, os, subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
DRAFT = bool(os.environ.get('KDRAFT'))
FPS = 15 if os.environ.get('KDRAFT') else 30  # KDRAFT=1: cheap draft (half size, 15 fps) for checks only
LANG = os.environ.get('KLANG', 'ru')
VERT = os.environ.get('KFMT') == 'v'
PART = os.environ.get('KPART', '0')
VW, VH = (1080, 1920) if VERT else (1920, 1080)
ARGS = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-background-timer-throttling']


def open_page(p):
    b = p.chromium.launch(args=ARGS)
    pg = b.new_page(viewport={'width': VW, 'height': VH}, device_scale_factor=1)
    pg.on('pageerror', lambda e: print('PAGEERROR', e, file=sys.stderr))
    pg.on('console', lambda m: m.type in ('error', 'warning') and print('CONSOLE', m.text, file=sys.stderr))
    pg.goto((HERE / 'index.html').as_uri() + f'?lang={LANG}' + (f'&fmt=v&part={PART}' if VERT else ''))
    pg.wait_for_function('window.READY === true', timeout=30000)
    return b, pg


def shot(pg, t):
    pg.evaluate(f'renderAt({t})')
    return pg.screenshot(type='jpeg', quality=94, clip={'x': 0, 'y': 0, 'width': VW, 'height': VH})


def main():
    mode = sys.argv[1]
    with sync_playwright() as p:
        b, pg = open_page(p)
        if mode == 'info':
            print(json.dumps(pg.evaluate('({dur: DUR, parts: PARTS})')))
        elif mode == 'events':
            (HERE / f'events_{LANG}.json').write_text(json.dumps(pg.evaluate('getEvents()'), ensure_ascii=False))
            print(f'events_{LANG}.json written')
        elif mode == 'stills':
            out = HERE / f'stills_{LANG}{"_v" + PART if VERT else ""}'; out.mkdir(exist_ok=True)
            for s in sys.argv[2:]:
                t0 = time.time(); data = shot(pg, float(s))
                (out / f'{float(s):06.2f}.jpg').write_bytes(data)
                print(f'{s}: {time.time() - t0:.3f}s')
        elif mode == 'video':
            start = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
            end = float(sys.argv[3]) if len(sys.argv) > 3 else float(pg.evaluate('DUR'))
            name = sys.argv[4] if len(sys.argv) > 4 else 'video_noaudio.mp4'
            f0, f1 = round(start * FPS), round(end * FPS)
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-',
                                   '-vf', ('scale=iw/2:-2:' if DRAFT else 'scale=') + 'in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast' if DRAFT else 'medium', '-crf', '26' if DRAFT else '16', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-r', str(FPS), str(HERE / name)], stdin=subprocess.PIPE)
            t0 = time.time()
            for i in range(f0, f1):
                ff.stdin.write(shot(pg, i / FPS))
                if (i - f0) % 300 == 0:
                    el = time.time() - t0; done = i - f0 + 1
                    print(f'frame {i} ({done}/{f1 - f0}) {el / done:.3f}s/f eta {(f1 - f0 - done) * el / done / 60:.1f} min', flush=True)
            ff.stdin.close(); ff.wait()
            print(f'done {f1 - f0} frames in {(time.time() - t0) / 60:.1f} min')
        b.close()


if __name__ == '__main__':
    main()
