#!/usr/bin/env python3
"""Голоса через Gemini TTS (бесплатная квота). `tts.py ru|en [ids...]` -> tts/<lang>_<id>.wav (24 kHz mono). Готовые файлы пропускает.
Ключ: ~/.claude/scripts/gem.py (Keychain, обход квот), иначе переменная GEMINI_API_KEY. Реплики и голоса — в lines.json."""
import sys, os, json, base64, wave, pathlib, urllib.request
HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'tts'; OUT.mkdir(exist_ok=True)
MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview', 'gemini-3.8-flash-tts']
LINES = json.loads((HERE / 'lines.json').read_text())['voice']
sys.path.insert(0, os.path.expanduser('~/.claude/scripts'))
try:
    import gem
except ImportError:
    gem = None


def call(body):
    if gem: return gem.call(body, MODELS, max_wait=30)[0]
    key = os.environ.get('GEMINI_API_KEY') or sys.exit('нужен GEMINI_API_KEY (ключ Google AI Studio)')
    last = None
    for m in MODELS:
        req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent', data=json.dumps(body).encode(),
                                     headers={'Content-Type': 'application/json', 'x-goog-api-key': key})
        try:
            with urllib.request.urlopen(req, timeout=180) as r: return json.load(r)
        except Exception as e: last = e
    sys.exit(f'TTS не ответил: {last}')


def gen(lang, lid):
    L = LINES[lid]; path = OUT / f'{lang}_{lid}.wav'
    if path.exists(): return 'skip'
    body = {'contents': [{'parts': [{'text': f'{L["style"]}, say{" in Russian" if lang == "ru" else ""}: {L[lang]}'}]}],
            'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': L['voice']}}}}}
    for attempt in range(3):  # иногда модель отвечает без аудио (finishReason OTHER) — повторить
        cand = call(body)['candidates'][0]
        if 'content' in cand: break
        print(f'  {lid}: нет аудио ({cand.get("finishReason")}), повтор {attempt + 1}', flush=True)
    else: raise SystemExit(f'{lid}: модель трижды не вернула аудио — упрости style/текст')
    part = cand['content']['parts'][0]['inlineData']
    pcm = base64.b64decode(part['data']); mt = part.get('mimeType', '')
    rate = int(mt.split('rate=')[-1].split(';')[0]) if 'rate=' in mt else 24000
    with wave.open(str(path), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(pcm)
    return f'{len(pcm) / 2 / rate:.2f}s'


if __name__ == '__main__':
    lang = sys.argv[1]
    for lid in (sys.argv[2:] or LINES): print(lid, gen(lang, lid), flush=True)
