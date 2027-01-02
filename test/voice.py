# Проверка голоса: python test/voice.py <часть> <номер раунда> <порт> [сек]. Гоняет один раунд с ботами и печатает, что прозвучало, что оборвалось и где была тишина
import os,sys,time,subprocess,json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf-8'); part,idx,port=sys.argv[1:4]; sec=int(sys.argv[4]) if len(sys.argv)>4 else 100; tag=f'live/vc{part}_{idx}'
env={**os.environ,'PART':part,'PORT':port,'NOTREE':'1','NOMIX':'1','FAST':'1','SLOW':os.environ.get('SLOW','5'),'SAVE':tag+'.json','SAGA':tag+'s.json'}; env.setdefault('TTS','http://127.0.0.1:2032'); os.path.exists(tag+'.json') and os.remove(tag+'.json')
srv=subprocess.Popen(['node','core/server.js'],env=env,stdout=open(tag+'.log','w'),stderr=subprocess.STDOUT); time.sleep(1); bots=None; seq=[]; err=[]
try:
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']); g=b.new_page(viewport={'width':960,'height':540}); g.on('pageerror',lambda e:err.append(str(e)[:200])); g.goto(f'http://127.0.0.1:{port}/stage.html'); g.evaluate("()=>{const r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>setTimeout(()=>r(f),90)}")
        bots=subprocess.Popen(['node','test/bots.js',port,'6',idx,'1'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); t0=time.time(); last=None
        while time.time()-t0<sec:
            s=g.evaluate("()=>{const s=__st.D&&__st.D.s;if(!s)return null;const t=x=>x&&x.ru?x.ru:typeof x==='string'?x:'';return [[s.phase,s.kind||s.g||s.k||'',s.st||'',s.i||''].join(' ').trim(),t(s.q)||t(s.line)||t(s.text)||t(s.n)||'',s.phase==='read'?s.orig:s.fact?t(s.fact):'',performance.now()]}")
            if s and s[:3]!=last: last=s[:3]; seq.append(s)
            if s and s[0].startswith('podium') and len(seq)>3: break
            time.sleep(.12)
        vo=g.evaluate("()=>window.__vo.map(x=>({...x}))"); end=g.evaluate("()=>performance.now()"); b.close()
finally:
    bots and bots.kill(); srv.kill()
cut=bad=silent=0; skip=('lobby','pick','wait','scores','podium','textres','microres','groups','after','hand','minires','gains')
for i,(k,q,x,t) in enumerate(seq):
    e=seq[i+1][3] if i+1<len(seq) else end; V=[v for v in vo if t-260<=v['t0']<e-260]; note=[]
    for v in V:
        u=v['u'].split('/')[-1][:22]
        if 'ms' not in v: note.append(u+' ещё идёт')
        elif v.get('ok'): note.append(f"✓{v['d']/1000:.1f}с")
        elif v['d']==0: bad+=1; note.append('✗ НЕ ЗАГРУЗИЛОСЬ '+u)
        else: cut+=1; note.append(f"✂ оборвано {v['ms']/1000:.1f} из {v['d']/1000:.1f} с")
    dumb=not V and not k.startswith(skip) and e-t>1500; silent+=dumb
    if dumb or any('✗' in n or '✂' in n for n in note) or os.environ.get('FULL'): print(f"  {k:24} {(e-t)/1000:5.1f}с | {(q or x)[:44]:44} | {' '.join(note) or '— ТИШИНА'}")
print(f'часть {part} раунд {idx}: реплик {len(vo)}, оборвано {cut}, не загрузилось {bad}, тихих экранов {silent}, ошибки {err[:2]}')
