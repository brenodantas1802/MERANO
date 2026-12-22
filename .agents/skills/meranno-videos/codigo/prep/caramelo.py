import cv2,numpy as np
from PIL import Image
h=np.asarray(Image.open('a/homem.png')).astype(np.float32);t=Image.open('a/caramelo.png').convert('RGBA');t=t.crop(t.getchannel('A').point(lambda v:255*(v>30)).getbbox());print(t.size)
t.save('a/caramelo-c.png')
CX,TOP,HT=1062,1030,740;WD=int(HT*t.width/t.height)
t=np.asarray(t.resize((WD*2,HT*2),Image.LANCZOS)).astype(np.float32)
H,W=h.shape[:2];lum=h[...,:3].mean(2)
lo=cv2.GaussianBlur(lum,(0,0),3);sh=np.clip(lo/np.maximum(cv2.GaussianBlur(lum,(0,0),60),1),.55,1.6)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);u=(xx-CX)/(WD/2);v=(yy-TOP)/HT
# back is a curved surface: columns compress near the edges, rows bow slightly
R=1.55;uu=np.arcsin(np.clip(u/R,-1,1))*R*.955;vv=v-.012*(1-u*u)
gx=cv2.Sobel(cv2.GaussianBlur(lum,(0,0),5),cv2.CV_32F,1,0);gy=cv2.Sobel(cv2.GaussianBlur(lum,(0,0),5),cv2.CV_32F,0,1)
mx=(uu+1)/2*(WD*2)+np.clip(gx*1.2,-7,7);my=vv*(HT*2)+np.clip(gy*1.2,-7,7)
p=cv2.remap(t*np.dstack([t[...,3:]/255]*3+[np.ones_like(t[...,3:])]),mx,my,cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderValue=0)
a=p[...,3:];c=p[...,:3]/np.maximum(a/255,1e-3)
gr=lum-cv2.GaussianBlur(lum,(0,0),2)
c=np.clip(c*(.86*(.45+.55*sh))[...,None]*np.clip(1-.16*np.abs(u)**2,.6,1)[...,None]+gr[...,None]*.9,0,255)
Image.fromarray(np.dstack([c,np.clip(a*.97,0,255)]).astype(np.uint8)).save('a/caramelo-tecido.png')
o=h[...,:3]*(1-a/255*.97)+c*(a/255*.97);Image.fromarray(o.astype(np.uint8)).crop((450,350,1650,2340)).resize((900,1492)).save('/tmp/claude-0/s/995852426022/scratchpad/ref/caramelo.jpg')
print(WD,HT)
