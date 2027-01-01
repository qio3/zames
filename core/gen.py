# Озвучка реплик части: python core/gen.py 4   -> parts/4/voice/*.mp3, vo.json, dur.json
# lines.json: {"ключ": ["по-русски", "in English", "голос"], "_voices": {"имя": {"ru": [голос, темп, высота], "en": [...], "fx": "фильтр ffmpeg"}}}
import asyncio,os,json,subprocess,sys,hashlib,edge_tts
from concurrent.futures import ThreadPoolExecutor
sys.stdout.reconfigure(encoding='utf-8'); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')); P=f'parts/{sys.argv[1]}'; O=P+'/voice'; os.makedirs(O,exist_ok=True)
L={**json.load(open('core/lines.json',encoding='utf-8')),**json.load(open(P+'/lines.json',encoding='utf-8'))}
V={'n':{'ru':['ru-RU-DmitryNeural','+10%','-18Hz'],'en':['en-US-ChristopherNeural','+10%','-12Hz']},'f':{'ru':['ru-RU-SvetlanaNeural','+8%','+0Hz'],'en':['en-US-AvaMultilingualNeural','+8%','+0Hz']},'goat':{'ru':['ru-RU-SvetlanaNeural','+15%','+55Hz'],'en':['en-US-AvaMultilingualNeural','+12%','+48Hz']},'low':{'ru':['ru-RU-DmitryNeural','-4%','-50Hz'],'en':['en-US-ChristopherNeural','-4%','-45Hz'],'fx':'asubboost=boost=3,aecho=0.8:0.7:55|110:0.3|0.2'},'robot':{'ru':['ru-RU-DmitryNeural','+4%','-10Hz'],'en':['en-US-AndrewMultilingualNeural','+4%','-10Hz'],'fx':'afftfilt=real=\'hypot(re,im)*sin(0)\':imag=\'hypot(re,im)*cos(0)\':win_size=512:overlap=0.75,volume=1.6'},**L.pop('_voices',{})}
tag=lambda k,l:hashlib.md5(json.dumps([L[k][l=='en'],V[L[k][2] if len(L[k])>2 else 'n']],ensure_ascii=False).encode()).hexdigest()[:10]; old=json.load(open(O+'/tags.json')) if os.path.exists(O+'/tags.json') else {}; new={}
async def one(k,l,s):
    f=f'{O}/{k}_{l}.mp3'; h=tag(k,l); v=V[L[k][2] if len(L[k])>2 else 'n']; t=L[k][l=='en']
    if old.get(f'{k}_{l}')==h and os.path.exists(f) and os.path.getsize(f)>1000: new[f'{k}_{l}']=h; return
    async with s:
        for i in range(10):
            try: await asyncio.wait_for(edge_tts.Communicate(t,v[l][0],rate=v[l][1],pitch=v[l][2]).save(f+'.part'),12); assert os.path.getsize(f+'.part')>1500; break
            except Exception as e: err=e; await asyncio.sleep(.5+i*.5)
        else: print('FAIL',k,l,str(err)[:60],flush=True); return
        fx='silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse'+(','+v['fx'] if v.get('fx') else '')
        r=await asyncio.get_running_loop().run_in_executor(None,lambda:subprocess.run(['ffmpeg','-v','error','-y','-i',f+'.part','-af',fx,'-b:a','112k','-f','mp3',f+'.t'],capture_output=True,text=True)); 
        if r.returncode: print('FX',k,r.stderr[:120]); os.replace(f+'.part',f+'.t')
        os.replace(f+'.t',f); new[f'{k}_{l}']=h
async def main(): s=asyncio.Semaphore(5); await asyncio.gather(*[one(k,l,s) for k in L for l in('ru','en')])
asyncio.run(main()); json.dump(new,open(O+'/tags.json','w'))
def d(f): return round(float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout or 2.5),2)
with ThreadPoolExecutor(8) as e: R=list(e.map(lambda k:[d(f'{O}/{k}_{l}.mp3') if os.path.exists(f'{O}/{k}_{l}.mp3') else max(1.5,len(L[k][l=='en'])/15) for l in('ru','en')],L))
json.dump(dict(zip(L,R)),open(O+'/dur.json','w')); json.dump({k:v[:2] for k,v in L.items()},open(O+'/vo.json','w',encoding='utf-8'),ensure_ascii=False); print('голосов',len(new),'из',len(L)*2,'длинные:',sorted(((r[0],k) for k,r in zip(L,R)),reverse=True)[:6])
