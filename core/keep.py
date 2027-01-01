# Если телевизор посреди игры потерял картинку, открыть её заново. Выключенный телевизор не будит: проверяет только во время игры
import json,os,subprocess,sys,time,urllib.request
H=os.path.dirname(os.path.abspath(__file__)); C=json.load(open(H+'/../config.json',encoding='utf-8')) if os.path.exists(H+'/../config.json') else {}; miss=0
while True:
    try: s=json.load(urllib.request.urlopen(f"http://127.0.0.1:{C.get('port',2027)}/status",timeout=4)); play=s['players']>0 and not s['phase'].startswith(('lobby','podium')); ok=C.get('tvIp') in s['screens']
    except Exception: play=False; ok=True
    miss=miss+1 if play and not ok else 0
    if miss>=4: subprocess.run([sys.executable,H+'/cast.py'],timeout=60); miss=0
    time.sleep(4)
