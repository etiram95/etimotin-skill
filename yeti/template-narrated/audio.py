#!/usr/bin/env python3
"""Sound for the survival episode: dark ambient score + few SFX from events_en.json + narration from timeline (vox_en.json).
`audio.py` -> audio_en.wav (-14 LUFS, TP -1 via ffmpeg loudnorm, 2 passes). Instruments are from the yeti template."""
import json, wave, pathlib, subprocess
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
SR = 44100
EVJ = json.loads((HERE / 'events_en.json').read_text())
EV, END = EVJ['events'], float(EVJ['dur'])
N = int(SR * (END + 0.5))
rng = np.random.default_rng(7)
MUS, FX, VOX = np.zeros(N), np.zeros(N), np.zeros(N)
VOXL = json.loads((HERE / 'vox_en.json').read_text())


def mf(m): return 440.0 * 2 ** ((m - 69) / 12)
def tv(n): return np.arange(n) / SR
def place(buf, t, sig, g=1.0):
    i = int(round(t * SR))
    if i < 0: sig, i = sig[-i:], 0
    n = min(len(sig), len(buf) - i)
    if n > 0: buf[i:i + n] += sig[:n] * g
def env(n, a=0.005, r=0.05):
    e = np.ones(n); na, nr = max(1, min(n, int(a * SR))), max(1, min(n, int(r * SR)))
    e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def noise(n): return rng.standard_normal(n)
def hp(x): return np.diff(x, prepend=0.0)
def lp(x, k):
    if k <= 1: return x
    c = np.cumsum(np.insert(x, 0, 0.0)); y = (c[k:] - c[:-k]) / k
    return np.concatenate([np.full(k - 1, y[0] if len(y) else 0.0), y])
def sweep(f0, f1, dur, curve=1.0):
    n = int(dur * SR); p = np.linspace(0, 1, n) ** curve; f = f0 * (f1 / f0) ** p
    return np.sin(2 * np.pi * np.cumsum(f) / SR), n
def pad(notes, dur, bright=0.45):
    n = int((dur + 1.5) * SR); t = tv(n); y = np.zeros(n)
    for m in notes:
        for det in (-0.004, 0.004):
            f = mf(m) * (1 + det)
            for k in range(1, 6): y += (bright ** (k - 1)) / k * np.sin(2 * np.pi * k * f * t + k * det * 300)
    return y / (len(notes) * 4) * env(n, 1.6, 1.5)
def drone(m, dur):
    n = int((dur + 1) * SR); t = tv(n); f = mf(m)
    y = np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t + np.sin(2 * np.pi * .1 * t))
    return y * env(n, 2, 1.5) * (0.8 + 0.2 * np.sin(2 * np.pi * .07 * t))
def bell(m, g=1.0):
    n = int(3 * SR); t = tv(n); f = mf(m)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6) + .3 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 4)) * env(n, .004, .3) * .22 * g
def boom(f=50, dur=1.2, g=1.0):
    s, n = sweep(f * 2, f, dur, 0.25); t = tv(n); return (s * np.exp(-t * 3) + lp(noise(n), 40) * 0.5 * np.exp(-t * 10)) * g
def whoosh(dur, g=1.0):
    n = int(dur * SR); x = lp(noise(n), 18); p = np.linspace(0, 1, n); return hp(x) * np.sin(np.pi * p) ** 2 * 3 * g


# ---------- score: minor progression, mood from events ('mood' {v: calm|tense|hush|warm})
CH = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 48, 53, 57], [45, 52, 57, 61]]  # Dm Bb F A
BAR = 6.0
moods = sorted([e for e in EV if e['type'] == 'mood'], key=lambda e: e['t'])
def mood_at(t):
    m = 'calm'
    for e in moods:
        if e['t'] <= t: m = e['v']
    return m
GAIN = {'calm': .55, 'warm': .6, 'tense': .8, 'hush': .08}
t, i = 0.0, 0
while t < END:
    m = mood_at(t + .1); g = GAIN[m]
    notes = CH[i % 4]
    place(MUS, t, pad([x + (12 if m == 'warm' else 0) for x in notes[1:]], BAR, .4 if m != 'tense' else .55), 0.9 * g)
    place(MUS, t, drone(notes[0] - 12, BAR), 0.22 * g)
    if m == 'tense':  # slow heartbeat pulse
        for b in np.arange(0, BAR, 1.0): place(MUS, t + b, boom(46, .5, .25), g)
    if m in ('calm', 'warm'):
        for b, d in ((0.0, 0), (1.5, 7), (3.0, 12), (4.5, 7)): place(MUS, t + b, bell(notes[0] + 24 + d, .5), g)
    t += BAR; i += 1
