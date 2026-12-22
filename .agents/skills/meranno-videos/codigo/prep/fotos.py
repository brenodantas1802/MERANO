# real photos -> background (person removed), person cut-out, and a version without the print
import cv2,numpy as np
from PIL import Image
V='/home/user/brenodantas1802/merano/public/imagens/vida/';S='../seg/'
def up(a,k):return cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4)
def sharp(a,k=.5):return np.clip(a.astype(np.float32)*(1+k)-cv2.GaussianBlur(a.astype(np.float32),(0,0),1.6)*k,0,255).astype(np.uint8)
K={'paris-why-not':('paris',1.6),'praia-riviera':('praia',1.35),'noite-why-not':('noite',1.35),'rua-riviera':('rua',1.6),'rio-amore-black':('rio',1.35)}
for n,(s,k) in K.items():
    im=cv2.imread(V+n+'.jpg');m=cv2.imread(S+n+'_h.png',0);H,W=m.shape
    bg=cv2.imread(S+n+'_fundo.png')
    if s=='noite':m=cv2.imread(S+n+'_h2.png',0)
    al=np.clip((cv2.GaussianBlur(m,(0,0),.8).astype(np.float32)-70)/130,0,1);
    def salva(x,nome):Image.fromarray(np.dstack([cv2.cvtColor(sharp(up(x,k)),cv2.COLOR_BGR2RGB),np.clip(up((al*255).astype(np.uint8),k),0,255)])).save(f'a/{nome}.png')
    Image.fromarray(cv2.cvtColor(sharp(up(bg,k)),cv2.COLOR_BGR2RGB)).save(f'a/{s}-fundo.jpg',quality=94);salva(im,s+'-homem')
    if s in('paris','noite'):
        r={'paris':(.44,.585,.585,.68),'noite':(.27,.50,.53,.725)}[s];z=np.zeros_like(m);x0,y0,x1,y1=int(r[0]*W),int(r[1]*H),int(r[2]*W),int(r[3]*H);c=im[y0:y1,x0:x1].astype(np.int32);base=np.median(c.reshape(-1,3),0);df=np.abs(c-base).max(2);z[y0:y1,x0:x1]=(df>(26 if s=='paris' else 12))*255
        z=cv2.dilate(z,np.ones((7,7)));q=cv2.inpaint(im,z,5,cv2.INPAINT_TELEA);q=np.where(z[...,None]>0,np.clip(cv2.GaussianBlur(q,(0,0),2).astype(np.float32)+np.random.default_rng(1).normal(0,2.2,(H,W,1)),0,255),q).astype(np.uint8);salva(q,s+'-liso')
    print(s,W,H,k)
o=[]
for x in('paris-fundo.jpg','paris-liso.png','paris-homem.png','noite-fundo.jpg','noite-liso.png','praia-fundo.jpg','rua-fundo.jpg'):
    i=Image.open('a/'+x).convert('RGBA');b=Image.new('RGB',i.size,(200,60,140));b.paste(i,(0,0),i);b.thumbnail((330,440));o.append(b)
q=Image.new('RGB',(330*len(o),440));[q.paste(b,(i*330,0)) for i,b in enumerate(o)];q.save('/tmp/claude-0/s/995852426022/scratchpad/ft.jpg')
