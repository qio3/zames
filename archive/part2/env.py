import subprocess,json,os,numpy as np
from concurrent.futures import ThreadPoolExecutor
S={f[:-4]:'music/'+f for f in os.listdir('music') if f.endswith('.mp3')}
def go(kv):
    k,f=kv; a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-vn','-ac','1','-ar','16000','-f','s16le','-'],capture_output=True).stdout,np.int16).astype(np.float32); n=len(a)//640; F=np.abs(np.fft.rfft(a[:n*640].reshape(n,640)*np.hanning(640),axis=1)); fr=np.fft.rfftfreq(640,1/16000); o={}
    for b,(l,h) in dict(b=(30,170),m=(250,2200),h=(4500,8000)).items():
        e=np.sqrt((F[:,(fr>=l)&(fr<h)]**2).mean(1)); w=np.ones(126)/126; m=np.convolve(e,w,'same')+e.mean()*.15+1; v=np.clip((e/m-.45)/1.25,0,1); o[b]=''.join(chr(48+int(x*70)) for x in v)
    return k,o
with ThreadPoolExecutor(5) as e: E=dict(e.map(go,S.items()))
json.dump(E,open('music/env.json','w')); print(len(E),'tracks')
