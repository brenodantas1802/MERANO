# more takes of lines that came out doubtful: refaz.py "text" ... (waits for gera.py)
import torch,soundfile as sf,sys,hashlib,numpy as np,subprocess,time
from scipy.signal import resample_poly
while subprocess.run(['pgrep','-f','python gera.py'],capture_output=True).stdout:time.sleep(5)
torch.set_num_threads(3)
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C
from faster_whisper import WhisperModel
w=WhisperModel('m/whisper',device='cpu',compute_type='int8',cpu_threads=1);m=C.from_local('m','cpu');_i=m.t3.inference
def inf(**k):k['max_new_tokens']=95;return _i(**k)
m.t3.inference=inf
for t in sys.argv[1:]:
    for s in (21,22,23,24):
        torch.manual_seed(s);x=m.generate(t,language_id='pt',audio_prompt_path='t/ref_pm_santa.wav',cfg_weight=.5,exaggeration=.6,temperature=.75)[0].numpy();o='t/'+hashlib.md5(t.encode()).hexdigest()[:10]+f'_{s}.wav';sf.write(o,x,m.sr)
        g=list(w.transcribe(resample_poly(x,2,3).astype(np.float32),language='pt',beam_size=4)[0]);print(o,round(len(x)/m.sr,1),' '.join(q.text for q in g),[round(q.avg_logprob,2) for q in g],flush=True)
print('REFEITO')
