#!/usr/bin/env python3
"""Звук мультика: музыка + SFX по событиям (events_<lang>.json) + озвучка (tts/, lines.json) с приглушением музыки. `audio.py ru|en` -> audio_<lang>.wav, vox_<lang>.json.
Общий движок: инструменты, section(), SFX-библиотека sfx(), озвучка, микс. Сюжетный блок: «ПАРТИТУРА» (переписать под сказку) и ветки sfx() под новые типы событий."""
import json, wave, pathlib, sys, subprocess, tempfile
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
SR = 44100
LANG = sys.argv[1] if len(sys.argv) > 1 else 'ru'
EVJ = json.loads((HERE / f'events_{LANG}.json').read_text())
EV, END = EVJ['events'], float(EVJ['dur'])
DUR = END + 0.6
N = int(SR * DUR)
BAR, E8 = 1.6, 0.2  # 150 BPM: такт 1.6 с, восьмая 0.2 с — держи ту же сетку в story.js
rng = np.random.default_rng(7)
MUS = np.zeros(N)
FX = np.zeros(N)
LINES = json.loads((HERE / 'lines.json').read_text())['voice']


def mf(m): return 440.0 * 2 ** ((m - 69) / 12)
def tv(n): return np.arange(n) / SR


def place(buf, t, sig, g=1.0):
    i = int(round(t * SR))
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), len(buf) - i)
    if n > 0: buf[i:i + n] += sig[:n] * g


def env(n, a=0.005, r=0.05):
    e = np.ones(n); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e


def noise(n): return rng.standard_normal(n)


def dec(x, k): return x * np.exp(-tv(len(x)) * k)


def hp(x): return np.diff(x, prepend=0.0)


def lp(x, k):  # moving average low-pass, k samples
    if k <= 1: return x
    c = np.cumsum(np.insert(x, 0, 0.0)); y = (c[k:] - c[:-k]) / k
    return np.concatenate([np.full(k - 1, y[0] if len(y) else 0.0), y])


def sweep(f0, f1, dur, curve=1.0):
    n = int(dur * SR); p = np.linspace(0, 1, n) ** curve; f = f0 * (f1 / f0) ** p
    return np.sin(2 * np.pi * np.cumsum(f) / SR), n


# ---------- инструменты
def pluck(m, dur=0.6, bright=1.0):
    n = int((dur + 0.3) * SR); t = tv(n); f = mf(m); y = np.zeros(n)
    for k in range(1, 13):
        if k * f > SR / 2.2: break
        y += (1 / k ** 1.25) * bright ** (k - 1) * np.exp(-t * (2.2 + k * 1.6)) * np.sin(2 * np.pi * k * f * (1 + 0.0007 * k * k) * t)
    return y * env(n, 0.002, 0.08) * 0.5


def pulse(m, dur, duty=0.3, vib=True):
    n = int((dur + 0.05) * SR); t = tv(n); f = mf(m)
    ph = 2 * np.pi * f * t + (np.sin(2 * np.pi * 5.5 * t) * 0.012 * f / 5.5 * np.clip(t / 0.15 - 0.5, 0, 1) if vib else 0)
    y = np.zeros(n)
    for k in range(1, 18):
        if k * f > SR / 2.5: break
        y += np.sin(np.pi * k * duty) / k * np.sin(k * ph) * (1 / k ** 0.3)
    return y * env(n, 0.008, 0.05) * 0.32


def voice(m, dur, vowel='o'):  # формантный «голос» колобка
    n = int((dur + 0.06) * SR); t = tv(n); f = mf(m)
    F = {'o': [(520, 120, 1), (900, 150, 0.7), (2500, 220, 0.25)], 'a': [(750, 130, 1), (1250, 160, 0.7), (2600, 220, 0.25)]}[vowel]
    vib = np.sin(2 * np.pi * 5.8 * t) * 0.016 * f / 5.8 * np.clip(t / 0.12 - 0.4, 0, 1)
    ph = 2 * np.pi * f * t + vib; y = np.zeros(n)
    for k in range(1, 40):
        fk = k * f
        if fk > SR / 2.3: break
        a = 0.08 + sum(w * np.exp(-((fk - c) / bw) ** 2) for c, bw, w in F)
        y += a / k ** 0.6 * np.sin(k * ph)
    return y / 3.5 * env(n, 0.02, 0.06)


