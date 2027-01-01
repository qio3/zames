# Открыть игру на телевизоре с Chromecast или Android TV: python core/cast.py
#   --list          показать, какие телевизоры видны в сети, и ничего не открывать
#   --pick 2        выбрать другой: номер из списка или часть названия
# Телевизор находится сам, выбор запоминается в config.json (tvIp, tvName). Адрес можно вписать и руками.
# Окружение: TV_IP – только этот адрес, без поиска (можно с портом); TV_WAIT – сколько секунд искать, 0 – не искать
# Код выхода: 0 – открыто, 2 – телевизора не видно, 3 – телевизор не отвечает, 4 – не хватает pychromecast
import errno, json, logging, os, socket, sys, time
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
try:
    import pychromecast, pychromecast.dial
    from pychromecast.controllers.dashcast import DashCastController
    from pychromecast.discovery import CastBrowser, SimpleCastListener
except ImportError as e:
    print('Нет pychromecast:', e, '\nПоставить: bash setup.sh (Windows: setup.ps1)'); sys.exit(4)

logging.disable(logging.CRITICAL)  # свои сообщения понятнее
CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'config.json')
LAN_HINT = '''macOS не пускает программу в домашнюю сеть. «Системные настройки» → «Конфиденциальность и безопасность» → «Локальная сеть»:
включите программу, из которой запущена игра, и перезапустите её. Из «Терминала» (Играть.command) разрешение не нужно.'''

def config():
    if not os.path.exists(CONFIG): return {}
    with open(CONFIG, encoding='utf-8-sig') as f: return json.load(f)

def remember(**new):
    try: c = config()
    except ValueError: return print('config.json испорчен, выбор телевизора не сохранён')
    if all(c.get(k) == v for k, v in new.items()): return
    c.update(new)
    with open(CONFIG + '.new', 'w', encoding='utf-8') as f: json.dump(c, f, ensure_ascii=False, indent=2); f.write('\n')
    os.replace(CONFIG + '.new', CONFIG)

# ---------- поиск
SPEAKER = ('home mini', 'nest mini', 'nest audio', 'google home', 'speaker', 'soundbar', 'audio')
DISPLAY = ('hub', 'smart display', 'smart clock')
TV = ('tv', 'chromecast', 'bravia', 'shield', 'streamer', 'projector', 'box', 'stick')

def rank(d):  # чем больше, тем вероятнее, что это телевизор
    m = f'{d.model_name} {d.friendly_name}'.lower()
    if d.cast_type in ('audio', 'group') or any(w in m for w in SPEAKER): return -1
    return 0 if any(w in m for w in DISPLAY) else 2 if any(w in m for w in TV) else 1

def search(seconds):
    if seconds <= 0: return []
    import zeroconf
    try: zc = zeroconf.Zeroconf()
    except OSError as e: print('Поиск не запустился:', e); return []
    b = CastBrowser(SimpleCastListener(), zc); b.start_discovery(); time.sleep(seconds); found = list(b.devices.values())
    found = [pychromecast.dial.get_cast_type(d, zc, 4) if d.cast_type is None else d for d in found]; b.stop_discovery()  # незнакомую модель спрашиваем, есть ли у неё экран
    return sorted((d for d in found if rank(d) >= 0), key=lambda d: (-rank(d), d.friendly_name or ''))

def show(found, chosen=None):
    for i, d in enumerate(found, 1): print(f"  {i}. {d.friendly_name} ({d.model_name}, {d.host}){' – выбран' if d is chosen else ''}")

def choose(found, want=None):
    if want: return next((d for i, d in enumerate(found, 1) if want == str(i) or want.lower() in (d.friendly_name or '').lower()), None)
    return found[0] if found else None

# ---------- связь
def reach(ip, port=8009):  # None – отвечает, иначе причина
    try: socket.create_connection((ip, port), timeout=4).close(); return None
    except OSError as e: return e.errno or errno.ETIMEDOUT

def lan_denied():  # macOS 15+: без разрешения «Локальная сеть» отправка в домашнюю сеть сразу даёт ошибку
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.sendto(b'\0' * 12, ('224.0.0.251', 5353)); return False
    except OSError as e: return sys.platform == 'darwin' and e.errno == errno.EHOSTUNREACH
    finally: s.close()

def my_ip(ip):  # каким адресом этот компьютер виден телевизору
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect((ip, 9)); return s.getsockname()[0]
    finally: s.close()

def open_game(ip, name, url, port=8009):
    c = pychromecast.get_chromecast_from_host((ip, port, None, None, name)); c.wait(timeout=12)
    c.quit_app(); time.sleep(2.5)  # без закрытия повторное открытие игнорируется
    d = DashCastController(); c.register_handler(d); d.load_url(url, force=True)
    for _ in range(20):
        time.sleep(.5)
        if c.app_id == d.supporting_app_id: time.sleep(1.5); return True
    return False

def main():
    a = sys.argv[1:]; want = a[a.index('--pick') + 1] if '--pick' in a[:-1] else None; wait = 0 if os.environ.get('TV_IP') else float(os.environ.get('TV_WAIT', 7)); C = config()
    if '--list' in a:
        found = search(wait); print('Телевизоры в сети:' if found else 'Телевизоров не видно.'); show(found); return 0 if found else 2
    ip, name, port = os.environ.get('TV_IP') or C.get('tvIp'), C.get('tvName'), 8009
    if ip and ':' in ip: ip, port = ip.split(':')[0], int(ip.split(':')[1])
    bad = reach(ip, port) if ip and not want else True
    if bad:
        if ip and not want: print(f'Телевизор {name or ip} не отвечает' + (', ищу в сети…' if wait else '.'))
        found = search(wait)
        if ip and not want and name: found = [d for d in found if d.friendly_name == name] or found
        d = choose(found, want)
        if not d:
            if lan_denied(): print(LAN_HINT)
            print(f'Телевизор «{want}» не найден.' if want else 'Телевизор не найден. Включите его и проверьте, что он в той же сети Wi-Fi, не в гостевой. Адрес можно вписать в config.json: {"tvIp": "адрес"}.'); show(found); return 2
        if len(found) > 1: print('Телевизоры в сети:'); show(found, d); print('Нужен другой: core/cast.py --pick <номер>')
        ip, name, port = d.host, d.friendly_name, d.port or 8009; bad = reach(ip, port)
        if bad:
            print(f'Телевизор «{name}» ({ip}) виден, но не отвечает.'); print(LAN_HINT if sys.platform == 'darwin' and bad == errno.EHOSTUNREACH else 'Включите его или перезагрузите.'); return 3
        remember(tvIp=ip, tvName=name)
    url = f"http://{C.get('ip') or my_ip(ip)}:{os.environ.get('PORT') or C.get('port', 2027)}/tv?r={int(time.time())}"
    try: ok = open_game(ip, name, url, port)
    except Exception as e: print(f'Телевизор {name or ip} не открыл игру: {type(e).__name__} {e}'); return 3
    print(f'Открываю на телевизоре {name or ip}: {url}' if ok else f'Телевизор {name or ip} не запустил DashCast. Откройте на нём в браузере {url}'); return 0 if ok else 3

if __name__ == '__main__':
    code = main(); sys.stdout.flush(); os._exit(code)  # потоки pychromecast не держат выход
