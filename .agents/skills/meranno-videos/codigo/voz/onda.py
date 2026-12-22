import hashlib,sys,numpy as np
from scipy.io import wavfile
for t in sys.argv[1:]:
    sr,x=wavfile.read('f/'+hashlib.md5(t.encode()).hexdigest()[:10]+'.wav');x=x.astype(float);h=sr//10;e=np.sqrt((x[:len(x)//h*h].reshape(-1,h)**2).mean(1));e/=e.max();print(t,' '.join(str(int(v*100)) for v in e))