def bass(m, dur):
    n = int((dur + 0.06) * SR); t = tv(n); f = mf(m); y = np.sin(2 * np.pi * f * t) * 0.8
    for k in range(2, 9): y += (1 / k ** 1.4) * np.sin(2 * np.pi * k * f * t) * np.exp(-t * k * 2.5)
    return y * (0.45 + 0.55 * np.exp(-t * 7)) * env(n, 0.004, 0.05) * 0.45


def pad(notes, dur, bright=0.5):
    n = int((dur + 0.4) * SR); t = tv(n); y = np.zeros(n)
    for m in notes:
        for det in (-0.004, 0.004):
            f = mf(m) * (1 + det)
            for k in range(1, 7): y += (bright ** (k - 1)) / k * np.sin(2 * np.pi * k * f * t + k * det * 300)
    return y / (len(notes) * 4) * env(n, 0.35, 0.4)


def mbox(m, dur=1.0):
    n = int((dur + 0.6) * SR); t = tv(n); f = mf(m)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 3) + 0.35 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 9) + 0.15 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 16)
    return y * env(n, 0.002, 0.1) * 0.35


def kick(g=1.0):
    s, n = sweep(150, 42, 0.32, 0.4); return s * np.exp(-tv(n) * 9) * 0.9 * g


def snare(g=1.0):
    n = int(0.22 * SR); t = tv(n); return (hp(noise(n)) * 0.5 * np.exp(-t * 18) + np.sin(2 * np.pi * 190 * t) * 0.5 * np.exp(-t * 25)) * 0.5 * g


def hat(open_=False, g=1.0):
    n = int((0.25 if open_ else 0.06) * SR); return hp(hp(noise(n))) * np.exp(-tv(n) * (12 if open_ else 60)) * 0.12 * g


def crash(g=1.0):
    n = int(1.6 * SR); return hp(hp(noise(n))) * np.exp(-tv(n) * 2.6) * 0.18 * g


def tom(m=45, g=1.0):
    s, n = sweep(mf(m) * 1.6, mf(m), 0.35, 0.3); return s * np.exp(-tv(n) * 8) * 0.6 * g


def boom(f=55, dur=0.8, g=1.0):
    s, n = sweep(f * 2.2, f, dur, 0.25); t = tv(n); return (s * np.exp(-t * 4) + lp(noise(n), 30) * 0.6 * np.exp(-t * 14)) * g


def whoosh(dur, up=True, g=1.0):
    n = int(dur * SR); x = noise(n); p = np.linspace(0, 1, n); k = (30 - 26 * p) if up else (4 + 26 * p)
    y = np.zeros(n); seg = 512
    for i in range(0, n, seg): y[i:i + seg] = lp(x[i:i + seg + 64], int(k[i]))[:len(y[i:i + seg])]
    return hp(y) * np.sin(np.pi * p) ** 1.5 * 2.5 * g


CH = {'G': [55, 59, 62], 'D': [50, 54, 57], 'Em': [52, 55, 59], 'C': [48, 52, 55], 'Am': [45, 48, 52], 'B7': [47, 51, 54, 57], 'D7': [50, 54, 57, 60]}
ROOT = {'G': 43, 'D': 38, 'Em': 40, 'C': 36, 'Am': 45 - 12, 'B7': 35, 'D7': 38}
MEL_A = [[(0, 1, 79), (1, 1, 74), (2, 1, 79), (3, 1, 81), (4, 2, 83), (6, 1, 81), (7, 1, 79)],
         [(0, 1, 76), (1, 1, 79), (2, 2, 81), (4, 1, 79), (5, 1, 76), (6, 2, 74)],
         [(0, 1, 76), (1, 1, 79), (2, 1, 84), (3, 1, 83), (4, 2, 81), (6, 1, 79), (7, 1, 76)],
         [(0, 3, 78), (3, 1, 79), (4, 2, 81), (6, 2, 74)],
         [(0, 4, 79), (4, 1, 74), (5, 1, 76), (6, 2, 79)]]
MEL_B = [[(0, 1, 76), (1, 1, 79), (2, 1, 83), (3, 1, 79), (4, 1, 76), (5, 1, 79), (6, 2, 83)],
         [(0, 1, 76), (1, 1, 79), (2, 1, 84), (3, 1, 79), (4, 2, 76), (6, 2, 72)],
         [(0, 1, 74), (1, 1, 78), (2, 1, 81), (3, 1, 78), (4, 1, 74), (5, 1, 78), (6, 2, 81)],
         [(0, 2, 75), (2, 2, 78), (4, 2, 81), (6, 2, 83)]]
