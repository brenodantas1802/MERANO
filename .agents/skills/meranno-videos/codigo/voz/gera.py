# every line of falas.json once -> f/<md5>.wav, checked by transcription (up to 3 tries, best kept)
import torch,soundfile as sf,time,json,hashlib,os,re,unicodedata,numpy as np
from difflib import SequenceMatcher as Q
from scipy.signal import resample_poly
torch.set_num_threads(2)
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
from faster_whisper import WhisperModel
w=WhisperModel('m/whisper',device='cpu',compute_type='int8',cpu_threads=1)
m=C.from_local('m','cpu');_i=m.t3.inference;CAP=[200]
def inf(**k):k['max_new_tokens']=CAP[0];return _i(**k)
m.t3.inference=inf
lim=lambda s:re.sub('[^a-z0-9 ]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip()
D=json.load(open('falas.json'));ord_=['8','6','9','4','7','5','2','1']
for v in ord_:
    for a,z,t in D[v]:
        k=hashlib.md5(t.encode()).hexdigest()[:10];o=f'f/{k}.wav'
        if os.path.exists(o):continue
        best=(-1,None);T=time.time();CAP[0]=int(len(t)*2.4)+45
        for s in range(3):
            torch.manual_seed(11+s);x=m.generate(t,language_id='pt',audio_prompt_path='t/ref_pm_santa.wav',cfg_weight=.5,exaggeration=.6,temperature=.75)[0].numpy()
            y=' '.join(q.text for q in w.transcribe(resample_poly(x,2,3).astype(np.float32),language='pt',beam_size=2)[0]);r=Q(None,lim(t),lim(y)).ratio()
            if r>best[0]:best=(r,x,y)
            if r>.86:break
        sf.write(o,best[1],m.sr);print(v,k,f'{best[0]:.2f} {len(best[1])/m.sr:.1f}s em {time.time()-T:.0f}s | {t} | {best[2]}',flush=True)
print('FIM')
