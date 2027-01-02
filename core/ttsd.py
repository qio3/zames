# Голос и перевод для фраз, которых нет заранее: ответы игроков, речь героев. Порт 2031 (переменная P)
#   GET /read?t=<текст>                         -> {ru, en, src, url, dur}; читает диктор, без обработки
#   GET /hurry                                  -> фразы, которые ещё готовятся, дочитать местным голосом
#   GET /read?t=<текст>&v=<голос>[&p=<часть>]   -> то же голосом из набора: n, f, goat, low, robot и _voices из parts/<часть>/lines.json
# Язык чтения виден по тексту: есть русские буквы – русский голос, нет – английский. Так же выбирает и запасной голос.
# url ведёт на mp3 (/tts/… отдаёт сервер игры), null – прочитать не вышло.
# &ms=<сколько ждать интернет-голос>. Голос: Edge (нужен интернет). Запасной: Piper, потом Silero, если есть torch, на Mac – системный say.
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

def need(mod, *pip):  # поставить недостающую библиотеку в тот же Python, один раз
    import importlib, importlib.util, subprocess
    if importlib.util.find_spec(mod) or os.environ.get('NOINSTALL'): return
    print('ставлю', pip[0], flush=True); r = subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--disable-pip-version-check', *pip], capture_output=True, text=True, errors='replace'); importlib.invalidate_caches(); print('готово' if not r.returncode else 'не поставилось: ' + r.stderr.strip()[-300:], flush=True)

def load_spare():
    need('torch', 'numpy', 'torch', '--index-url', 'https://download.pytorch.org/whl/cpu', '--extra-index-url', 'https://pypi.org/simple')
    need('scipy', 'scipy')
    torch = torch_or_none()
    if not torch:
        for t, lang in (('Привет', 'ru'), ('Hello', 'en')) if voices.MAC else (): voices.say(t, lang, 'live/voice/_w.wav')  # прогрев: первый раз системный голос думает секунды
        return
    for lang, t in (('ru', 'Привет, как дела сегодня?'), ('en', 'Hello my friend')):
        for _ in range(3): voices.silero(t, 'plain', 'live/voice/_w.wav', lang)  # прогрев: первые вызовы медленные
        M['s_' + lang] = 1; print('местный голос', lang)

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

def silero(t, lang, f, name='plain'): return 's_' + lang in M and voices.silero(t, name, f, lang)

# ---------- местный голос Piper: читает за доли секунды и без интернета. Модель (63 МБ) скачивается один раз в live/piper
PIPER = 'ru_RU-dmitri-medium'; PURL = '/rhasspy/piper-voices/resolve/main/ru/ru_RU/dmitri/medium/' + PIPER + '.onnx'
def load_piper():
    need('piper', 'piper-tts'); os.makedirs('live/piper', exist_ok=True); f = f'live/piper/{PIPER}.onnx'
    for ext, least in (('.json', 3000), ('', 50_000_000)): voices.fetch([h + PURL + ext for h in ('https://huggingface.co', 'https://hf-mirror.com')], f + ext, least)
    from piper import PiperVoice
    m = PiperVoice.load(f); piper_say(m, 'Проверка голоса', 'live/voice/_p.wav'); M['piper'] = m; print('запасной местный голос готов')

def piper_say(m, t, f):
    with wave.open(f, 'wb') as h: m.synthesize_wav(t, h)

def piper(t, lang, f):
    if 'piper' not in M: return False
    piper_say(M['piper'], t, f); return os.path.getsize(f) > 2000