MEL_FOX = [[(0, 2, 83), (2, 2, 86), (4, 2, 91), (6, 2, 90)], [(0, 2, 88), (2, 2, 86), (4, 4, 83)], [(0, 2, 84), (2, 2, 88), (4, 2, 93), (6, 2, 91)], [(0, 2, 90), (2, 2, 88), (4, 4, 86)], [(0, 8, 83)]]


def section(t0, t1, chords, style, mel=None, mel_oct=0, g=1.0, lead=True):
    """chords: per bar; style: arp8|arp16|main|polka|chase|heavy|light|fox"""
    b = 0
    while t0 + b * BAR < t1 - 1e-6:
        tb = t0 + b * BAR; ch = chords[b % len(chords)]; notes = CH[ch]; r = ROOT[ch]
        for s in range(8):
            ts = tb + s * E8
            if ts >= t1 - 1e-6: break
            if style in ('arp8', 'arp16'):
                seq = [notes[0], notes[1], notes[2], notes[0] + 12, notes[2], notes[1], notes[0] + 12, notes[2] + 12]
                place(MUS, ts, pluck(seq[s] + 12, 0.5), 0.55 * g)
                if style == 'arp16': place(MUS, ts + E8 / 2, pluck(seq[(s + 3) % 8] + 12, 0.35, 0.8), 0.35 * g)
                if s == 0: place(MUS, ts, bass(r, BAR * 0.9), 0.5 * g)
            if style == 'main':
                if s in (0, 3, 4): place(MUS, ts, kick(), 0.9 * g)
                if s in (2, 6): place(MUS, ts, snare(), 0.85 * g)
                place(MUS, ts, hat(s == 7), 0.9 * g)
                place(MUS, ts, bass(r + (12 if s % 2 else 0) + (7 if s == 6 else 0), E8 * 0.9), 0.75 * g)
                if s in (1, 4): place(MUS, ts, pad(notes, E8 * 1.2, 0.7), 0.5 * g)
            if style == 'polka':
                if s in (0, 4): place(MUS, ts, kick(0.8), 0.8 * g); place(MUS, ts, bass(r, E8 * 1.6), 0.85 * g)
                if s in (2, 6): place(MUS, ts, bass(r + 7, E8 * 1.6), 0.7 * g); place(MUS, ts, snare(0.5), 0.6 * g)
                if s % 2: [place(MUS, ts, pluck(n + 12, 0.18, 0.7), 0.32 * g) for n in notes]
            if style == 'chase':
                place(MUS, ts, kick(), 0.85 * g) if s % 2 == 0 else None
                if s in (2, 6): place(MUS, ts, snare(), 0.9 * g)
                place(MUS, ts, hat(), 0.8 * g); place(MUS, ts + E8 / 2, hat(), 0.5 * g)
                place(MUS, ts, bass(r + (12 if s % 2 else 0), E8 * 0.85), 0.75 * g)
            if style == 'heavy':
                if s in (0, 4): place(MUS, ts, kick(1.2), g); place(MUS, ts, bass(r - 12 + 12, E8 * 1.7), 0.9 * g)
                if s in (2, 6): place(MUS, ts, snare(1.2), 0.9 * g); place(MUS, ts, bass(r + 7, E8 * 1.6), 0.7 * g)
                if s in (3, 7): place(MUS, ts, tom(43 if s == 3 else 40), 0.8 * g)
                if s % 2: [place(MUS, ts, pluck(n + 12, 0.16, 0.6), 0.28 * g) for n in notes]
            if style == 'light':
                if s == 0: place(MUS, ts, kick(0.7), 0.7 * g); place(MUS, ts, bass(r, BAR * 0.8), 0.6 * g)
                place(MUS, ts, hat(), 0.5 * g)
                if s in (2, 5): place(MUS, ts, pluck(notes[s % 3] + 24, 0.4), 0.3 * g)
            if style == 'fox':
                if s == 0: place(MUS, ts, bass(r, BAR), 0.4 * g); place(MUS, ts, pad(notes, BAR, 0.4), 0.55 * g)
                if s in (2, 4, 6): [place(MUS, ts, mbox(n + 12, 0.4), 0.18 * g) for n in notes[1:]]
        if style in ('main', 'chase', 'light') and b == 0: place(MUS, tb, pad(notes, BAR * 0.95, 0.5), 0.35 * g)
        if mel and lead:
            for s, l, m in mel[b % len(mel)]:
                ts = tb + s * E8
                if ts < t1 - 1e-6:
                    if style == 'fox': place(MUS, ts, mbox(m, l * E8 + 0.4), 0.55 * g)
                    else: place(MUS, ts, pulse(m + mel_oct, l * E8 * 0.92), 0.42 * g)
        b += 1


