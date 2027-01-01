# Если телевизор посреди игры потерял картинку, открыть её заново.
# Выключенный телевизор не будит: проверяет только во время игры.
import json, os, subprocess, sys, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); CONFIG = os.path.join(HERE, '..', 'config.json')

def config():
    try:
        with open(CONFIG, encoding='utf-8-sig') as f: return json.load(f)
    except (OSError, ValueError): return {}

miss = 0
while True:
    c = config(); port = os.environ.get('PORT') or c.get('port', 2027); tv = os.environ.get('TV_IP') or c.get('tvIp')
    tv = tv and tv.split(':')[0]
    try:
        with urllib.request.urlopen(f'http://127.0.0.1:{port}/status', timeout=4) as r: s = json.load(r)
        playing = s['players'] > 0 and not s['phase'].startswith(('lobby', 'podium')); seen = tv in s['screens'] if tv else True
    except Exception: playing, seen = False, True
    miss = miss + 1 if playing and not seen else 0
    if miss >= 4:
        print('картинки на телевизоре нет, открываю заново', flush=True); miss = 0
        try: subprocess.run([sys.executable, os.path.join(HERE, 'cast.py')], timeout=90)
        except subprocess.TimeoutExpired: print('телевизор не ответил', flush=True)
    time.sleep(4)
