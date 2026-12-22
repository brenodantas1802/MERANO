import onnxruntime as ort,numpy as np,sys
from PIL import Image
V='/home/user/brenodantas1802/merano/public/imagens/vida/'
o=ort.SessionOptions();o.intra_op_num_threads=2
S=ort.InferenceSession('isnet-general-use.onnx',o,providers=['CPUExecutionProvider'])
H=ort.InferenceSession('u2net_human_seg.onnx',o,providers=['CPUExecutionProvider'])
def run(s,im,n,mean,std):
    a=np.asarray(im.resize((n,n),Image.LANCZOS)).astype(np.float32);a=a/a.max();a=((a-mean)/std).transpose(2,0,1)[None].astype(np.float32)
    p=s.run(None,{s.get_inputs()[0].name:a})[0][0,0];p=(p-p.min())/(p.max()-p.min());return Image.fromarray((p*255).astype(np.uint8)).resize(im.size,Image.LANCZOS)
B={'paris-why-not':(.36,.45,.68,1),'praia-riviera':(.38,.29,.62,.76),'noite-why-not':(.15,.27,.80,.95),'rua-riviera':(.33,.36,.66,1),'rio-amore-black':(.33,.33,.62,.86)}
sh=[]
for n,b in B.items():
    im=Image.open(V+n+'.jpg').convert('RGB');W,Hh=im.size;bx=tuple(int(v*(W if i%2==0 else Hh)) for i,v in enumerate(b));c=im.crop(bx)
    m1=run(S,c,1024,.5,1.);m2=run(H,c,320,np.array([.485,.456,.406]),np.array([.229,.224,.225]))
    for k,m in(('i',m1),('h',m2)):
        f=Image.new('L',im.size,0);f.paste(m,bx[:2]);f.save(f'{n}_{k}.png')
        t=Image.new('RGB',c.size,(255,0,200));t.paste(c,(0,0),m);t.thumbnail((300,560));sh.append(t)
o=Image.new('RGB',(300*len(sh),560));[o.paste(t,(i*300,0)) for i,t in enumerate(sh)];o.thumbnail((2000,560));o.save('/tmp/claude-0/s/995852426022/scratchpad/seg.jpg')