# ==================== ПАРТИТУРА (сюжетный блок: переписать под новую сказку) ====================
# «Репка»: музыка собирается слоями — каждый новый помощник добавляет инструмент (нить «сила в цепочке»)
P = ['G', 'Em', 'C', 'D']
MEL_R = [[(0, 2, 79), (2, 1, 81), (3, 1, 83), (4, 2, 81), (6, 2, 79)], [(0, 2, 76), (2, 2, 79), (4, 3, 78), (7, 1, 76)],
         [(0, 2, 76), (2, 1, 79), (3, 1, 81), (4, 2, 84), (6, 2, 83)], [(0, 3, 81), (3, 1, 79), (4, 2, 78), (6, 2, 74)]]
EVT = {}
for e in EV: EVT.setdefault(e['type'], []).append(e['t'])
FAILT = EVT.get('fail', [])
SUCC = min(EVT.get('crash', [46.4]))
JOINS = sorted(EVT.get('join', []))  # бабка, внучка, Жучка, кошка, мышка
ON = {'bass': 16.0, 'kick': JOINS[0], 'hat': JOINS[1], 'pluck': JOINS[2], 'mel': JOINS[3], 'arp': JOINS[4]}
MOUSE = (JOINS[3] + 2.0, JOINS[4])  # пауза: все оборачиваются к норке
FINAL = SUCC - 8.0
# 0–6.4 генерация мира: мягкое арпеджио, пэд
place(MUS, 0.0, pad([43, 50, 55, 59], 6.4, 0.35), 0.5)
section(0.0, 6.4, P, 'arp8', g=0.55)
for i, m in enumerate([86, 91, 95, 98]): place(MUS, 3.0 + i * 0.4, mbox(m, 0.8), 0.18)
# 6.4–11.2 деревня, посадка
section(6.4, 11.2, P, 'polka', lead=False, g=0.6)
for b in range(3):
    for s_, l, m in MEL_R[b % 4]: place(MUS, 6.4 + b * BAR + s_ * E8, pluck(m, l * E8 + 0.2, 0.8), 0.3)
# 11.2–15.2 таймлапс роста
section(11.2, 15.2, P, 'arp16', g=0.65)
x = pad([43, 50, 55, 62], 4.0, 0.5); place(MUS, 11.2, x * np.linspace(0.4, 1.0, len(x)), 0.5)
place(MUS, 15.2, pad([31, 38, 43, 50], 1.2, 0.7), 0.6)
# 16.0 — рывок: слои по мере прихода помощников; пауза на мышке; финальный рывок
t0 = 16.0
for k in range(int((SUCC - t0) / E8)):
    ts = t0 + k * E8; b = int((ts - t0) / BAR); s_ = k % 8; ch = P[b % 4]; notes = CH[ch]; r = ROOT[ch]
    quiet = MOUSE[0] <= ts < MOUSE[1]; stumble = any(f <= ts < f + 0.4 for f in FAILT); fin = ts >= FINAL; gf = 0.75 + 0.35 * max(0, (ts - FINAL) / 8.0) if fin else 0.75
    if quiet:
        if s_ == 0: place(MUS, ts, bass(r, BAR * 0.8), 0.35)
        continue
    if s_ in (0, 3, 4, 6) and not stumble: place(MUS, ts, bass(r + (12 if s_ == 3 else 0), 0.3), 0.7 * gf)
    if ts >= ON['kick'] and (s_ in (0, 4) or (fin and s_ in (0, 2, 4, 6))): place(MUS, ts, kick(), 0.8 * gf)
    if ts >= ON['hat']: place(MUS, ts, hat(s_ == 7), 0.55 * gf)
    if fin and s_ in (2, 6): place(MUS, ts, snare(), 0.75 * gf)
    if ts >= ON['pluck'] and s_ in (2, 6) and not stumble: [place(MUS, ts, pluck(n + 12, 0.25, 0.8), 0.22 * gf) for n in notes]
    if ts >= ON['arp'] and not stumble: place(MUS, ts, pluck([notes[0], notes[1], notes[2], notes[0] + 12][s_ % 4] + 24, 0.18, 1.0), 0.16 * gf)
    if ts >= ON['mel'] and not stumble:
        for s2, l, m in MEL_R[b % 4]:
            if s2 == s_: place(MUS, ts, pulse(m, l * E8 * 0.9), 0.32 * gf)
