import sys,numpy as np
from scipy.io import wavfile
from faster_whisper import WhisperModel
w=WhisperModel('/home/user/meranno-videos/voz/m/whisper',device='cpu',compute_type='int8',cpu_threads=2)
sr,x=wavfile.read(sys.argv[1])
for s in w.transcribe(x.astype(np.float32)/32768,language='pt',beam_size=2,word_timestamps=True)[0]:print(' '.join(f'{q.word.strip()}@{q.start:.1f}' for q in s.words))
