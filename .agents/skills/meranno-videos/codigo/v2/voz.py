# python3 voz.py 4 -> som4_voz.wav : narration over the track, track ducks under the voice
import sys,json,hashlib,os,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
from scipy.ndimage import maximum_filter1d,uniform_filter1d
SR=48000;N=16*SR;v=sys.argv[1];D=json.load(open('../voz/falas.json'))[v];out=np.zeros(N);falta=0
for i,(a,z,t) in enumerate(D):
    f='../voz/f/'+hashlib.md5(t.encode()).hexdigest()[:10]+'.wav'
    if not os.path.exists(f):print('FALTA',t);falta=1;continue
    raw=lambda extra:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',extra+'aresample=48000','-f','f32le','-ac','1','-'],capture_output=True).stdout,np.float32).astype(float)
    def corta(x):
        e=np.sqrt(np.maximum(0,uniform_filter1d(x**2,960)));on=np.where(e>e.max()*.085)[0]
        j=np.where(np.diff(on)>SR*.8)[0]
        if len(j):on=on[:j[0]+1]# a long silence ends the line
        while 1:# drops breaths and clicks that come after the last word
            j=np.where(np.diff(on)>SR*.22)[0]
            if len(j) and e[on[j[-1]+1]:].max()<e.max()*(.6 if on[j[-1]+1]-on[j[-1]]>SR*.6 else .25):on=on[:j[-1]+1]
            else:break
        return x[max(0,on[0]-960):min(len(x),on[-1]+3800)]
    x=corta(raw(''));lim=(D[i+1][0] if i+1<len(D) else 15.98)-a-.06;d=len(x)/SR;al=min(lim,max(z-a,.1)+.12);k=d/al
    if k>1.02:
        k=min(k,1.16)
        if d/k>lim:k=min(d/lim,1.3)
        x=corta(raw(f'atempo={k:.3f},'))
    else:k=1
    x=sosfilt(butter(2,85,'high',fs=SR,output='sos'),x);x=x+.25*sosfilt(butter(2,[2500,6000],'band',fs=SR,output='sos'),x)
    e=np.sqrt(np.maximum(0,uniform_filter1d(x**2,2400)))+1e-6;r=np.sqrt((x[e>e.max()*.15]**2).mean());x=x/r*.12;e=e/r*.12;g=np.minimum(1,(.13/np.maximum(e,1e-4))**.45);x=x*g
    q=int(.012*SR);x[:q]*=np.linspace(0,1,q);x[-q*4:]*=np.linspace(1,0,q*4);p=int(a*SR);x=x[:N-p];out[p:p+len(x)]+=x
    print(f'{a:5.2f} {d:.2f}s janela {lim:.2f}s vel {k:.2f} fim {a+len(x)/SR:.2f} {"APERTADO " if k>1.16 or len(x)/SR>lim+.07 else ""}| {t}')
if falta:sys.exit(1)
sr,m=wavfile.read(f'som{v}.wav');m=m.astype(float)/32768
e=(np.abs(uniform_filter1d(np.abs(out),2400))>.006).astype(float);e=uniform_filter1d(maximum_filter1d(e,int(.22*SR)),int(.16*SR))
def mix(m):
    y=m*(1-.62*e)[:,None]*.85+out[:,None]*1.5;return y/max(1,np.abs(y).max()/.97)
wavfile.write(f'som{v}_voz.wav',SR,(mix(m)*32767).astype(np.int16))
