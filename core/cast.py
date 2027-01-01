# Открыть игру на телевизоре с Chromecast или Android TV: python core/cast.py
# Адрес телевизора (tvIp) и порт берутся из config.json
import json,os,socket,sys,time,pychromecast
from pychromecast.controllers.dashcast import DashCastController
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); C=json.load(open(R+'/config.json',encoding='utf-8')) if os.path.exists(R+'/config.json') else {}
if not C.get('tvIp'): sys.exit('Добавь в config.json адрес телевизора: {"tvIp": "192.168.x.x"}')
s=socket.socket(socket.AF_INET,socket.SOCK_DGRAM); s.connect((C['tvIp'],9)); me=C.get('ip') or s.getsockname()[0]; s.close()
c=pychromecast.get_chromecast_from_host((C['tvIp'],8009,None,None,None)); c.wait(timeout=12); c.quit_app(); time.sleep(2.5)  # без закрытия повторное открытие игнорируется
d=DashCastController(); c.register_handler(d); d.load_url(f"http://{me}:{C.get('port',2027)}/tv?r={int(time.time())}",force=True); time.sleep(6); print('на телевизоре:',c.app_display_name)
