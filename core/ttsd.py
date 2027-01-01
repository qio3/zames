# Голос и перевод для фраз, которых нет заранее: ответы игроков, речь героев. Порт 2031 (переменная P)
#   GET /read?t=<текст>                         -> {ru, en, src, url, dur}; читает диктор, без обработки
#   GET /read?t=<текст>&v=<голос>[&p=<часть>]   -> то же голосом из набора: n, f, goat, low, robot и _voices из parts/<часть>/lines.json
# Язык чтения виден по тексту: есть русские буквы – русский голос, нет – английский. Так же выбирает и запасной голос.
# url ведёт на mp3 (/tts/… отдаёт сервер игры), null – прочитать не вышло.
# Голос: Edge (нужен интернет). Запасной: Silero, если есть torch, на Mac – системный say.
# Перевод: opus-mt, если есть torch и transformers; иначе ru и en одинаковые, переводит игра.
# NOEDGE=1 – читать только запасным голосом (для проверки).
import asyncio, hashlib, itertools, os, re, socket, sys, wave
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True); sys.stderr.reconfigure(encoding='utf-8'); PORT = int(os.environ.get('P', '2031'))
import voices
try:
    import edge_tts
    from aiohttp import web
except ImportError as e: sys.exit(f'Голос не запущен: нет модуля {e.name}. Поставить: bash setup.sh (Windows: setup.ps1)')
os.environ.setdefault('HF_HUB_OFFLINE', '1'); os.chdir(voices.ROOT); os.makedirs('live/voice', exist_ok=True)
M = {}; serial = itertools.count(); translator, speaker = ThreadPoolExecutor(1), ThreadPoolExecutor(1)  # модели не любят, когда их зовут из разных потоков

# ---------- необязательные модели: перевод и запасной голос
def torch_or_none():
    try: import torch; return torch
    except ImportError: return None

def load_translator():
    torch = torch_or_none()
    if not torch: return print('перевода нет: не установлен torch')
    from transformers import MarianMTModel, MarianTokenizer
    dev = 'cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu'
    for k in ('ru-en', 'en-ru'):
        name = 'Helsinki-NLP/opus-mt-' + k; M[k] = (MarianTokenizer.from_pretrained(name), MarianMTModel.from_pretrained(name).to(dev).eval(), dev); print('перевод', k, dev)
    for _ in range(3): translate('Привет, как дела?', 'ru-en'); translate('Hello, how are you?', 'en-ru')  # прогрев: первые вызовы медленные

def load_spare():
    torch = torch_or_none()
    if not torch:
        for t, lang in (('Привет', 'ru'), ('Hello', 'en')) if voices.MAC else (): voices.say(t, lang, 'live/voice/_w.wav')  # прогрев: первый раз системный голос думает секунды
        return
    dev = 'cuda' if torch.cuda.is_available() else 'cpu'
    for lang, model in (('ru', 'v4_ru'), ('en', 'v3_en')):
        m, _ = torch.hub.load('snakers4/silero-models', 'silero_tts', language=lang, speaker=model, trust_repo=True); m.to(torch.device(dev)); M['s_' + lang] = m; print('запасной голос', lang, dev)
    for t, lang in [('Привет, как дела сегодня?', 'ru'), ('Hello my friend', 'en'), ('Коза съела салат', 'ru'), ('The goat ate it', 'en')] * 2: silero(t, lang, 'live/voice/_w.wav')

def quiet(f):
    def g():
        try: f()
        except Exception as e: print('не загрузилось:', f.__name__, repr(e)[:300])
    return g

def translate(t, k):
    if k not in M: return None
    import torch
    tok, m, dev = M[k]; parts = [p for p in re.split(r'(?<=[.!?…])\s+', t) if p.strip()] or [t]
    with torch.no_grad(): o = m.generate(**tok(parts, return_tensors='pt', padding=True).to(dev), max_new_tokens=120, num_beams=4)
    return ' '.join(tok.batch_decode(o, skip_special_tokens=True))

