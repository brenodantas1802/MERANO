# Sound from real CC0 recordings (../sons/w). python3 som2.py 4  -> som4.wav (with groove) and som4_so-efeitos.wav
import sys,glob,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
SR=48000;N=16*SR;W='../sons/w/';V=int(sys.argv[1]);rg=np.random.default_rng(V);C={}
def ler(n):
    if n not in C:
        sr,x=wavfile.read(W+n+'.wav');x=x.astype(np.float64)/(32768 if x.dtype==np.int16 else 2147483648);x=x.mean(1) if x.ndim>1 else x
        if sr!=SR:g=np.gcd(sr,SR);x=resample_poly(x,SR//g,sr//g)
        C[n]=x
    return C[n]
def filt(x,lo=None,hi=None):
    if lo:x=sosfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfilt(butter(2,hi,'low',fs=SR,output='sos'),x)
    return x
def nivel(x):
    h=int(.03*SR);n=max(1,len(x)//h);y=x[:n*h] if len(x)>=h else np.pad(x,(0,h-len(x)));return max(np.sqrt((y.reshape(-1,h)**2).mean(1)).max(),.36*np.abs(x).max())+1e-7
fx=np.zeros((N,2));mu=np.zeros((N,2));sala=np.zeros((N,2))
def S(n,t,g=1,dur=None,at=0,pan=0,pit=0,fi=.004,fo=.05,lo=45,hi=None,rev=0,inv=False,to=None):
    """recording n at time t. g relative to -16 dBFS rms, at = where to start in the file, pit semitones, rev = reverb send, inv = backwards (t = where it ENDS)"""
    x=ler(n)[int(at*SR):];r=2**(pit/12)
    if dur:x=x[:int(dur*r*SR)+1]
    if pit:x=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
    x=filt(x,lo,hi);x=x/nivel(x)*.158*g;a=min(len(x),int(fi*SR)+1);b=min(len(x),int(fo*SR)+1);x[:a]*=np.linspace(0,1,a);x[-b:]*=np.linspace(1,0,b)**1.5
    if inv:x=x[::-1];t=t-len(x)/SR
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];o=fx if to is None else to;L=np.stack([x*np.sqrt(.5*(1-pan)),x*np.sqrt(.5*(1+pan))],1)*1.414;o[i:i+len(x)]+=L
    if rev:sala[i:i+len(x)]+=L*rev
def sub(t,g=1,f=52,d=.6):
    k=np.arange(int(d*SR))/SR;x=np.sin(2*np.pi*(f*k+ (70/22)*(1-np.exp(-22*k))))*np.exp(-6*k)*np.minimum(1,k*400)*.32*g;i=int(t*SR);x=x[:max(0,N-i)];fx[i:i+len(x)]+=x[:,None]
SW=['swish_402196','swish_388281','swish_402262','whoosh_395368','swish_402243','swish_402238']
def vento(t,g=.55,k=0,pit=0):S(SW[k%6],t-.12 if k<4 else t-.30,g,pit=pit,rev=.15,lo=90)
def pano(t,g=.6,k=0,pit=0,pan=0):S('pano_396429',t-.02,g,dur=.32,at=[.36,.47,.66][k%3],pit=pit,pan=pan,lo=70,fo=.12,rev=.1)
def clique(t,g=.7,pit=0):S('clique_333575',t-.02,g,at=.14,pit=pit)
def rolha(t,g=.8,pit=0,rev=.25):S('rolha_434143',t-.01,g,at=.67,dur=.35,pit=pit,rev=rev,fo=.2)
def taca(t,g=.5,pit=0):S('taca_404477',t-.005,g,at=.125,pit=pit,rev=.5,fo=.3,lo=300)
def cresce(t,d=1.7,g=.6,pit=0):S('taca_401620',t,g,dur=d,pit=pit,inv=True,lo=300,rev=.3)
def impacto(t,g=1):sub(t,1.1*g);S('kick_91601',t,.95*g,dur=.8,fo=.4);S('palma_432910',t-.01,.5*g,at=.12,rev=.7);S('taca_401620',t,.35*g,dur=2,pit=3,fo=1.2,lo=400,rev=.4)
# ---- blocks shared by the "write, AI draws, wear" scenes (d = shift)
def digitar(d):
    S('teclado_417548',2.40+d,.5,dur=1.72,at=1.60,lo=200,fo=.08);vento(3.3+d,.35,1);clique(4.75+d,1.0);sub(4.77+d,.35);vento(5.08+d,.6,5)
def desenhar(d):
    S('lapis_412155',5.35+d,.32,dur=1.5,at=.1,pan=-.3,lo=300,fi=.3,fo=.2);S('lapis_412155',5.6+d,.28,dur=1.3,at=1.9,pan=.35,lo=300,pit=2,fi=.3);cresce(7.0+d,1.75,.7);impacto(7.0+d)
def vestir(d):vento(8.75+d,.7,4);pano(9.18+d,.8,0);pano(9.45+d,.35,1)
def fim(g=1):vento(14.0,.5*g,2);rolha(14.2,.45*g,3);S('swish_402204',14.40,.25*g,rev=.3);taca(14.72,.42*g);taca(14.92,.2*g,5)
# ---- groove: real nylon guitar, bass, claps, tambourine, shaker, 120 bpm. L(t): 0 none, 1 light, 2 full
def base(L,fimt=14.0,ac=False,bpm=120):
    b=60/bpm;AC=[('violao_277258',0,3),('violao_277254',-3,-2),('violao_277254',0,1),('violao_277258',0,3)]
    M=lambda *a,**k:S(*a,to=mu,**k)
    if ac:
        x=ler('acordeao_402416');at0=.05
    for n in range(int(fimt/b+.01)):
        t=n*b;l=L(t);g,ps,bs=AC[(n//4)%4]
        if not l:continue
        h=lambda:rg.normal(0,.004)
        for j,(z,v) in enumerate(((0,.30),(.25,.16),(.5,.36),(.75,.18))):M('shaker_388650',t+z*b+h(),v*(1 if l>1 else .7),pan=.25,pit=rg.normal(0,.25),lo=2500)
        if not ac:
            P=((.5,.62),(.75,.30)) if n%2==0 else ((0,.26),(.5,.62))
            if n%4==3:P+=((.75,.42),)
            for z,v in P:M(g,t+z*b+h()-.004,v,pit=ps,pan=-.22,lo=140,rev=.12)
        if l==1:
            if n%2:M('estalo_137105',t-.045,.38,pan=.1,rev=.35,lo=300)
            continue
        M('kick_91610',t,.85,dur=.42,fo=.2);
        if n%2:M('palma_424768',t-.155+h(),.42,lo=200,rev=.25);M('palma_432910',t-.125+h(),.38,pan=-.15,rev=.25);M('pandeiro_276315',t-.215,.24,pan=.3,lo=2000)
        else:M('pandeiro_276300',t+b*.5,.14,pan=.3,lo=2000)
        for z,v,o in ((0,.55,0),(.75,.42,0)) if n%2==0 else ((.5,.5,0),(.75,.34,7 if n%4==3 else 0)):M('baixo_43942',t+z*b,v,at=.125,dur=.24 if z else .36,pit=bs+o,fo=.07,lo=35,hi=900)
    if ac:
        r=120/128
        for t0,t1 in ac:M('acordeao_402416',t0,.62,at=.05+t0*r%7.5,dur=t1-t0,pit=12*np.log2(r),fo=.12,lo=120,rev=.15)
    if not ac:M('violao_277258',14.5,.7,lo=100,rev=.5);
    else:M('acordeao_178092',14.45,.4,at=.4,dur=1.4,fo=.9,lo=120,rev=.3)
    M('kick_91601',14.5,.8,dur=.7,fo=.4);M('baixo_43942',14.5,.6,at=.125,dur=1.3,pit=3 if not ac else -2,fo=.9,hi=900);M('palma_432910',14.375,.4,rev=.6)
lv=lambda *p:(lambda t:next(l for a,l in p[::-1] if t>=a-1e-6))
if V in(1,3):
    pano(.02,.5);vento(1.15,.4,1);S('whoosh_394103',1.7,.3,dur=.5);sub(2.12,.6);digitar(0);desenhar(0)
    if V==1:S('rugido_429124',7.02,.32,at=.25,dur=1.2,fo=.5,rev=.4,lo=80)
    else:S('bola_88499',7.42,.45,at=1.18,dur=.3,pit=6,rev=.3)
    vestir(0);vento(10.55,.5,0)
    for t in(11,11.5,12):clique(t,.7);pano(t+.04,.45,int(t*2))
    vento(12.5,.6,5)
    for i in range(5):pano(12.95+i*.125,.35,i,pit=i,pan=(i-2)*.2)
    fim();base(lv((0,1),(5,0),(7,2)))
if V==2:
    for i,t in enumerate((.5,1,1.5,2)):S('estalo_137105',t-.045,.55,rev=.35,pan=(-1)**i*.2);pano(t+.02,.6,i)
    vento(2.62,.7,4);sub(2.5,.7);S('ziper_393457',3.0,.22,at=.08,dur=.4);S('ziper_393457',3.45,.22,at=.08,dur=.45,pit=2);vento(4.4,.65,5)
    for i in range(5):rolha(4.68+i*.07,.28,5+i*2,.1)
    clique(5.55,1);vento(6.05,.6,2);S('camera_338219',6.62,.5,rev=.2);vento(6.9,.4,1);S('porta_51135',7.11,.4,at=.1,dur=.25,pit=5);vento(7.8,.4,0);clique(8.12,1);sub(8.15,.4);vento(8.5,.6,4);cresce(9.5,.95,.6);impacto(9.5,.9)
    for i,t in enumerate((10.5,11)):S('estalo_137105',t-.045,.5,rev=.35);pano(t+.02,.55,i)
    vento(11.8,.6,5)
    for i in range(5):pano(12.2+i*.11,.4,i,pit=i-2,pan=(i%2-.5)*.6);S('papel_426429',13.05+i*.085,.22,at=.58+i*.3,dur=.09,lo=500)
    fim();base(lv((0,1),(2.5,2),(8.5,0),(9.5,2)))
if V==4:
    S('lapis_412155',0,.75,dur=2.36,at=.13,lo=120,fo=.06);S('lapis_426376',2.45,.2,at=.4);S('papel_426256',3.16,.95,dur=.75,at=.40,lo=150,fo=.12,rev=.15);S('papel_426256',3.55,.45,dur=.3,at=1.45,lo=200);vento(3.85,.6,4);digitar(2);desenhar(2)
    S('latido_420448',9.32,.6,at=.04,rev=.35);vestir(2);vento(12.5,.6,5);S('papel_426429',12.55,.25,at=.55,dur=.3);vento(13.15,.55,1);pano(13.32,.6,0);S('latido_420448',13.42,.42,at=.04,pit=2,rev=.35);fim();base(lv((0,0),(4,1),(7,0),(9,2)))
if V==5:
    S('multidao_399070',0,.30,dur=3.4,at=1,fi=.05,fo=.5,lo=120);S('metal_369082',3.05,.55,at=.09,dur=.9,pit=-5,rev=.9,fo=.5);sub(3.06,.9);cresce(4.95,1.4,.4,-3);vento(3.6,.5,4)
    for i,t in enumerate((5,5.5,6,6.5)):sub(t,.6);S('palma_432910',t-.01,.5,at=.12,rev=.5);pano(t+.02,.6,i)
    vento(7.72,.7,5);S('porta_51135',8.25,.3,at=.1,dur=.25,pit=3)
    for i in range(4):S('teclado_417548',8.48+i*.9,.42,dur=[.68,.62,.6,.55][i],at=1.6+i*1.1,lo=200)
    for t in(10,10.875,11.75):clique(t,.9);rolha(t+.02,.35,4)
    vento(12.2,.6,4)
    for i in range(4):S('papel_426429',12.72+i*.1,.35,at=.58+i*.46,dur=.12,lo=300,pan=(i%2-.5)*.6);pano(12.74+i*.1,.3,i)
    fim();base(lv((0,0),(3,0),(5,2)))
if V==6:
    k=0
    for i in range(13):S('relogio_416619',i*.2-.0,.22+.03*i,at=.07+(i%2)*.195,dur=.12,lo=300)
    T0=[.0,.34,.62,.86,1.08,1.28,1.46,1.62,1.76,1.9];Q=[('notif_413691',.05,.5),('notif_380482',.01,.3),('notif_330601',.28,.3)]
    for i,t in enumerate(T0):
        n,a,d=Q[i%3];S(n,t+.06,.42+.03*i,at=a,dur=d,pit=[0,2,-2,3,-1,1,4,-3,2,5][i],pan=[0,.4,-.4][i%3],fo=.1);S('vibra_369839',t+.08,.5+.05*i,at=.44,dur=.34,lo=60,fo=.05)
    S('ondas_82103',2.5,1.15,at=9.55,dur=2.1,fi=.25,fo=.9,lo=50);S('respingo_415670',2.95,.65,at=.42,dur=1.3,fo=.8);sub(3.0,.8,45,1.0)
    S('ondas_392647',3.4,.42,at=2,dur=4.7,fi=.8,fo=.5);S('ondas_392647',7.8,.16,at=8,dur=6,fi=.3,fo=2);S('gaivota_166710',4.55,.24,at=.66,dur=1.6,pan=-.4,rev=.5,lo=400);S('gaivota_166710',6.7,.16,at=3.2,dur=1.2,pan=.5,rev=.5,lo=400);S('suspiro_399642',3.95,.35,at=.0,dur=1.2,fo=.4,lo=150,rev=.15)
    for i in range(6):S('passos_376797',3.75+i*.56,.16,at=[1.04,1.56,1.82,3.37,3.90,4.21][i],dur=.3,lo=80)
    vento(7.9,.6,5)
    for i in range(4):S('passos_422756',8.2+i*.55,.13,at=.03,dur=.3,pit=i%2)
    vento(10.5,.55,4);pano(10.85,.6,0);pano(12.3,.55,1);vento(12.45,.4,1);S('gaivota_166710',12.9,.10,at=3.2,dur=1.2,pan=.5,rev=.6,lo=400);fim(.9);base(lv((0,0),(4,1),(10.5,2)))
if V==7:
    S('papel_426429',.02,.3,at=.15,dur=.4)
    for i,t in enumerate((.55,1.0,1.42,1.80)):S('lapis_412155',t+.03,.55,at=[.14,.29,.60,.83][i],dur=.2,lo=200);clique(t+.08,.3)
    S('lapis_412155',2.2,.4,at=1.9,dur=.35,lo=200,pit=-3);vento(2.95,.6,5);S('multidao_421168',3.0,.26,at=.5,dur=2.7,fi=.2,fo=.2);S('multidao_421168',5.7,.16,at=3.5,dur=2.6,fi=.3,fo=.4)
    S('rolha_347353',4.72,.6,at=.77,dur=.78,lo=200);sub(5.52,1.1);rolha(5.52,1.3);S('respingo_404829',5.53,.8,at=.03,rev=.2);S('respingo_391943',5.6,.55,at=.18,dur=1.2,fo=.6);S('palma_432910',5.51,.4,at=.12,rev=.7)
    vento(8.1,.6,4);S('vinho_420867',8.35,.5,at=.3,dur=1.45,fo=.3,lo=150);taca(10.0,.75);S('taca_433721',10.0,.35,at=.16,rev=.4,fo=.4,lo=300);vento(10.9,.6,5);pano(11.25,.6,0);pano(12.55,.55,1);vento(12.65,.4,1);fim()
    base(lv((0,1),(2.5,0),(3,1),(4.5,0),(5.5,2)),ac=[(0,2.75),(3,4.7),(5.5,14)])
if V==8:
    S('multidao_399070',0,.24,dur=1.6,at=2,fi=.05,fo=.1,lo=150);S('torcida_397434',0,.10,dur=1.5,at=8,lo=200);S('bola_88499',1.01,1.1,at=1.18,dur=.35,lo=40);sub(1.02,.9);vento(1.28,.6,1)
    S('metal_369094',1.49,1.1,at=.05,dur=1.4,rev=.6,fo=.8);S('metal_369082',1.49,.7,at=.09,dur=.5,pit=2,rev=.5);S('multidao_399070',1.62,.34,dur=2.2,at=6,fi=.1,fo=1.2,lo=150,pit=-2);S('swish_395019',3.9,.7,inv=True,pit=-3);S('bola_88499',3.86,.7,at=2.35,dur=.3,pit=-4);vento(4.4,.5,4)
    S('camera_338219',4.26,.45,rev=.2);S('porta_51135',4.77,.42,at=.1,dur=.25,pit=5);vento(5.45,.4,0);clique(5.77,1);sub(5.8,.4);vento(6.2,.6,5)
    for j,t in enumerate((7.5,8.25,9,9.75,10.5)):
        for i in range(8):S('relogio_418896',t-.16+i*.035,.16+.02*i,at=.99,dur=.05,pit=i-3,pan=(i-3.5)*.2,lo=500)
        pano(t+.08,.6,j);S('estalo_137105',t-.02,.3,rev=.3)
    vento(11.8,.6,4);S('bola_88499',11.78,.9,at=1.18,dur=.3);sub(11.8,.6);S('pano_396429',12.48,.9,at=.36,dur=.6,pit=-3,fo=.3);sub(12.5,.8);S('torcida_397434',12.5,.62,at=0,dur=2.2,fi=.12,fo=1.2,lo=120);S('torcida_403057',12.52,.42,at=.2,dur=1.7,fo=.7,rev=.3,lo=120);fim(.8);base(lv((0,1),(1.0,0),(4,1),(7.5,2),(11.5,0),(12.5,2)))
if V==9:
    S('caixinha_344433',0,.5,at=.15,dur=.5,lo=200);S('bola_88499',.22,.35,at=2.35,dur=.25);S('caixa_364734',.58,.45,at=.40,dur=.55,lo=150);rolha(1.18,.8,-3);S('caixinha_371348',1.17,.5,at=.53,dur=.4);vento(1.3,.6,4)
    for i in range(9):pano(1.24+i*.055,.32,i,pit=(i*5)%7-3,pan=(i%3-1)*.4)
    for i in range(4):pano(2.05+i*.11,.3,i+1,pit=-5)
    S('suspiro_411068',2.55,.5,at=.90,dur=.85,fo=.3,lo=120);vento(3.95,.6,5);digitar(2);desenhar(2);S('respingo_391943',9.03,.6,at=.18,dur=1.4,fo=.7);vestir(2);S('bola_88499',12.62,.5,at=2.35,dur=.25);rolha(12.72,.8,-2);S('caixinha_371348',12.71,.45,at=.53,dur=.4);vento(12.9,.6,4);S('torcida_274510',13.05,.26,at=.12,dur=1.0,fo=.4,rev=.3);fim();base(lv((0,1),(1,0),(4,1),(7,0),(9,2)))
# ---- room and mix
ir=rg.normal(size=(int(1.1*SR),2))*np.exp(-5.2*np.arange(int(1.1*SR))/SR)[:,None];ir=np.stack([filt(ir[:,c],250,6500) for c in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rv=np.stack([fftconvolve(sala[:,c],ir[:,c])[:N] for c in(0,1)],1)*.55
def sai(n,x):
    x=np.tanh(x*1.05);k=int(.35*SR);x[-k:]*=np.linspace(1,0,k)[:,None]**1.2;wavfile.write(n,SR,(np.clip(x*.92,-1,1)*32767).astype(np.int16));r=20*np.log10(np.sqrt((x**2).mean())+1e-9);print(n,f'rms {r:.1f} dB pico {np.abs(x).max():.2f}')
sai(f'som{V}.wav',fx*.9+rv+mu*.62);sai(f'som{V}_so-efeitos.wav',fx+rv)
np.save(f'/tmp/claude-0/s/995852426022/scratchpad/mu{V}.npy',mu[::48].mean(1))
