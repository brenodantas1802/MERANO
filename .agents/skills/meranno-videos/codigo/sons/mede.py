import sys,glob,os,numpy as np,json
from scipy.io import wavfile
T={str(c['id']):c['t'] for c in json.load(open('cc0.json'))} if isinstance(json.load(open('cc0.json')),list) else {}
for f in sorted(sys.argv[1:]):
    sr,x=wavfile.read(f);x=x.astype(float)/32768;x=x.mean(1) if x.ndim>1 else x
    h=int(sr*.01);n=len(x)//h;r=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))+1e-6;db=20*np.log10(r);pk=db.max()
    on=[];last=-99
    for i in range(1,n):
        if db[i]>pk-14 and db[i]>db[max(0,i-4):i].min()+9 and i-last>9:on.append(round(i/100,2));last=i
    X=np.abs(np.fft.rfft(x[:sr*8]))**2;fr=np.fft.rfftfreq(len(x[:sr*8]),1/sr);c=(X*fr).sum()/X.sum()
    b=os.path.basename(f)[:-4];print(f"{b:18s} {len(x)/sr:5.1f}s pico {pk:5.1f} chao {np.percentile(db,10):5.0f} centro {c:5.0f}Hz atq {on[:9]}{'+'+str(len(on)-9) if len(on)>9 else ''} | {T.get(b.split('_')[1],'')[:46]}")
