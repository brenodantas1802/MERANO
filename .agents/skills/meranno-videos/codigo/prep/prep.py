import cv2,numpy as np
from PIL import Image
from rembg import remove,new_session
P='/home/user/brenodantas1802/merano/public/imagens/merano-assets/produtos/';A='/home/user/meranno-videos/a/'
s=new_session('isnet-general-use')
def matte(im):return np.asarray(remove(Image.fromarray(im),session=s,only_mask=True)).astype(np.float32)/255
# video 1: studio photo, print removed
im=np.asarray(Image.open(P+'why-not-modelo-costas-1.jpg').convert('RGB'))
S=1.8;im=cv2.resize(im,None,fx=S,fy=S,interpolation=cv2.INTER_LANCZOS4);h,w=im.shape[:2]
m=matte(im);g=im.astype(np.float32);print('foto',im.shape)
k=S*1170/898 # preview px -> px
x0,x1,y0,y1=[int(v*k) for v in(330,560,435,665)]
reg=np.zeros((h,w),np.uint8);reg[y0:y1,x0:x1]=1
lum=g.max(2);pr=((lum>52)&(reg>0)).astype(np.uint8)
pr=cv2.dilate(cv2.morphologyEx(pr,cv2.MORPH_CLOSE,np.ones((9,9))),np.ones((25,25)))
# smooth membrane fill (low freq from surroundings) + cloth grain copied from below
low=g.copy();valid=(1-pr).astype(np.float32)
teemask=((lum<70)&(m>.8)).astype(np.float32)*valid
num=np.zeros_like(g);den=np.zeros((h,w),np.float32)
for sig in(18,40,90):
    d=cv2.GaussianBlur(teemask,(0,0),sig);n=cv2.GaussianBlur(g*teemask[...,None],(0,0),sig);wt=1/sig**2
    num+=n*wt;den+=d*wt
fill=num/np.maximum(den,1e-6)[...,None]
hp=g-cv2.GaussianBlur(g,(0,0),6);yy=int(690*k);H=y1-y0;src=hp[yy:yy+int(130*k),x0:x1]
gr=np.concatenate([src,src[::-1],src],0)[:H]
f=fill.copy();f[y0:y1,x0:x1]+=gr
a=cv2.GaussianBlur(pr.astype(np.float32),(0,0),5)[...,None]
o=np.clip(g*(1-a)+f*a,0,255).astype(np.uint8)
Image.fromarray(np.dstack([o,(m*255).astype(np.uint8)])).save('a/homem.png')
# video 2: demo model, same pose, every shirt
m0=None
for n in['modelo','modelo-amore-black','modelo-riviera','modelo-why-not','modelo-arancia-certa','modelo-amore-white']:
    q=np.asarray(Image.open(A+n+'.webp').convert('RGB'));q=cv2.resize(q,None,fx=1.8,fy=1.8,interpolation=cv2.INTER_LANCZOS4)
    mm=matte(q);Image.fromarray(np.dstack([q,(mm*255).astype(np.uint8)])).save('a/'+n+'.png')
