import asyncio,os,json,subprocess,edge_tts
from concurrent.futures import ThreadPoolExecutor
L=json.load(open('lines.json',encoding='utf-8')); N={'s':'santa','g':'goat','k':'kr'}
V={'s':(('ru-RU-DmitryNeural','+10%','-20Hz'),('en-US-ChristopherNeural','+10%','-14Hz')),'g':(('ru-RU-SvetlanaNeural','+15%','+55Hz'),('en-US-AvaMultilingualNeural','+12%','+48Hz')),'k':(('ru-RU-DmitryNeural','-4%','-50Hz'),('en-US-ChristopherNeural','-4%','-45Hz'))}
async def one(f,t,v,s):
    if os.path.exists(f) and os.path.getsize(f)>2000: return
    async with s:
        for k in range(12):
            try: await asyncio.wait_for(edge_tts.Communicate(t,v[0],rate=v[1],pitch=v[2]).save(f+'.part'),12); assert os.path.getsize(f+'.part')>2000; os.replace(f+'.part',f); return
            except Exception as e: err=e; await asyncio.sleep(.6+k*.5)
        print('FAIL',f,str(err)[:60],flush=True)
async def main():
    s=asyncio.Semaphore(6); T=[]
    for k,(ru,en,v) in L.items(): T+=[one(f'voice/{k}_ru.mp3',ru,V[v][0],s),one(f'voice/{k}_en.mp3',en,V[v][1],s)]
    await asyncio.gather(*T); json.dump({k:[ru,en] for k,(ru,en,_) in L.items()},open('public/vo.json','w',encoding='utf-8'),ensure_ascii=False)
asyncio.run(main())
def eff(k): # Крампус: эхо и низ
    for l in('ru','en'):
        f=f'voice/{k}_{l}.mp3'; m=f+'.fx'
        if os.path.exists(f) and not os.path.exists(m): subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af','asubboost=boost=3,aecho=0.8:0.7:55|110:0.32|0.2,volume=1.5','-f','mp3',f+'.t'],check=True); os.replace(f+'.t',f); open(m,'w').close()
def trim(k):
    for l in('ru','en'):
        f=f'voice/{k}_{l}.mp3'; m=f+'.tr'
        if os.path.exists(f) and not os.path.exists(m): subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-af','silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse','-b:a','128k','-f','mp3',f+'.t'],check=True); os.replace(f+'.t',f); open(m,'w').close()
with ThreadPoolExecutor(8) as e: list(e.map(trim,L)); list(e.map(eff,[k for k in L if L[k][2]=='k']))
def d(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout or 2.5)
with ThreadPoolExecutor(8) as e: D=dict(zip(L,e.map(lambda k:round(d(f'voice/{k}_ru.mp3')+d(f'voice/{k}_en.mp3'),2),L)))
S=json.load(open('data/story3.json',encoding='utf-8'))
for s in S: s['d']=[round(D[f"st_{s['id']}_{i}"]+.5,2) for i in range(len(s['slots'])+1)]
json.dump(S,open('data/story3.json','w',encoding='utf-8'),ensure_ascii=False); json.dump(D,open('data/dur.json','w')); print('voices',len(L)*2,'max',sorted(D.items(),key=lambda x:-x[1])[:12])