def silero(t, lang, f):
    m = M.get('s_' + lang)
    if m is None: return False
    a = (m.apply_tts(text=t[:400], speaker='eugene' if lang == 'ru' else 'en_6', sample_rate=48000).cpu().clamp(-1, 1) * 32000).short().numpy()
    with wave.open(f, 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(48000); h.writeframes(a.tobytes())
    return True

# ---------- чтение вслух
async def tts(t, lang, v):  # v – запись из набора голосов или None; -> (адрес, секунды, чем прочитано)
    spec = (v or voices.PLAIN)[lang]; fx = v.get('fx') if v else None; loop = asyncio.get_running_loop()
    key = t + lang + (repr([spec, fx]) if v else ''); f = 'live/voice/' + hashlib.md5(key.encode()).hexdigest()[:14] + '.mp3'; raw = f'{f}.{next(serial)}'  # одинаковые фразы могут прийти разом
    done = lambda how: ('/tts/' + os.path.basename(f), how)
    async def by_edge(timeout):
        if os.environ.get('NOEDGE'): raise RuntimeError('Edge выключен')
        t0 = loop.time()
        try: await voices.edge(t, spec, raw, timeout)
        except edge_tts.exceptions.NoAudioReceived:  # Edge иногда отвечает пустотой, со второго раза читает
            await voices.edge(t, spec, raw, max(1.5, timeout - loop.time() + t0))
        bad = await loop.run_in_executor(None, voices.finish, raw, f, fx) if v else os.replace(raw, f)
        if bad: print('эффект', bad); os.replace(raw, f)
    def spare():  # запасные голоса отдают wav, его всё равно пережимать
        for how, make, base in (('silero', silero, 120), ('say', voices.say, 190)):
            try:
                if make(t, lang, raw) and not voices.finish(raw, f, ','.join(x for x in (v and voices.imitate(spec, base), fx) if x), trim=bool(v)): return how
            except Exception as e: print(how, repr(e)[:200])
    if os.path.exists(f) and os.path.getsize(f) > 1500: return *done('cache'), await loop.run_in_executor(None, voices.duration, f)
    try:
        try: await by_edge(4.5 if v else 3.6); how = 'edge'
        except Exception as e:
            how = await loop.run_in_executor(speaker, spare)
            if not how: await by_edge(7); how = 'edge2'
    except Exception as e: print('голоса нет:', repr(e)[:150]); return None, 'none', 2.5
    finally:
        if os.path.exists(raw): os.remove(raw)
    return *done(how), await loop.run_in_executor(None, voices.duration, f)

def voice_of(q):
    name = q.get('v')
    if not name: return None
    try: part = q.get('p') or open('live/part.txt').read().strip()
    except OSError: part = ''
    return voices.part_voices(part).get(name) or voices.VOICES['n']

async def read(rq):
    t = rq.query.get('t', '').strip()[:400 if rq.query.get('v') else 220]; src = 'ru' if re.search('[а-яё]', t, re.I) else 'en'; loop = asyncio.get_running_loop(); t0 = loop.time()
    if not t: return web.json_response({'error': 'нужен параметр t'}, status=400)
    async def other():
        try: return await asyncio.wait_for(loop.run_in_executor(translator, translate, t, 'ru-en' if src == 'ru' else 'en-ru'), 6) if M.get('ru-en') else None
        except Exception as e: print('перевод', repr(e)[:150])
    (url, how, dur), alt = await asyncio.gather(tts(t, src, voice_of(rq.query)), other()); alt = alt or t
    print('read', src, rq.query.get('v') or '-', how, '%.1fs' % (loop.time() - t0), 'с переводом' if alt != t else ''); return web.json_response({'ru': t if src == 'ru' else alt, 'en': t if src == 'en' else alt, 'src': src, 'url': url, 'dur': dur})

def main():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    if os.name == 'posix': s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try: s.bind(('127.0.0.1', PORT))
    except OSError: sys.exit(f'Голос не запущен: порт {PORT} занят. Закройте программу, которая его держит, или задайте другой порт: P=<порт>, а в config.json "tts": "http://127.0.0.1:<порт>"')
    print(f'голос на порту {PORT}'); translator.submit(quiet(load_translator)); speaker.submit(quiet(load_spare))
    app = web.Application(); app.router.add_get('/read', read); web.run_app(app, sock=s, print=None)

if __name__ == '__main__': main()
