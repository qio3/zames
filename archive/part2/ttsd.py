# голос и перевод на лету: /read?t=...
import asyncio,hashlib,os,re,json,urllib.request,urllib.parse,edge_tts
from aiohttp import web
os.makedirs('voice/live',exist_ok=True)
def tr(t,to):
    u='https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=%s&dt=t&q=%s'%(to,urllib.parse.quote(t)); j=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=5)); return ''.join(x[0] for x in j[0] if x[0]),j[2]
def tr2(t,to): # запасной переводчик MyMemory
    src='ru' if re.search('[а-яё]',t,re.I) else 'en'
    if src==to: return t,src
    j=json.load(urllib.request.urlopen(urllib.request.Request('https://api.mymemory.translated.net/get?langpair=%s|%s&q=%s'%(src,to,urllib.parse.quote(t)),headers={'User-Agent':'Mozilla/5.0'}),timeout=6)); return j['responseData']['translatedText'],src
def trx(t,to):
    try: return tr2(t,to)
    except Exception as e: print('tr2',e,flush=True); return tr(t,to)
async def tts(t,v,r='+0%',p='+0Hz'):
    f='voice/live/'+hashlib.md5((t+v+r+p).encode()).hexdigest()[:14]+'.mp3'
    if not(os.path.exists(f) and os.path.getsize(f)>1500):
        for k in range(10):
            try: await edge_tts.Communicate(t,v,rate=r,pitch=p).save(f+'.p'); assert os.path.getsize(f+'.p')>1500; os.replace(f+'.p',f); break
            except Exception: await asyncio.sleep(.25)
        else: return None,0
    return '/'+f,os.path.getsize(f)*8/48000
async def read(q):
    t=q.query['t'][:200]; src='ru' if re.search('[а-яё]',t,re.I) else 'en'; to='en' if src=='ru' else 'ru'; lp=asyncio.get_running_loop(); T0=lp.time(); alt=None
    v=asyncio.create_task(tts(t,'ru-RU-DmitryNeural' if src=='ru' else 'en-US-AndrewMultilingualNeural','+0%','-10Hz')); d=asyncio.gather(lp.run_in_executor(None,trx,t,to),return_exceptions=True)
    try: url,dur=await asyncio.wait_for(asyncio.shield(v),7.6)
    except Exception: url,dur=None,0
    if not url: vv='ru-RU-DmitryNeural' if src=='ru' else 'en-US-AndrewMultilingualNeural'; url='/voice/live/'+hashlib.md5((t+vv+'+0%'+'-10Hz').encode()).hexdigest()[:14]+'.mp3'; dur=len(t)/13+1.2
    t1=lp.time()-T0
    try: r=(await asyncio.wait_for(asyncio.shield(d),max(.3,7.8-t1)))[0]; alt=r[0] if isinstance(r,tuple) else None
    except Exception: pass
    print('read',src,'voice %.1f total %.1f'%(t1,lp.time()-T0),bool(url),bool(alt),flush=True); alt=alt or t; return web.json_response(dict(ru=t if src=='ru' else alt,en=t if src=='en' else alt,src=src,url=url,dur=dur))
app=web.Application(); app.router.add_get('/read',read); web.run_app(app,host='127.0.0.1',port=int(os.environ.get('P','2031')),print=None)
