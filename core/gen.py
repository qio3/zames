# Озвучка реплик части: python core/gen.py 4 [5 6 7] [--ru]   -> parts/4/vo (простые части) или parts/4/voice: *.mp3, vo.json, dur.json
#   --ru  только русская, вдвое быстрее. Английский текст идёт субтитрами, его длительность в dur.json оценивается по тексту
# lines.json: {"ключ": ["по-русски", "in English", "голос"], "_voices": {"имя": {"ru": [голос, темп, высота], "en": [...], "fx": "фильтр ffmpeg"}}}
# Готовое не переделывает: повторный запуск доделывает недостающее и то, где сменились текст или голос.
import asyncio, hashlib, json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import voices
sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8'); os.chdir(voices.ROOT)

TORCH = __import__('importlib.util').util.find_spec('torch') is not None; ONE = ThreadPoolExecutor(1)
def part(n, langs):
    P = f'parts/{n}'; O = P + ('/vo' if re.search(r'simple:\s*true', open(P + '/part.js', encoding='utf-8').read()) else '/voice'); os.makedirs(O, exist_ok=True)  # озвучка простых частей лежит в репозитории
    L = {**json.load(open('core/lines.json', encoding='utf-8')), **json.load(open(P + '/lines.json', encoding='utf-8'))}; L.pop('_voices', None); V = voices.part_voices(n)
    if O.endswith('/vo'):  # вопросы, факты и задания части: тоже заранее, чтобы в игре не зависеть от интернета
        for t, e, v in json.loads(subprocess.run(['node', 'core/texts.js', str(n)], capture_output=True, check=True).stdout.decode('utf-8')): L['q_' + hashlib.md5(f'{t}|{v}'.encode()).hexdigest()[:10]] = [t, e, v]
    old = voices.read_json(O + '/tags.json'); new = {}; failed = []; total = len(L) * len(langs)
    text = lambda k, l: L[k][l == 'en']; voice = lambda k: V[L[k][2] if len(L[k]) > 2 else 'n']; file = lambda k, l: f'{O}/{k}_{l}.mp3'
    tag = lambda k, l: hashlib.md5(json.dumps([text(k, l), voice(k)], ensure_ascii=False).encode()).hexdigest()[:10]

    if O.endswith('/vo'):  # что уже озвучено в рабочей папке voice, не переозвучиваем
        for x, h in voices.read_json(P + '/voice/tags.json').items():
            k, l = x.rsplit('_', 1); s = f'{P}/voice/{x}.mp3'
            if k in L and l in langs and old.get(x) != h and tag(k, l) == h and os.path.exists(s): shutil.copyfile(s, file(k, l)); old[x] = h

    if O.endswith('/vo') and os.path.exists(O + '/dur.json') and all(old.get(f'{k}_{l}') == tag(k, l) and os.path.exists(file(k, l)) for k in L for l in langs):
        print(f'часть {n}: озвучка уже готова'); return True  # файлы из репозитория не трогаем

    ready = lambda: sum(x.rsplit('_', 1)[1] in langs for x in new)

    def local(k, f):  # местный нейроголос: вопросы, факты и ведущая коза; остальным – если интернет-голос молчит
        name = L[k][2] if len(L[k]) > 2 else 'n'; name = 'q' if k.startswith('q_') and name == 'n' else name; w = f + '.wav'
        try: return voices.silero(text(k, 'ru'), name, w) and not voices.finish(w, f, ','.join(x for x in (voices.shift(voices.SIL.get(name, voices.SIL['n'])[1]), voice(k).get('fx')) if x))
        except Exception as e: print('местный голос', k, repr(e)[:120], flush=True); return False
        finally: os.path.exists(w) and os.remove(w)

    async def one(k, l, sem):
        f = file(k, l); h = tag(k, l); v = voice(k); err = None
        if old.get(f'{k}_{l}') == h and os.path.exists(f) and os.path.getsize(f) > 1000: new[f'{k}_{l}'] = h; return
        if TORCH and l == 'ru' and (k.startswith('q_') or (len(L[k]) > 2 and L[k][2] == 'goat')) and await asyncio.get_running_loop().run_in_executor(ONE, local, k, f): new[f'{k}_{l}'] = h; return
        async with sem:
            for i in range(5 if TORCH else 10):
                try: await voices.edge(text(k, l), v[l], f + '.part', 12); break
                except Exception as e: err = e; await asyncio.sleep(.5 + i * .5)
            else:
                if TORCH and l == 'ru' and await asyncio.get_running_loop().run_in_executor(ONE, local, k, f): new[f'{k}_{l}'] = h; return
                failed.append(f'{k}_{l}'); print('FAIL', k, l, repr(err)[:80], flush=True); return
            bad = await asyncio.get_running_loop().run_in_executor(None, voices.finish, f + '.part', f, v.get('fx'))
            if bad: print('FX', k, bad); os.replace(f + '.part', f)
            elif os.path.exists(f + '.part'): os.remove(f + '.part')
            new[f'{k}_{l}'] = h
            if ready() % 50 == 0: print(f'часть {n}: {ready()} из {total}', flush=True)

    async def every(): sem = asyncio.Semaphore(4); await asyncio.gather(*[one(k, l, sem) for k in L for l in langs])
    for x in os.listdir(O) if O.endswith('/vo') else ():  # тексты сменились: лишние файлы не копим
        if x.endswith('.mp3') and x.rsplit('_', 1)[0] not in L: os.remove(f'{O}/{x}')
    for k in L:  # английское, которое уже есть: нетронутое остаётся, устаревшее убираем, чтобы не звучал старый текст
        for l in {'ru', 'en'} - set(langs):
            if old.get(f'{k}_{l}') == tag(k, l): new[f'{k}_{l}'] = tag(k, l)
            elif os.path.exists(file(k, l)): os.remove(file(k, l))
    try: asyncio.run(every())
    finally: json.dump(new, open(O + '/tags.json', 'w'))  # прервали – готовое не пропадёт
    length = lambda k: [round(voices.duration(file(k, l)), 2) if os.path.exists(file(k, l)) else max(1.5, len(text(k, l)) / 15) for l in ('ru', 'en')]
    with ThreadPoolExecutor(8) as ex: D = dict(zip(L, ex.map(length, L)))
    json.dump(D, open(O + '/dur.json', 'w')); json.dump({k: v[:2] for k, v in L.items() if not k.startswith('q_')}, open(O + '/vo.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(f'часть {n}: озвучено {ready()} из {total}', '; самые длинные:', sorted(((d[0], k) for k, d in D.items()), reverse=True)[:4], flush=True); return not failed

if __name__ == '__main__':
    parts = [a for a in sys.argv[1:] if a.isdigit()]
    if not parts: sys.exit('Какую часть озвучить? python core/gen.py 4')
    for p in ('ffmpeg', 'ffprobe'):
        if not shutil.which(p): sys.exit(f'Нет {p}. Поставить: brew install ffmpeg (Windows: winget install Gyan.FFmpeg)')
    try: import edge_tts
    except ImportError: sys.exit('Нет edge-tts. Поставить: pip install edge-tts')
    langs = ('ru',) if '--ru' in sys.argv else ('ru', 'en'); ok = [part(n, langs) for n in parts]; sys.exit(0 if all(ok) else 'Часть реплик не озвучена. Проверьте интернет и запустите ещё раз: готовое не переделывается.')
