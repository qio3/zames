import asyncio,os,json,edge_tts
from lines import L
V={'santa':(('ru-RU-DmitryNeural','+6%','-22Hz'),('en-US-ChristopherNeural','+6%','-14Hz')),'goat':(('ru-RU-SvetlanaNeural','+12%','+55Hz'),('en-US-AvaMultilingualNeural','+10%','+48Hz'))}
async def one(f,t,v,s):
    if os.path.exists(f) and os.path.getsize(f)>2000: return
    async with s:
        for k in range(9):
            try: await edge_tts.Communicate(t,v[0],rate=v[1],pitch=v[2]).save(f+'.part'); assert os.path.getsize(f+'.part')>2000; os.replace(f+'.part',f); return
            except Exception as e: err=e; await asyncio.sleep(1+k*.6)
        print('FAIL',f,str(err)[:50])
async def main():
    s=asyncio.Semaphore(5); T=[]
    for k,(ru,en,v) in L.items(): T+=[one(f'voice/{k}_ru.mp3',ru,V[v][0],s),one(f'voice/{k}_en.mp3',en,V[v][1],s)]
    await asyncio.gather(*T); json.dump({k:[ru,en] for k,(ru,en,_) in L.items()},open('public/vo.json','w',encoding='utf-8'),ensure_ascii=False); print('voices',len(L)*2)
asyncio.run(main())