# hush envelope smoothing (music almost leaves at the twist)
mg = np.ones(N)
for k in range(0, N, SR // 10):
    mg[k:k + SR // 10] = 1.0 if mood_at(k / SR) != 'hush' else 0.15
MUS *= lp(mg, int(0.8 * SR))

# ---------- SFX (few): alert, thud, click, wind, whoosh, sting
def sfx(e):
    ty, t0 = e['type'], e['t']
    if ty == 'alert':
        for j in range(3):
            n = int(.32 * SR); tt = tv(n); place(FX, t0 + j * .42, (np.sin(2 * np.pi * 853 * tt) + np.sin(2 * np.pi * 960 * tt)) * env(n, .01, .05) * .16)
    elif ty == 'thud': place(FX, t0, boom(60, .7, .9))
    elif ty == 'click':
        n = int(.04 * SR); place(FX, t0, hp(noise(n)) * np.exp(-tv(n) * 120) * .5)
    elif ty == 'wind':
        d = e.get('d', 4); n = int(d * SR); x = lp(noise(n), 60) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2; place(FX, t0, hp(x) * 6 * e.get('g', 1))
    elif ty == 'whoosh': place(FX, t0 - .15, whoosh(.5, .35))
    elif ty == 'sting': place(FX, t0, boom(38, 2.0, 1.1)); place(FX, t0, bell(62, 1.2))
    elif ty == 'tick':
        n = int(.03 * SR); place(FX, t0, np.sin(2 * np.pi * 2200 * tv(n)) * np.exp(-tv(n) * 150) * .12)
for e in EV: sfx(e)

# ---------- narration (same trim as prep.py) + ducking 7 dB
DUCK = np.ones(N)
for L in VOXL:
    w = wave.open(str(HERE / 'tts' / f'en_{L["id"]}.wav')); sr = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    on = np.where(np.convolve(np.abs(a), np.ones(480) / 480, 'same') > 0.02)[0]
    a = a[max(0, on[0] - int(0.03 * sr)): on[-1] + int(0.08 * sr)]
    a = np.interp(np.arange(0, len(a), sr / SR), np.arange(len(a)), a)
    a = a / (np.max(np.abs(a)) + 1e-9) * 0.9
    fo = int(0.05 * SR); a[-fo:] *= np.linspace(1, 0, fo)
    place(VOX, L['t0'], a)
    i0, i1 = int(L['t0'] * SR), int(L['t0'] * SR) + len(a)
    DUCK[max(0, i0 - SR // 8):min(N, i1 + SR // 6)] = 0.45
MUS *= lp(DUCK, int(0.15 * SR))


def reverb(x, dur=1.3, seed=1):
    r = np.random.default_rng(seed); n = int(dur * SR); ir = r.standard_normal(n) * np.exp(-tv(n) * 3.5); ir[:int(0.012 * SR)] = 0
    L = 1 << int(np.ceil(np.log2(len(x) + n))); y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[:len(x)]
    return y / np.sqrt(np.sum(ir ** 2))


MUS = MUS - lp(MUS, 90) * 0.5 + lp(MUS, 400) * 0.3   # thin the 250-500 Hz mud a bit
dry = MUS * 0.32 + FX * 0.8 + VOX
Lc = dry + reverb(MUS, 2.4, 1) * .22 + reverb(FX, 1.0, 3) * .1 + reverb(VOX, .5, 5) * .03
Rc = dry + reverb(MUS, 2.4, 2) * .22 + reverb(FX, 1.0, 4) * .1 + reverb(VOX, .5, 6) * .03
st = np.stack([Lc, Rc], 1); st *= 0.5 / np.max(np.abs(st))
raw = HERE / 'audio_raw.wav'
with wave.open(str(raw), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
# two-pass loudnorm -> -14 LUFS, TP -1
p1 = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(raw), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(p1[p1.rindex('{'):p1.rindex('}') + 1])
af = f"loudnorm=I=-14:TP=-1.5:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(raw), '-af', af, '-ar', str(SR), str(HERE / 'audio_en.wav')], check=True)
print('audio_en.wav', round(N / SR, 2), 's')
