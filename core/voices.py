# Голоса и обработка звука, общие для озвучки частей (gen.py) и чтения вслух во время игры (ttsd.py)
import asyncio, json, os, re, subprocess, sys
CORE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(CORE, '..'); MAC = sys.platform == 'darwin'

# имя: {ru|en: [голос Edge, темп, высота], fx: фильтр ffmpeg}. Порядок полей не менять: по нему gen.py узнаёт готовые файлы
VOICES = {
    'n': {'ru': ['ru-RU-DmitryNeural', '+10%', '-18Hz'], 'en': ['en-US-ChristopherNeural', '+10%', '-12Hz']},
    'f': {'ru': ['ru-RU-SvetlanaNeural', '+8%', '+0Hz'], 'en': ['en-US-AvaMultilingualNeural', '+8%', '+0Hz']},
    'goat': {'ru': ['ru-RU-SvetlanaNeural', '+15%', '+55Hz'], 'en': ['en-US-AvaMultilingualNeural', '+12%', '+48Hz']},
    'low': {'ru': ['ru-RU-DmitryNeural', '-4%', '-50Hz'], 'en': ['en-US-ChristopherNeural', '-4%', '-45Hz'], 'fx': 'asubboost=boost=3,aecho=0.8:0.7:55|110:0.3|0.2'},
    'doc': {'ru': ['ru-RU-DmitryNeural', '-6%', '-22Hz'], 'en': ['en-US-ChristopherNeural', '-6%', '-22Hz'], 'fx': 'highpass=f=280,lowpass=f=3300,acrusher=bits=10:mix=0.25,vibrato=f=4:d=0.06,volume=1.7'},  # диктор старой кинохроники
    'robot': {'ru': ['ru-RU-DmitryNeural', '+4%', '-10Hz'], 'en': ['en-US-AndrewMultilingualNeural', '+4%', '-10Hz'], 'fx': "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75,volume=1.6"},
}
# ответы игроков без указания голоса: читает диктор, без обработки
PLAIN = {'ru': ['ru-RU-DmitryNeural', '+0%', '-10Hz'], 'en': ['en-US-AndrewMultilingualNeural', '+0%', '-10Hz']}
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
