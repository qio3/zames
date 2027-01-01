# Запуск в настоящем терминале: вопрос про ключ DeepSeek и закрытие окна. Только mac и linux: python3 test/term.py
# Ключ здесь выдуманный; если у вас уже есть настоящий, его не трогаем и эту часть пропускаем.
import json, os, pty, select, stat, subprocess, sys, time, urllib.request
ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.chdir(ROOT); os.environ.update(PORT='2448', TTS='http://127.0.0.1:2449', DP='2450')
KEY, FAKE = 'live/deepseek.key', 'sk-proverka0000proverka0000'

if '--term' in sys.argv:  # «окно терминала»: передаёт игре нажатия со своего stdin, её вывод отдаёт в stdout
    pid, fd = pty.fork()
    if not pid: os.execvp('node', ['node', f'{ROOT}/core/start.js', '4', '--window'])
    while True:
        for f in select.select([fd, 0], [], [])[0]:
            try: b = os.read(f, 4096)
            except OSError: sys.exit()
            if not b: sys.exit()
            os.write(1 if f == fd else fd, b)

ps = lambda: subprocess.run(['ps', '-axww', '-o', 'pid=,command='], capture_output=True, text=True).stdout
ours = lambda: [l.strip()[:150] for l in ps().splitlines() if any(f'{ROOT}/{x}' in l for x in ('core/start', 'core/server', 'core/stage', 'core/ttsd', 'live/prof2450')) or 'caffeinate -dims' in l]
bad = 0
def check(name, ok, note=''):
    global bad; bad += not ok; print('✓' if ok else '✗', name, note, flush=True)

class Term:
    def __init__(s): s.p = subprocess.Popen([sys.executable, __file__, '--term'], stdin=subprocess.PIPE, stdout=subprocess.PIPE); os.set_blocking(s.p.stdout.fileno(), False); s.out = ''
    def wait(s, text, sec=20):
        for _ in range(sec * 5):
            s.out += (s.p.stdout.read() or b'').decode('utf-8', 'replace')
            if text in s.out: return True
            time.sleep(.2)
        return False
    def type(s, t): s.p.stdin.write(t.encode()); s.p.stdin.flush()
    def close(s):  # окно закрыли крестиком
        s.p.kill(); s.p.wait(); left = ours()
        for _ in range(24):
            if not left: break
            time.sleep(.5); left = ours()
        return left

if not os.path.exists(KEY) and not os.environ.get('DEEPSEEK_API_KEY'):
    t = Term(); check('спрашивает ключ', t.wait('Вставь ключ DeepSeek')); t.type('что-то не то\r'); check('чужое не принимает', t.wait('На ключ не похоже')); t.type(FAKE + '\r'); check('сохраняет ключ', t.wait('Ключ сохранён'))
    check('права 600', os.path.exists(KEY) and stat.S_IMODE(os.stat(KEY).st_mode) == 0o600 and open(KEY).read() == FAKE); check('ключа нет на экране и в списке процессов', FAKE not in t.out and '••••' in t.out and FAKE not in ps())
    left = t.close(); os.path.exists(KEY) and os.remove(KEY); check('закрыли окно сразу – всё погасло', not left, ' | '.join(left))
t = Term()
if not os.path.exists(KEY): t.wait('Вставь ключ DeepSeek'); t.type('\r')
def stage():
    try: return json.load(urllib.request.urlopen('http://127.0.0.1:2448/status', timeout=2)).get('stage')
    except OSError: return False
for _ in range(60):
    if stage(): break
    time.sleep(1)
check('без ключа игра запускается', stage()); time.sleep(3); n = len(ours()); left = t.close(); check('закрыли окно – всё погасло', n > 3 and not left, f'было процессов {n} ' + ' | '.join(left)); sys.exit(bool(bad))
