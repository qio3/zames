# Закрыли окно терминала с игрой: всё должно погаснуть само. Только mac и linux: python3 test/hangup.py
import json, os, pty, subprocess, sys, time, urllib.request
ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.chdir(ROOT); os.environ.update(PORT='2448', TTS='http://127.0.0.1:2449', DP='2450')
ours = lambda: [l.strip()[:150] for l in subprocess.run(['ps', '-axww', '-o', 'pid=,command='], capture_output=True, text=True).stdout.splitlines() if any(f'{ROOT}/{x}' in l for x in ('core/start', 'core/server', 'core/stage', 'core/ttsd', 'live/prof2450')) or 'ollama serve' in l or 'caffeinate -dims' in l]

def status():
    try: return json.load(urllib.request.urlopen('http://127.0.0.1:2448/status', timeout=2))
    except OSError: return {}

if '--term' in sys.argv:  # «терминал»: держит игру и читает её вывод, пока его не убьют
    pid, fd = pty.fork()
    if not pid: os.execvp('node', ['node', f'{ROOT}/core/start.js', '--window'])
    while os.read(fd, 4096): pass
term = subprocess.Popen([sys.executable, __file__, '--term'])
for _ in range(60):
    if status().get('stage'): break
    time.sleep(1)
time.sleep(3); was = ours(); print('работает процессов:', len(was)); term.kill(); term.wait()
for _ in range(20):
    time.sleep(.5); left = ours()
    if not left: break
print('✓ всё погасло' if was and not left else '✗ осталось:\n' + '\n'.join(left)); sys.exit(0 if was and not left else 1)