for k in range(16): place(MUS, SUCC - 1.6 + k * 0.1, snare(0.3 + k / 20), 0.5)
place(MUS, SUCC - 1.6, whoosh(1.6, True, 0.9), 0.5)
# вытянули: удар, тянущийся аккорд на замедлении, приземление, фанфары
place(MUS, SUCC, dec(pad([43, 50, 55, 59, 62], 2.4, 0.6), 0.4), 0.7)
place(MUS, SUCC, bass(31, 2.2), 0.6)
for i, m in enumerate([67, 71, 74, 79, 83, 86]): place(MUS, SUCC + 2.8 + i * 0.08, pluck(m, 1.2), 0.45)
section(SUCC + 3.2, SUCC + 4.8, ['C', 'D'], 'light', g=0.7)
# праздник
section(SUCC + 4.8, SUCC + 11.2, P, 'main', MEL_R, g=0.85)
place(MUS, SUCC + 4.8, crash(), 0.8)
# финал: табло и последний аккорд
section(SUCC + 11.2, SUCC + 14.4, P, 'light', g=0.65)
place(MUS, SUCC + 14.4, pad([43, 50, 55, 59, 62], 3.0, 0.45), 0.6)
for i, m in enumerate([55, 59, 62, 67, 71, 74, 79]): place(MUS, SUCC + 14.4 + i * 0.07, pluck(m, 1.6), 0.4)
place(MUS, SUCC + 14.4, bass(31, 1.8), 0.6)
MUS[int(END * SR):] *= np.linspace(1, 0, N - int(END * SR))
# ==================== конец партитуры ====================

