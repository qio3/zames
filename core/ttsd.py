# голос и перевод для фраз игроков, порт 2031. Перевод: opus-mt на видеокарте. Голос: Edge, запасной Silero (локально)
import asyncio,hashlib,os,re,json,subprocess,threading,time,wave,torch,edge_tts,numpy as np
from concurrent.futures import ThreadPoolExecutor
from aiohttp import web
os.environ.setdefault('HF_HUB_OFFLINE','1'); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); os.makedirs('live/voice',exist_ok=True); DEV='cuda' if torch.cuda.is_available() else 'cpu'; M={}; ex=ThreadPoolExecutor(1); ex2=ThreadPoolExecutor(1)
def load():
    from transformers import MarianMTModel,MarianTokenizer
    for k in ('ru-en','en-ru'):
        n='Helsinki-NLP/opus-mt-'+k; M[k]=(MarianTokenizer.from_pretrained(n),MarianMTModel.from_pretrained(n).to(DEV).eval()); print('model',k,flush=True)
def loads():
    for k,l,s in (('ru','ru','v4_ru'),('en','en','v3_en')):
        m,_=torch.hub.load('snakers4/silero-models','silero_tts',language=l,speaker=s,trust_repo=True); m.to(torch.device(DEV)); M['s_'+k]=m; print('silero',k,flush=True)
def safe(f):
    def g():
        try: f()
        except Exception as e: print('LOADFAIL',f.__name__,repr(e)[:300],flush=True)
    return g
ex.submit(safe(load)); ex2.submit(safe(loads))
def warm():
    for _ in range(3): tr('Привет, как дела?','ru-en'); tr('Hello, how are you?','en-ru')
    print('warm tr',flush=True)
def warm2():
    for i,(t,s) in enumerate([('Привет, как дела сегодня?','ru'),('Hello my friend','en'),('Коза съела салат','ru'),('The goat ate it','en')]*2): silero(t,s,'live/voice/_w%d.mp3'%i)
    print('warm voice',flush=True)
def tr(t,k):
    if k not in M: return None
    tok,m=M[k]; parts=[p for p in re.split(r'(?<=[.!?…])\s+',t) if p.strip()] or [t]
    with torch.no_grad(): o=m.generate(**tok(parts,return_tensors='pt',padding=True).to(DEV),max_new_tokens=120,num_beams=4)
    return ' '.join(tok.batch_decode(o,skip_special_tokens=True))
def silero(t,src,f):
    m=M.get('s_'+src)
    if m is None: return False
    a=m.apply_tts(text=t[:400],speaker='eugene' if src=='ru' else 'en_6',sample_rate=48000).cpu().numpy(); w=f+'.wav'
    with wave.open(w,'wb') as h: h.setnchannels(1); h.setsampwidth(2); h.setframerate(48000); h.writeframes((np.clip(a,-1,1)*32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-f','mp3','-b:a','96k',f+'.s'],check=True); os.remove(w); os.replace(f+'.s',f); return True
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout or 2.5)
VO={'ru':('ru-RU-DmitryNeural','+0%','-10Hz'),'en':('en-US-AndrewMultilingualNeural','+0%','-10Hz'),'kr_ru':('ru-RU-DmitryNeural','-8%','-45Hz'),'kr_en':('en-US-ChristopherNeural','-8%','-40Hz')}
ex.submit(safe(warm)); ex2.submit(safe(warm2))
async def edge(t,v,f): await edge_tts.Communicate(t,v[0],rate=v[1],pitch=v[2]).save(f+'.p'); assert os.path.getsize(f+'.p')>1500; os.replace(f+'.p',f)
async def tts(t,src):
    f='live/voice/'+hashlib.md5((t+src).encode()).hexdigest()[:14]+'.mp3'; lp=asyncio.get_running_loop(); how='cache'
    if not(os.path.exists(f) and os.path.getsize(f)>1500):
        try: await asyncio.wait_for(edge(t,VO[src],f),3.6); how='edge'
        except Exception:
            try: how='silero' if await lp.run_in_executor(ex2,silero,t,src,f) else 'none'
            except Exception as e: print('silero',repr(e)[:200],flush=True); how='none'
        if how=='none':
            try: await asyncio.wait_for(edge(t,VO[src],f),5); how='edge2'
            except Exception: return None,2.5,how
    return '/tts/'+os.path.basename(f),await lp.run_in_executor(None,dur,f),how
async def read(q):
    t=q.query['t'][:220]; src='ru' if re.search('[а-яё]',t,re.I) else 'en'; lp=asyncio.get_running_loop(); T0=lp.time()
    async def T():
        try: return await asyncio.wait_for(lp.run_in_executor(ex,tr,t,'ru-en' if src=='ru' else 'en-ru'),6)
        except Exception as e: print('tr',repr(e)[:150],flush=True)
    (url,d,how),alt=await asyncio.gather(tts(t,src),T()); print('read',src,how,'%.1fs'%(lp.time()-T0),bool(alt),flush=True); alt=alt or t; return web.json_response(dict(ru=t if src=='ru' else alt,en=t if src=='en' else alt,src=src,url=url,dur=d))
app=web.Application(); app.router.add_get('/read',read); web.run_app(app,host='127.0.0.1',port=int(os.environ.get('P','2031')),print=None)