# ---------- чтение вслух. Интернет-голос приятнее, но под нагрузкой отдаёт пустоту или опаздывает: пробуем до четырёх раз, не больше трёх фраз разом.
# Если к сроку ms его нет или сервер поторопил (/hurry), звучит местный голос. Тишины быть не должно
EDGE = asyncio.Semaphore(3); hurry = asyncio.Event()
async def tts(t, lang, v, ms=9000, name='plain'):  # v – запись из набора голосов или None; -> (адрес, чем прочитано, секунды)
    spec = (v or voices.PLAIN)[lang]; fx = v.get('fx') if v else None; loop = asyncio.get_running_loop()
    key = t + lang + (repr([spec, fx]) if v else ''); f = 'live/voice/' + hashlib.md5(key.encode()).hexdigest()[:14] + '.mp3'; raw = f'{f}.{next(serial)}'; loc = raw + '.l'  # одинаковые фразы могут прийти разом
    size = lambda x: os.path.exists(x) and os.path.getsize(x) > 1500; length = lambda: loop.run_in_executor(None, voices.duration, f); url = '/tts/' + os.path.basename(f)
    if size(f): return url, 'cache', await length()
    if not re.search(r'\w', t): return None, 'нечего читать', 1.2  # одни смайлики
    async def by_edge():
        if os.environ.get('NOEDGE'): raise RuntimeError('Edge выключен')
        for k in range(4):
            try:
                async with EDGE: await voices.edge(t, spec, raw, 7)
                bad = await loop.run_in_executor(None, voices.finish, raw, f, fx) if v else os.replace(raw, f)
                if bad: print('эффект', bad); os.replace(raw, f)
                return 'edge' if not k else f'edge{k + 1}'
            except Exception as e:
                if k == 3: raise
                await asyncio.sleep(.25 + k * .4)
    def spare():  # запасные голоса отдают wav, его всё равно пережимать
        for how, make, pitch in (('silero', lambda *a: silero(*a, name), lambda: voices.shift(voices.SIL.get(name, voices.SIL['plain'])[1])), ('piper', piper, lambda: v and voices.imitate(spec, 115)), ('say', voices.say, lambda: v and voices.imitate(spec, 190))):
            try:
                if make(t, lang, loc) and not voices.finish(loc, loc + '.mp3', ','.join(x for x in (pitch(), fx) if x), trim=True): return how
            except Exception as e: print(how, repr(e)[:200])
    if 's_' + lang in M:  # хороший местный голос есть: интернет не нужен
        how = await loop.run_in_executor(speaker, spare)
        if how and size(loc + '.mp3'): os.replace(loc + '.mp3', f); os.path.exists(loc) and os.remove(loc); return url, how, await length()
    job = asyncio.ensure_future(by_edge()); job.add_done_callback(lambda q: q.cancelled() or q.exception()); t0 = loop.time(); back = None
    try:
        await asyncio.wait({job}, timeout=1.1); how = None
        while not (job.done() and not job.exception()):
            if back is None: back = loop.run_in_executor(speaker, spare)
            late = job.done() or loop.time() - t0 > ms / 1000 or hurry.is_set()
            if late and back.done() and back.result() and size(loc + '.mp3'): how = back.result(); job.cancel(); os.replace(loc + '.mp3', f); break
            if job.done() and back.done(): raise job.exception()
            if loop.time() - t0 > 19: raise TimeoutError('ни один голос не успел')
            await asyncio.sleep(.06)
        return url, how or job.result(), await length()
    except Exception as e: print('голоса нет:', repr(e)[:150]); return None, 'none', 2.5
    finally:
        if not job.done(): job.cancel()
        if back is not None and not back.done(): await asyncio.wait({back}, timeout=3)
        for x in (raw, loc, loc + '.mp3'):
            try: os.remove(x)
            except OSError: pass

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
    (url, how, dur), alt = await asyncio.gather(tts(t, src, voice_of(rq.query), float(rq.query.get('ms') or (4500 if rq.query.get('v') else 9000)), rq.query.get('v') or 'plain'), other()); alt = alt or t
    print('read', src, rq.query.get('v') or '-', how, '%.1fs' % (loop.time() - t0), 'с переводом' if alt != t else ''); return web.json_response({'ru': t if src == 'ru' else alt, 'en': t if src == 'en' else alt, 'src': src, 'url': url, 'dur': dur})

async def rush(rq):  # пора читать вслух: кто не дождался интернет-голоса, берёт местный
    hurry.set(); asyncio.get_running_loop().call_later(2.5, hurry.clear); return web.json_response({'ok': 1, 'local': 'piper' in M or 's_ru' in M})

def main():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    if os.name == 'posix': s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try: s.bind(('127.0.0.1', PORT))
    except OSError: sys.exit(f'Голос не запущен: порт {PORT} занят. Закройте программу, которая его держит, или задайте другой порт: P=<порт>, а в config.json "tts": "http://127.0.0.1:<порт>"')
    print(f'голос на порту {PORT}'); translator.submit(quiet(load_translator)); loader = ThreadPoolExecutor(1); loader.submit(quiet(load_piper)); loader.submit(quiet(load_spare))
    app = web.Application(); app.router.add_get('/read', read); app.router.add_get('/hurry', rush); web.run_app(app, sock=s, print=None)

if __name__ == '__main__': main()
