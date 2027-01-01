# Скриншоты сцены и телефона во время прогона с ботами: shots.py <порт> <сек> <метка> <папка>
import sys,time,os
from playwright.sync_api import sync_playwright
port,dur,tag,D=sys.argv[1],float(sys.argv[2]),sys.argv[3],sys.argv[4]+'/'; RAF=os.environ.get('RAF','33'); DBG=os.environ.get('DBG')
AUTO='''()=>{const q=s=>document.querySelector(s),c=s=>{const e=q(s);if(e&&e.offsetParent!==null&&!e.disabled){e.click();return 1}};if(c('#rok')||c('#prok')||c('#rdy')||c('#o0'))return;const T=[...document.querySelectorAll('#app textarea,#app #tx')];if(T.length){T.forEach((e,i)=>e.value=['Это всё из-за козы','Просто поверь'][i%2]);return c('#tok')||c('#l1')}const a=[...document.querySelectorAll('#app [data-a]')];if(a.length&&!q('#app .off'))a[Math.random()*a.length|0].click();if(c('#bb'))return}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required','--mute-audio']+(['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist'] if sys.platform=='darwin' else [])); pg=b.new_page(viewport={'width':1920,'height':1080}); er=[]; pg.on('console',lambda m: (m.type=='error' and '404' not in m.text or any(w in m.text for w in('cut ','mini','cuts','preload'))) and er.append(m.text[:600])); pg.on('pageerror',lambda e: er.append('PAGE '+str(e.stack or e)[:600]))
    if RAF!='0': pg.add_init_script(f'window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),{RAF})')
    pg.goto(f'http://127.0.0.1:{port}/stage.html'); c=b.new_context(**p.devices['iPhone 13']); ph=c.new_page(); ph.on('pageerror',lambda e: er.append('PHONE '+str(e.stack or e)[:600])); ph.goto(f'http://127.0.0.1:{port}/'); t0=time.time(); last=t0; seen={}; j=0
    while time.time()-t0<dur:
        if not j and time.time()-t0>1.3: ph.screenshot(path=D+tag+'-ph-join.jpg',type='jpeg'); ph.fill('#n','Человек'); ph.tap('#go'); j=1
        if DBG: pg.evaluate('()=>{const g=__st.G&&__st.G.g;g&&g.dbg&&__st.G.t>+'+DBG+'&&g.dbg()}')
        k=pg.evaluate("()=>{const s=__st.D&&__st.D.s;return s?[s.phase,s.kind||'',s.g||s.c||s.scene||'',s.st||'',s.phase==='chain'||s.phase==='info'?s.i||'':'',s.phase==='mini'&&s.ctls?(Object.values(s.ctls)[0]||{}).t||'':''].join('-').replace(/-+/g,'-'):'x'}"); n=seen.get(k,(0,0)); mi=k.startswith('mini-'); cu=k.startswith(('cut','dub','recap-ch')); ta=k.startswith(('talk','ending-ep','lights-go')); lim=int(os.environ.get('MAX','16' if cu else '7')) if (mi or cu) else 7 if ta else 1; gap=3.5 if cu else 6 if mi or ta else 2
        if n[0]<lim and time.time()-n[1]>gap:
            if n[0]==0: time.sleep(5 if mi else 1.2)
            seen[k]=(n[0]+1,time.time()); f=pg.evaluate("()=>__st.G?__st.G.fps:0"); pg.screenshot(path=f'{D}{tag}-{k}{n[0]:02d}.jpg',type='jpeg',quality=72)
            if n[0]==0: ph.screenshot(path=f'{D}{tag}-ph-{k}.jpg',type='jpeg',quality=65)
            print(round(time.time()-t0),k,n[0],'fps',f,flush=True)
        if time.time()-last>1.1 and j and not os.environ.get('LAZY'):
            last=time.time(); ph.evaluate(AUTO)
        time.sleep(.2)
    print('ERR',list(dict.fromkeys(er))[:12]); b.close()