# ---------- SFX
def sfx(e):
    t, ty = e['t'], e['type']
    if ty == 'bagel': place(FX, t, np.concatenate([pulse(88, 0.05, 0.5, False), dec(pulse(95, 0.22, 0.5, False), 9)]), 1.1)
    elif ty == 'jump': s, n = sweep(300, 900, 0.16); place(FX, t, s * env(n) * 0.3)
    elif ty in ('spring', 'launch'):
        n = int(0.6 * SR); tt = tv(n); f = 160 + 320 * (1 - np.exp(-tt * 9)); y = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.sin(2 * np.pi * 22 * tt) * np.exp(-tt * 5))) / SR) * np.exp(-tt * 4)
        place(FX, t, y, 0.45 if ty == 'spring' else 0.55)
        if ty == 'launch': place(FX, t, whoosh(0.9, True), 0.5)
    elif ty == 'land': place(FX, t, kick(0.8), 0.6); place(FX, t, lp(noise(int(0.2 * SR)), 8) * np.exp(-tv(int(0.2 * SR)) * 18), 0.3)
    elif ty == 'skid':
        n = int(e['dur'] * SR + 0.1 * SR); tt = tv(n); y = hp(lp(noise(n), 3)) * (1 + 0.5 * np.sin(2 * np.pi * 37 * tt)) * np.exp(-tt * 2.5) * env(n, 0.01, 0.1)
        place(FX, t, y, 0.6)
    elif ty == 'slam': place(FX, t, boom(70, 0.35), 0.45); place(FX, t, hp(noise(800)) * np.exp(-tv(800) * 60), 0.3)
    elif ty == 'slamS': place(FX, t, boom(110, 0.2), 0.25)
    elif ty == 'bite': n = int(0.08 * SR); place(FX, t, hp(noise(n)) * np.exp(-tv(n) * 50), 0.45); place(FX, t, tom(72, 0.5), 0.3)
    elif ty == 'boom': place(FX, t, boom(48, 0.8, 1.2), 0.7)
    elif ty == 'stamp': place(FX, t, tom(67, 0.6), 0.75); place(FX, t, hp(noise(600)) * np.exp(-tv(600) * 80), 0.45)
    elif ty == 'badge': place(FX, t, pulse(91, 0.05, 0.4, False), 0.55); place(FX, t + 0.05, dec(pulse(98, 0.12, 0.4, False), 14), 0.55)
    elif ty == 'rev': s, n = sweep(90, 420, 0.22, 0.6); place(FX, t, np.sign(s) * env(n) * (0.6 + 0.4 * np.sin(2 * np.pi * 40 * tv(n))), 0.18)
    elif ty == 'dash': place(FX, t, whoosh(0.6, False), 0.75); place(FX, t, boom(60, 0.4), 0.5)
    elif ty == 'faceplant': place(FX, t, boom(90, 0.3), 0.6); s, n = sweep(700, 200, 0.35); place(FX, t + 0.05, s * np.exp(-tv(n) * 5) * 0.3)
    elif ty == 'wolfjump': place(FX, t, whoosh(0.5, True), 0.5)
    elif ty == 'thud': place(FX, t, boom(55, 0.5), 0.7)
    elif ty == 'snap': n = 900; c = hp(noise(n)) * np.exp(-tv(n) * 90); place(FX, t, c, 0.6); place(FX, t + 0.07, c, 0.6)
    elif ty == 'fall': s, n = sweep(1300, 260, 0.6, 0.8); place(FX, t, s * env(n, 0.01, 0.05) * 0.25)
    elif ty == 'crash':
        place(FX, t, boom(50, 0.7, 1.3), 0.8); place(FX, t, crash(1.0), 0.8)
        for k in range(4): place(FX, t + 0.25 + k * 0.17, pulse(96 + (k % 2) * 3, 0.06, 0.5, False), 0.18)
    elif ty == 'roar':
        n = int(1.6 * SR); tt = tv(n); f = 78 + 10 * np.sin(2 * np.pi * 1.3 * tt); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        g = lp(noise(n), 6) * 0.8 + saw * (1 + 0.5 * np.sin(2 * np.pi * 13 * tt)); y = np.tanh(g * 2.5) * env(n, 0.08, 0.4)
        place(FX, t, lp(y, 4), 0.6)
    elif ty == 'windup': place(FX, t, whoosh(0.5, True), 0.5)
    elif ty == 'slamB': place(FX, t, boom(40, 1.4, 1.6), 1.0); place(FX, t, crash(1.3), 0.9)
    elif ty == 'hive': place(FX, t, boom(120, 0.25), 0.5)
    elif ty == 'buzz':
        n = int(e['dur'] * SR); tt = tv(n); f = 230 + 25 * np.sin(2 * np.pi * 3 * tt); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        place(FX, t, saw * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * tt)) * env(n, 0.1, 0.6) * 0.12)
    elif ty in ('ribbon', 'wrap', 'write'):
        for k in range(14): place(FX, t + k * 0.035, pluck(72 + [0, 2, 4, 7, 9][k % 5] + 12 * (k // 5), 0.6, 0.9), 0.22)
    elif ty == 'perch': place(FX, t, tom(60, 0.5), 0.35)
    elif ty == 'glint': place(FX, t, mbox(103, 0.6), 0.6)
    elif ty == 'toss': s, n = sweep(400, 1200, 0.15); place(FX, t, s * env(n) * 0.15)
    elif ty == 'am':
        place(FX, t, boom(60, 0.6, 1.4), 1.0)
        for k in range(6): n = int(0.05 * SR); place(FX, t + k * 0.03, hp(noise(n)) * np.exp(-tv(n) * 40), 0.6 - k * 0.07)
    elif ty == 'crumble':
        for k in range(40): n = int(0.03 * SR); place(FX, t + 0.9 * (k / 40) ** 0.8 + rng.random() * 0.02, lp(hp(noise(n)), 3) * np.exp(-tv(n) * 60), 0.16 * rng.random() + 0.04)  # мягче: без визга
    elif ty == 'fail':
        for k, m in enumerate([55, 54]): n = int(0.45 * SR); tt = tv(n); saw = 2 * ((mf(m) * tt * (1 - 0.02 * tt)) % 1) - 1; place(FX, t + k * 0.42, lp(saw, 6 + int(6 * (1 + np.sin(2 * np.pi * 6 * tt[0])))) * env(n, 0.03, 0.15), 0.5)
    elif ty == 'crumb': place(FX, t, pulse(100, 0.04, 0.5, False), 0.35 * e.get('v', 1))
    elif ty == 'flour': place(FX, t, whoosh(1.1, True, 0.6), 0.35)
    elif ty == 'swirl': place(FX, t, whoosh(0.8, True), 0.4); [place(FX, t + k * 0.05, mbox(84 + k, 0.3), 0.08) for k in range(12)]
    elif ty == 'squish': s, n = sweep(180, 90, 0.18); place(FX, t, s * env(n) * 0.35); place(FX, t, lp(noise(n), 20) * env(n) * 0.2)
    elif ty == 'oven': place(FX, t, boom(70, 0.9, 0.9), 0.6); [place(FX, t + 0.1 + rng.random() * 0.9, hp(noise(200)) * np.exp(-tv(200) * 200), 0.2) for _ in range(30)]
    elif ty == 'pop': s, n = sweep(300, 1400, 0.09); place(FX, t, s * env(n) * 0.35)
    elif ty == 'kuda': s, n = sweep(600, 1500, 0.25, 0.6); place(FX, t, s * env(n, 0.02, 0.08) * 0.18); s, n = sweep(1500, 700, 0.3); place(FX, t + 0.25, s * env(n, 0.01, 0.1) * 0.15)
    elif ty in ('title', 'whoosh', 'zone'): place(FX, t, whoosh(0.5, ty != 'whoosh', 0.8), 0.32 if ty == 'title' else 0.6)
    elif ty == 'hop': s, n = sweep(220, 520, 0.12); place(FX, t, s * env(n) * 0.15)
    elif ty == 'loop': place(FX, t, whoosh(0.7, True, 0.6), 0.6)
    elif ty == 'block': place(FX, t, tom(48 + 10 * e.get('v', 1), 0.6), 0.32); place(FX, t, hp(noise(500)) * np.exp(-tv(500) * 90), 0.18)
    elif ty == 'step': n = int(0.07 * SR); place(FX, t, lp(hp(noise(n)), 3) * env(n, 0.003, 0.05), 0.22 * e.get('v', 1))
    elif ty == 'grow': s, n = sweep(260, 640, 0.14); place(FX, t, s * env(n) * 0.18 * e.get('v', 1)); place(FX, t + 0.12, pulse(84, 0.05, 0.5, False), 0.12 * e.get('v', 1))
    elif ty == 'tug':
        v = e.get('v', 1); place(FX, t, voice(47, 0.2, 'a'), 0.85 * v); place(FX, t, kick(0.7), 0.5 * v)
        n = int(0.3 * SR); tt = tv(n); saw = 2 * ((np.cumsum(110 - 30 * tt / 0.3) / SR) % 1) - 1; place(FX, t + 0.03, lp(saw, 5) * env(n, 0.02, 0.1) * (1 + 0.5 * np.sin(2 * np.pi * 31 * tt)), 0.12 * v)
    elif ty == 'join': place(FX, t, pulse(91, 0.05, 0.4, False), 0.5); place(FX, t + 0.05, dec(pulse(98, 0.12, 0.4, False), 14), 0.5); place(FX, t + 0.1, pluck(79, 0.5), 0.3)
    elif ty == 'door':
        n = int(0.4 * SR); tt = tv(n); f = 300 + 200 * tt / 0.4; saw = 2 * ((np.cumsum(f * (1 + 0.04 * np.sin(2 * np.pi * 23 * tt))) / SR) % 1) - 1
        place(FX, t, lp(saw, 6) * env(n, 0.05, 0.1), 0.07); place(FX, t + 0.38, tom(40, 0.5), 0.2)
    elif ty == 'roll':
        for k in range(16): place(FX, t + k * 0.05, snare(0.2 + k / 25), 0.35)
    elif ty == 'achieve':
        for i, m in enumerate([72, 76, 79, 84]): place(FX, t + i * 0.07, pluck(m, 0.6), 0.55)
        place(FX, t + 0.3, mbox(96, 0.8), 0.45)
    elif ty == 'firework':
        s, n = sweep(600, 1700, 0.6, 0.7); place(FX, t, s * env(n, 0.05, 0.1) * 0.13); place(FX, t + 0.6, boom(90, 0.3), 0.3)
        for k in range(30): m = 300; place(FX, t + 0.62 + 0.9 * (k / 30) ** 0.7 + rng.random() * 0.03, hp(noise(m)) * np.exp(-tv(m) * 120), 0.16 * rng.random() + 0.04)


for e in EV: sfx(e)


# ---------- озвучка (Gemini TTS): обрезка по речи, высота голоса, подгонка под слот, приглушение музыки
VOX, DUCK, VOXT, LIPSD = np.zeros(N), np.ones(N), [], {}
SLOTS = {k: (v['at'], v['max'], v.get(f'semi_{LANG}', v['semi']), v['gain']) for k, v in LINES.items()}  # из lines.json


def load_wav(p):
    w = wave.open(str(p)); return np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768, w.getframerate()


for lid, (t0, maxd, semi, g) in SLOTS.items():
    a, sr = load_wav(HERE / 'tts' / f'{LANG}_{lid}.wav')
    on = np.where(np.convolve(np.abs(a), np.ones(480) / 480, 'same') > 0.02)[0]
    a = a[max(0, on[0] - int(0.03 * sr)): on[-1] + int(0.08 * sr)]
    pf = 2 ** (semi / 12); tf = min(1.45, max(1.0, len(a) / sr / pf / maxd))
    with tempfile.TemporaryDirectory() as td:
        with wave.open(f'{td}/i.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{td}/i.wav', '-af', f'asetrate={int(sr * pf)},aresample={SR},atempo={tf:.3f}', '-ac', '1', f'{td}/o.wav'], check=True)
        v, _ = load_wav(f'{td}/o.wav')
    v = v / (np.max(np.abs(v)) + 1e-9) * 0.9 * g
    fi, fo = int(0.012 * SR), int(0.06 * SR); v[:fi] *= np.linspace(0, 1, fi); v[-fo:] *= np.linspace(1, 0, fo) ** 2
    place(VOX, t0 - 0.03, v)
    i0, r = int((t0 - 0.03) * SR), int(0.1 * SR); i1 = i0 + len(v)
    DUCK[max(0, i0 - r):min(N, i1 + r)] = 0.42
    print(f'{lid}: {len(v) / SR:.2f}s at {t0}-{t0 + len(v) / SR:.2f} tempo {tf:.2f}')
    VOXT.append([lid, round(t0, 3), round(t0 - 0.03 + len(v) / SR, 3)])
    hop = SR // 60; e60 = np.array([np.sqrt(np.mean(v[i:i + hop] ** 2)) for i in range(0, len(v), hop)]); e60 = np.clip(e60 / (np.percentile(e60, 95) + 1e-9), 0, 1) ** 0.7
    LIPSD[lid] = {'t': round(t0 - 0.03, 3), 'a': [int(x * 99) for x in e60]}  # огибающая для ртов героев (lips_<lang>.js)
(HERE / f'vox_{LANG}.json').write_text(json.dumps(VOXT))
(HERE / f'lips_{LANG}.js').write_text('window.LIPS = ' + json.dumps(LIPSD) + ';\n')
DUCK = lp(DUCK, int(0.12 * SR))
MUS *= DUCK

# ---------- микс: стерео-реверб, лимитер
def reverb(x, dur=1.3, seed=1):
    r = np.random.default_rng(seed); n = int(dur * SR); ir = r.standard_normal(n) * np.exp(-tv(n) * 4.2); ir[:int(0.012 * SR)] = 0
    L = 1 << int(np.ceil(np.log2(len(x) + n))); y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[:len(x)]
    return y / np.sqrt(np.sum(ir ** 2))


MUS, FX = lp(MUS, 2), lp(FX, 2)  # мягко срезать самые верха (шумовые хэты/треск)
mix_dry = MUS * 0.85 + FX + VOX * 0.95
L = mix_dry + reverb(MUS, 1.4, 1) * 0.16 + reverb(FX, 0.8, 3) * 0.08 + reverb(VOX, 0.6, 5) * 0.05
R = mix_dry + reverb(MUS, 1.4, 2) * 0.16 + reverb(FX, 0.8, 4) * 0.08 + reverb(VOX, 0.6, 6) * 0.05
st = np.stack([L, R], 1)
st /= np.percentile(np.abs(st), 99.95) / 0.8
st = np.tanh(st * 1.05) / np.tanh(1.05)
st *= 0.93 / np.max(np.abs(st))
st[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))[:, None]
pcm = (st * 32767).astype('<i2')
with wave.open(str(HERE / f'audio_{LANG}.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(f'audio_{LANG}.wav', round(len(st) / SR, 2), 's, peak', round(float(np.max(np.abs(st))), 3))
