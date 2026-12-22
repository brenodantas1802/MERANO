# person removed from the real photos, background rebuilt (LaMa)
import onnxruntime as ort,numpy as np,cv2,sys
o=ort.SessionOptions();o.intra_op_num_threads=3
S=ort.InferenceSession('lama.onnx',o,providers=['CPUExecutionProvider']);print([(i.name,i.shape) for i in S.get_inputs()])
V='/home/user/brenodantas1802/merano/public/imagens/vida/'
for n in sys.argv[1:]:
    im=cv2.imread(V+n+'.jpg');m=cv2.imread(n+'_h.png',0);H,W=m.shape
    if n[:5]=='noite':
        z=np.zeros_like(m);cv2.ellipse(z,(int(.60*W),int(.436*H)),(int(.085*W),int(.055*H)),0,0,360,255,-1);z=cv2.GaussianBlur(z,(0,0),7);m=np.maximum(m,z);cv2.imwrite(n+'_h2.png',m)
    k=cv2.dilate((m>12).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19)))
    Ks=[k]
    if n[:5]=='paris':
        b2=np.zeros_like(k);b2[int(.735*H):,:int(.185*W)]=1;Ks.append(b2)
    for k in Ks:
        ys,xs=np.where(k);L=min(W,H,int(max(np.ptp(xs),np.ptp(ys))*(1.35 if k is Ks[0] else 2)));cx,cy=(xs.min()+xs.max())//2,(ys.min()+ys.max())//2;x0=int(np.clip(cx-L//2,0,W-L));y0=int(np.clip(cy-L//2,0,H-L))
        c=im[y0:y0+L,x0:x0+L];q=k[y0:y0+L,x0:x0+L];a=cv2.resize(c,(512,512),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255;b=(cv2.resize(q*255,(512,512))>20).astype(np.float32)
        r=S.run(None,{S.get_inputs()[0].name:a.transpose(2,0,1)[None],S.get_inputs()[1].name:b[None,None]})[0][0].transpose(1,2,0)
        if r.max()<=2:r=r*255
        r=cv2.resize(np.clip(r,0,255).astype(np.uint8)[...,::-1],(L,L),interpolation=cv2.INTER_CUBIC).astype(np.float32);g=np.random.default_rng(1).normal(0,2.5,(L,L,1));w=cv2.GaussianBlur(q.astype(np.float32),(0,0),2.5)[...,None];w=np.maximum(w,0)
        im[y0:y0+L,x0:x0+L]=np.clip(c*(1-w)+(r+g)*w,0,255).astype(np.uint8);cv2.imwrite(n+'_fundo.png',im)
