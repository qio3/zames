# Голоса и обработка звука, общие для озвучки частей (gen.py) и чтения вслух во время игры (ttsd.py)
import asyncio, json, os, re, subprocess, sys
CORE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(CORE, '..'); MAC = sys.platform == 'darwin'

# имя: {ru|en: [голос Edge, темп, высота], fx: фильтр ffmpeg}. Порядок полей не менять: по нему gen.py узнаёт готовые файлы
VOICES = {
    'n': {'ru': ['ru-RU-DmitryNeural', '+10%', '-18Hz'], 'en': ['en-US-ChristopherNeural', '+10%', '-12Hz']},
    'f': {'ru': ['ru-RU-SvetlanaNeural', '+6%', '-12Hz'], 'en': ['en-US-AvaMultilingualNeural', '+8%', '+0Hz']},
    'goat': {'ru': ['en-US-AndrewMultilingualNeural', '+8%', '+0Hz'], 'en': ['en-US-AndrewMultilingualNeural', '+8%', '+0Hz']},
    'low': {'ru': ['ru-RU-DmitryNeural', '-4%', '-50Hz'], 'en': ['en-US-ChristopherNeural', '-4%', '-45Hz'], 'fx': 'asubboost=boost=3,aecho=0.8:0.7:55|110:0.3|0.2'},
    'doc': {'ru': ['ru-RU-DmitryNeural', '-6%', '-22Hz'], 'en': ['en-US-ChristopherNeural', '-6%', '-22Hz'], 'fx': 'highpass=f=280,lowpass=f=3300,acrusher=bits=10:mix=0.25,vibrato=f=4:d=0.06,volume=1.7'},  # диктор старой кинохроники
    'k': {'ru': ['ru-RU-DmitryNeural', '+6%', '-30Hz'], 'en': ['en-US-ChristopherNeural', '+6%', '-24Hz']},  # читает факты
    'robot': {'ru': ['ru-RU-DmitryNeural', '+4%', '-10Hz'], 'en': ['en-US-AndrewMultilingualNeural', '+4%', '-10Hz'], 'fx': "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75,volume=1.6"},
}
# ответы игроков без указания голоса: читает диктор, без обработки
PLAIN = {'ru': ['ru-RU-DmitryNeural', '+0%', '-10Hz'], 'en': ['en-US-AndrewMultilingualNeural', '+0%', '-10Hz']}
# местный голос Silero для каждого героя: [диктор, высота]. q – вопросы, plain – фразы игроков
SIL = {'q': ['aidar', 1], 'plain': ['aidar', .97], 'k': ['eugene', 1.06], 'n': ['eugene', 1.1], 'goat': ['aidar', .94], 'f': ['xenia', .93], 'low': ['eugene', .82], 'robot': ['aidar', 1], 'doc': ['aidar', .9], 'boss': ['eugene', .87], 'ded': ['eugene', .84]}
def shift(k): return None if k == 1 else f'asetrate={48000 * k:.0f},aresample=48000,atempo={1 / k:.4f}'
# ---------- цифры словами: местная модель их не читает
_ONE = 'ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать'.split(); _TEN = '. . двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто'.split()
_HUN = ' сто двести триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот'.split(' '); _ORD = 'нулев перв втор трет четвёрт пят шест седьм восьм девят десят одиннадцат двенадцат тринадцат четырнадцат пятнадцат шестнадцат семнадцат восемнадцат девятнадцат'.split(); _ORT = '. . двадцат тридцат сороков пятидесят шестидесят семидесят восьмидесят девяност'.split()
def _many(n, a, b, c): return c if n % 100 in range(11, 15) else a if n % 10 == 1 else b if n % 10 in (2, 3, 4) else c
def number(n, fem=False):
    if n < 20: return {1: 'одна', 2: 'две'}.get(n, _ONE[n]) if fem else _ONE[n]
    if n < 100: return _TEN[n // 10] + (' ' + number(n % 10, fem) if n % 10 else '')
    if n < 1000: return _HUN[n // 100] + (' ' + number(n % 100, fem) if n % 100 else '')
    for k, names, f in ((10**9, ('миллиард', 'миллиарда', 'миллиардов'), False), (10**6, ('миллион', 'миллиона', 'миллионов'), False), (1000, ('тысяча', 'тысячи', 'тысяч'), True)):
        if n >= k: q = n // k; return (number(q, f) + ' ' if q > 1 else '') + _many(q, *names) + (' ' + number(n % k, fem) if n % k else '')
def ordinal(n, end):  # end: ой | ого | ом | ые | ых | ая | ую
    r = n % 100; last, head = (r, n - r) if 0 < r < 20 else (r % 10, n - r % 10) if r % 10 else (0, n); stem = _ORD[last] if last else None
    if stem is None:
        if r: stem, head = _ORT[r // 10], n - r
        elif n % 1000: stem, head = ('сот' if n % 1000 == 100 else {200: 'двухсот', 300: 'трёхсот', 400: 'четырёхсот'}.get(n % 1000, _ONE[n % 1000 // 100][:-1] + 'исот')), n - n % 1000
        else: stem, head = ('' if n == 1000 else {2000: 'двух', 3000: 'трёх'}.get(n, '')) + 'тысячн', 0
    if stem == 'трет': e = {'ой': 'ий', 'ого': 'ьего', 'ом': 'ьем', 'ые': 'ьи', 'ых': 'ьих', 'ая': 'ья', 'ую': 'ью'}[end]
    else: e = end if end != 'ой' or stem in ('нулев', 'втор', 'шест', 'седьм', 'восьм', 'сороков') else 'ый'
    return (number(head) + ' ' if head else '') + stem + e
def spell(t):
    t = re.sub(r'(?<=\d)[ \u00a0](?=\d{3}\b)', '', t); END = {'й': 'ой', 'го': 'ого', 'м': 'ом', 'х': 'ых', 'е': 'ые', 'я': 'ая', 'ю': 'ую'}
    t = re.sub(r'(\d+)-(го|й|м|х|е|я|ю)\b', lambda m: ordinal(int(m[1]), END[m[2]]), t)
    t = re.sub(r'(?<=[A-Za-zА-Яа-яё])-?(?=\d)|(?<=\d)(?=[A-Za-zА-Яа-яё])', ' ', t); t = re.sub(r'\bмлн\b', 'миллионов', re.sub(r'\bмлрд\b', 'миллиардов', t))
    t = re.sub(r'\b(\d{1,2}) (январ|феврал|март|апрел|ма|июн|июл|август|сентябр|октябр|ноябр|декабр)(я|а)\b', lambda m: ordinal(int(m[1]), 'ого') + ' ' + m[2] + m[3], t)
    t = re.sub(r'\b(\d{3,4}) (год|года|году|годом|год[аы])\b', lambda m: ordinal(int(m[1]), {'год': 'ой', 'года': 'ого', 'году': 'ом', 'годом': 'ом'}.get(m[2], 'ые')) + ' ' + m[2], t)
    t = re.sub(r'\b(\d{1,2}):(\d\d)\b', lambda m: number(int(m[1])) + ' ' + (number(int(m[2])) if int(m[2]) else 'ноль-ноль'), t)
    t = re.sub(r'(\d+),(\d)\b', lambda m: number(int(m[1]), True) + ' и ' + number(int(m[2]), True) + ' десят' + ('ая' if m[2] == '1' else 'ых'), t); t = re.sub(r'(\d+)\s*%', r'\1 процентов', t)
    for a, b in (('№', 'номер '), ('&', ' и '), ('+', ' плюс '), ('=', ' равно '), ('км/ч', 'километров в час'), ('/', ' ')): t = t.replace(a, b)
    return re.sub(r'\d+', lambda m: number(int(m[0])) if len(m[0]) < 12 else ' '.join(_ONE[int(c)] for c in m[0]), t)

_sil = {}
def fetch(urls, f, least):  # скачать файл один раз; недокачанное не остаётся
    import urllib.request
    if os.path.exists(f) and os.path.getsize(f) >= least: return True
    for u in urls:
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'zames'}), timeout=30) as r, open(f + '.part', 'wb') as h:
                while b := r.read(1 << 20): h.write(b)
            if os.path.getsize(f + '.part') >= least: os.replace(f + '.part', f); return True
        except Exception as e: print('не скачалось', u, repr(e)[:120], flush=True)
    raise RuntimeError('не скачалось: ' + os.path.basename(f))
def silero(text, name, f, lang='ru'):  # -> True, если прочитал. Модель грузится при первом вызове, 140 МБ скачиваются один раз
    import torch, wave
    if lang not in _sil:
        from torch.package import PackageImporter
        os.makedirs(os.path.join(ROOT, 'live', 'silero'), exist_ok=True); name_ = 'ru/v5_ru.pt' if lang == 'ru' else 'en/v3_en.pt'; w = os.path.join(ROOT, 'live', 'silero', name_[3:]); fetch(['https://models.silero.ai/models/tts/' + name_], w, 30_000_000)
        torch.set_num_threads(4); m = PackageImporter(w).load_pickle('tts_models', 'model'); m.to(torch.device('cuda' if torch.cuda.is_available() else 'cpu')); _sil[lang] = m
    t = re.sub(r'\s+', ' ', re.sub(r'[^\w\s.,!?:;«»"()…–-]', ' ', spell(text) if lang == 'ru' else text)).strip()[:600]
    if lang == 'ru':  # латиницу русская модель пропускает: читаем по буквам похоже
        t = re.sub(r'[A-Za-z]+', lambda m: latin(m.group(0)), t)
    if not re.search(r'\w', t): return False
    a = (_sil[lang].apply_tts(text=t, speaker=SIL.get(name, SIL['plain'])[0] if lang == 'ru' else 'en_6', sample_rate=48000).cpu().clamp(-1, 1) * 32000).short().numpy()
    with wave.open(f, 'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(48000); h.writeframes(a.tobytes())
    return True
def latin(w):
    s = w.lower()
    for a, b in (('sch', 'щ'), ('sh', 'ш'), ('ch', 'ч'), ('zh', 'ж'), ('th', 'з'), ('ph', 'ф'), ('oo', 'у'), ('ee', 'и'), ('ya', 'я'), ('yu', 'ю'), ('ck', 'к'), ('qu', 'кв')): s = s.replace(a, b)
    return s.translate(str.maketrans(dict(zip('abcdefghijklmnopqrstuvwyz', 'абкдефгхижклмнопкрстуввиз'), x='кс')))
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'

def read_json(f, d=None):
    try:
        with open(f, encoding='utf-8') as h: return json.load(h)
    except (OSError, ValueError): return {} if d is None else d

def part_voices(part):  # общий набор и голоса героев части
    return {**VOICES, **(read_json(os.path.join(ROOT, 'parts', str(part), 'lines.json')).get('_voices', {}) if re.fullmatch(r'\d+', str(part or '')) else {})}

def ffmpeg(*a): return subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], capture_output=True, text=True)

def duration(f, d=2.5):
    try: return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout or d)
    except (OSError, ValueError): return d

async def edge(text, voice, f, timeout):  # voice – [голос, темп, высота]
    import edge_tts
    await asyncio.wait_for(edge_tts.Communicate(text, voice[0], rate=voice[1], pitch=voice[2]).save(f), timeout)
    if os.path.getsize(f) <= 1500: raise RuntimeError('пустая запись')

def finish(src, f, fx=None, trim=True):  # обрезать тишину, наложить эффект героя, сохранить mp3; None – всё хорошо, иначе текст ошибки
    af = ','.join(x for x in (TRIM if trim else None, fx) if x); r = ffmpeg('-i', src, *(['-af', af] if af else []), '-b:a', '112k', '-f', 'mp3', f + '.t')
    if r.returncode: return r.stderr[:160]
    os.replace(f + '.t', f); return None

def imitate(spec, base):  # фильтр, который приближает запасной голос (base – его высота, Гц) к заданному: выше, ниже, быстрее
    want = (200 if re.search('Svetlana|Ava', spec[0]) else 120) + int(spec[2][:-2]); k = max(.72, min(1.45, want / base)); tempo = 1 + int(spec[1][:-1]) / 100
    return f'aresample=48000,asetrate={48000 * k:.0f},aresample=48000,atempo={tempo / k:.3f},aresample=24000'  # 24 кГц, как у Edge: на них рассчитаны эффекты героев

_say = None
def say_voices():  # {ru|en: голос} системы macOS
    global _say
    if _say is None:
        _say = {}
        try: L = re.findall(r'^(.+?)\s+([a-z]{2})[_-](\w+)\s+#', subprocess.run(['say', '-v', '?'], capture_output=True, text=True).stdout, re.M) if MAC else []
        except OSError: L = []
        for lang, best in (('ru', ('Milena', 'Katya', 'Yuri')), ('en', ('Samantha', 'Alex', 'Daniel'))):
            names = [n.strip() for n, l, _ in L if l == lang]; _say[lang] = next((n for b in best for n in sorted(names, key=len, reverse=True) if n.startswith(b)), names[0] if names else None)  # «Milena (Enhanced)» лучше простой
    return _say

def say(text, lang, f):  # голос macOS, работает без интернета
    v = say_voices().get(lang)
    if not v: return False
    r = subprocess.run(['say', '-v', v, '-o', f, '--file-format=WAVE', '--data-format=LEI16@22050', '-f', '-'], input=text, text=True, capture_output=True, timeout=20)
    return r.returncode == 0 and os.path.exists(f) and os.path.getsize(f) > 1500
