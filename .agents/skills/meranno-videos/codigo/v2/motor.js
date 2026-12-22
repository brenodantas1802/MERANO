// Every frame is f(n): no clock, no state carried between frames.
import * as T from 'three';
export {T};export const W=1080,H=1920,FPS=60,N=960,D0=2400;
export const cl=(x,a=0,z=1)=>Math.min(z,Math.max(a,x)),mix=(a,z,q)=>a+(z-a)*q,P=(t,a,d)=>cl((t-a)/d);
export const E={o:x=>1-Math.pow(1-x,4),o3:x=>1-Math.pow(1-x,3),i:x=>x*x*x,i4:x=>x*x*x*x,io:x=>x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2,ex:x=>x>=1?1:1-Math.pow(2,-10*x),s:x=>x*x*(3-2*x),
 bk:x=>x<=0?0:x>=1?1:1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2)};
export const sp=(t,f=2.2,d=7)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(2*Math.PI*f*t);
export const rnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
// keyframes: [[t,value,ease?],...]
export const K=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0]){const q=(k[i][2]||E.io)((t-k[i-1][0])/(k[i][0]-k[i-1][0]));return mix(k[i-1][1],k[i][1],q)}return k[k.length-1][1]};
export const C=h=>new T.Color().setStyle(h,T.LinearSRGBColorSpace);
T.ColorManagement.enabled=false;
export const R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false});R.setPixelRatio(1);R.setSize(W,H);R.autoClear=false;R.outputColorSpace=T.LinearSRGBColorSpace;document.body.appendChild(R.domElement);
let ord=0;const NOISE=`
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.62+vn(p*2.03+7.)*.26+vn(p*4.1+3.)*.12;}`;
const VS=`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const mat=(uni,fs,vs=VS,o={})=>new T.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,...o});
const add=(s,geo,m)=>{const x=new T.Mesh(geo,m);x.renderOrder=ord++;x.frustumCulled=false;s.add(x);x.u=m.uniforms;return x};
const G1=new T.PlaneGeometry(1,1);
export const TX={};const tl=new T.TextureLoader();
export const load=async(...f)=>{await Promise.all(f.map(async n=>{const t=await tl.loadAsync('a/'+n);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;TX[n.replace(/\.\w+$/,'')]=t}))};
// ---------- scenes
const SC=[];
export function scene(a,z,make){const s=new T.Scene(),c=new T.PerspectiveCamera(2*Math.atan(960/D0)*180/Math.PI,W/H,4,30000);s.k=c;
 s.cam=(x,y,d,rx=0,ry=0,roll=0)=>{c.position.set(x+Math.sin(ry)*Math.cos(rx)*d,y+Math.sin(rx)*d,Math.cos(ry)*Math.cos(rx)*d);c.up.set(Math.sin(roll),Math.cos(roll),0);c.lookAt(x,y,0)};s.cam(0,0,D0);const f=make(s);SC.push({s,c,a,z,f});return s}
// ---------- full-screen liquid colour. level 0 nothing .. 1 everything
export function flood(s,col,seed=0,o={}){return add(s,new T.PlaneGeometry(2,2),mat({c:{value:C(col)},c2:{value:C(o.c2||col)},lv:{value:1},t:{value:0},sd:{value:seed},soft:{value:o.soft??.5},al:{value:1},sc:{value:o.sc||1.15},ctr:{value:new T.Vector3(0,0,0)}},`varying vec2 u;uniform vec3 c,c2,ctr;uniform float lv,t,sd,soft,al,sc;${NOISE}
 void main(){vec2 p=(u-.5)*vec2(1.,1.78);vec2 q=p*sc+sd*3.7;q+=.55*vec2(vn(q*1.1+t*.35),vn(q*1.1+9.-t*.3));float f=fb(q*1.7+vec2(t*.16,-t*.21));f=(f-.18)/.64;
 f=mix(f,1.25-length(p-ctr.xy)*1.15+(f-.5)*.45,ctr.z);
 float w=mix(.012,.32*soft+.012,smoothstep(.35,.7,vn(q*.9+20.+t*.2)));float th=mix(1.5+w,-.55-w,lv);float a=smoothstep(th-w,th+w,f);
 gl_FragColor=vec4(mix(c,c2,smoothstep(-.6,.7,p.y+f*.5-.2)),a*al);}`,`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`))}
export function solid(s,col){return add(s,new T.PlaneGeometry(2,2),mat({c:{value:C(col)},al:{value:1}},`uniform vec3 c;uniform float al;void main(){gl_FragColor=vec4(c,al);}`,`void main(){gl_Position=vec4(position.xy,0.,1.);}`))}
// soft moving light spots on dark ground
export function glow(s,cols,k=1){return add(s,new T.PlaneGeometry(2,2),mat({a:{value:C(cols[0])},b:{value:C(cols[1])},d:{value:C(cols[2]||cols[0])},t:{value:0},k:{value:k},al:{value:1}},`varying vec2 u;uniform vec3 a,b,d;uniform float t,k,al;${NOISE}
 void main(){vec2 p=(u-.5)*vec2(1.,1.78);p+=.16*vec2(vn(p*2.+t*.5)-.5,vn(p*2.+4.-t*.4)-.5);vec3 c=vec3(.031,.024,.027);
 c+=a*exp(-5.2*dot(p-vec2(-.42+.18*sin(t*.9),-.78+.1*cos(t*.7)),p-vec2(-.42+.18*sin(t*.9),-.78+.1*cos(t*.7))))*k;
 c+=b*exp(-6.5*dot(p-vec2(.5+.1*cos(t*.8),.62+.16*sin(t*.6)),p-vec2(.5+.1*cos(t*.8),.62+.16*sin(t*.6))))*k;
 c+=d*exp(-9.*dot(p-vec2(.45*sin(t*.5+2.),-.25),p-vec2(.45*sin(t*.5+2.),-.25)))*.35*k;gl_FragColor=vec4(c,al);}`,`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`))}
// ---------- textured plane: photo / UI. blur in uv, rounded corners, light sweep
const TAP=`vec4 smp(sampler2D m,vec2 p,float bl,vec2 px){if(bl<.4)return texture2D(m,p);vec4 s=vec4(0.);float w=0.;for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.),a=float(i)*2.39996;vec4 q=texture2D(m,p+vec2(cos(a),sin(a))*r*bl*px,log2(max(1.,bl*.4)));s+=vec4(q.rgb*q.a,q.a);w+=1.;}s/=w;return vec4(s.rgb/max(s.a,1e-4),s.a);}`;
export function pic(s,tex,w,h,o={}){const m=add(s,o.geo||G1,mat({m:{value:tex},m2:{value:o.tex2||tex},q:{value:0},sz:{value:new T.Vector2(w,h)},r:{value:o.r||0},bl:{value:0},al:{value:1},br:{value:1},sw:{value:-1},tint:{value:C(o.tint||'#ffffff')},sil:{value:o.sil||0},fe:{value:o.fe||0},t:{value:0},ck:{value:o.ck||0},wm:{value:0},crop:{value:new T.Vector4(0,0,1,1)}},`varying vec2 u;uniform sampler2D m,m2;uniform vec2 sz;uniform vec3 tint;uniform vec4 crop;uniform float r,bl,al,br,sw,sil,fe,q,t,ck,wm;${TAP}${NOISE}
 void main(){vec2 uu=crop.xy+u*crop.zw;vec4 c=smp(m,uu,bl,1./sz);if(q>0.){vec4 c2=smp(m2,uu,bl,1./sz);float f=fb(u*vec2(2.6,3.2)+t*.4)*.55+(1.-u.y)*.45;float e=smoothstep(q*1.3-.12,q*1.3-.16,f-.02);float rim=smoothstep(.05,.0,abs(f-q*1.3+.13));if(wm>.5){e=step(u.x,q);rim=0.;}c=mix(c,c2,e);c.rgb+=rim*.12*step(.001,q)*step(q,.999);}
 vec2 p=(u-.5)*sz;vec2 d=abs(p)-sz*.5+r;float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-r;float aa=max(fwidth(sd),.6);float a=1.-smoothstep(-aa,aa*.2,sd+bl*.5);if(bl>1.)a=1.-smoothstep(-bl,bl*.6,sd);if(r<=0.&&bl<=1.)a=1.;
 if(fe>0.)a*=smoothstep(0.,fe,min(min(u.x,1.-u.x),min(u.y,1.-u.y)*1.));
 vec3 k=mix(c.rgb*tint,tint,sil)*br;float s=(u.x+u.y*.45)-sw*1.7+.1;k+=exp(-s*s*60.)*.13*step(0.,sw)*step(sw,1.);
 if(ck>0.){float e=0.;}
 gl_FragColor=vec4(k,c.a*a*al);}`));m.scale.set(w,h,1);return m}
// ---------- cloth: real relief + travelling folds, lit
export function cloth(s,tex,w,h,o={}){const m=add(s,new T.PlaneGeometry(1,1,70,80),mat({m:{value:tex},sz:{value:new T.Vector2(w,h)},t:{value:0},am:{value:o.am??16},bg:{value:o.bg??70},al:{value:1},lx:{value:-.7},rel:{value:o.rel||0},br:{value:1},bl:{value:0},sil:{value:o.sil||0},tint:{value:C(o.tint||'#ffffff')}},`varying vec2 u;varying vec3 n;uniform sampler2D m;uniform vec2 sz;uniform vec3 tint;uniform float al,lx,br,bl,sil;${TAP}
 void main(){vec4 c=smp(m,u,bl,1./sz);vec3 N=normalize(n);float d=dot(N,normalize(vec3(lx,.55,1.)))/.80;d=max(d,.80);float sp=pow(max(0.,dot(N,normalize(vec3(lx*.6,.4,1.3)))),26.);vec3 k=c.rgb*mix(1.,d,.85)+sp*.035;gl_FragColor=vec4(mix(k*br,tint,sil),c.a*al);}`,
 `varying vec2 u;varying vec3 n;uniform sampler2D m;uniform vec2 sz;uniform float t,am,bg,rel;float z(vec2 p){float b=bg*(1.-pow(abs(p.x*2.),2.4))*(1.-pow(abs(p.y*2.),4.)*.6);float w=am*(sin(p.x*7.+t*2.6+p.y*3.)+.6*sin(p.x*13.-t*2.1+p.y*5.)+.5*sin(p.y*9.+t*1.7))*(.35+.65*(.5-p.y));if(rel>0.){vec4 c=textureLod(m,p+.5,3.);b+=rel*dot(c.rgb,vec3(.4,.4,.2))*c.a;}return b+w;}
 void main(){u=uv;vec2 p=position.xy;float e=.012,z0=z(p);vec3 q=vec3((z(p+vec2(e,0.))-z0)/(e*sz.x),(z(p+vec2(0.,e))-z0)/(e*sz.y),0.);n=normalMatrix*normalize(vec3(-q.x,-q.y,1.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,z0,1.);}`));m.scale.set(w,h,1);return m}
// ---------- text
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
const meas=cv(8,8).getContext('2d');
export const FN={c:'600 {}px "BC"',b:'600 {}px "B"',m:'500 {}px "B"'};
const tex=(c)=>{const t=new T.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;return t};
export function words(s,str,o={}){const {x=0,y=0,z=0,size=150,font='c',col='#ffffff',acc={},lh=1.02,align=0,track=-.012,res=2,gap=.235}=o;const F=FN[font].replace('{}',size*res);const L=str.split('\n').map(l=>l.split(' '));const out=[];let i=0;
 L.forEach((ws,li)=>{meas.font=F;meas.letterSpacing=size*res*track+'px';const wd=ws.map(w=>meas.measureText(w).width/res),g=size*gap,tot=wd.reduce((a,b)=>a+b,0)+g*(ws.length-1);let px=align==0?-tot/2:align<0?0:-tot;
  ws.forEach((w,wi)=>{const pad=size*.3,cw=wd[wi]+pad*2,ch=size*1.7,c=cv(cw*res,ch*res),k=c.getContext('2d');k.font=F;k.letterSpacing=size*res*track+'px';k.fillStyle='#fff';k.textBaseline='alphabetic';k.fillText(w,pad*res,size*1.2*res);
   const m=add(s,G1,mat({m:{value:tex(c)},c:{value:C(acc[i]||col)},al:{value:1},bl:{value:0},sz:{value:new T.Vector2(cw,ch)},rv:{value:1}},`varying vec2 u;uniform sampler2D m;uniform vec3 c;uniform vec2 sz;uniform float al,bl,rv;${TAP}void main(){float a=smp(m,u,bl,1./sz).a;a*=1.-smoothstep(rv*1.25-.25,rv*1.25,u.x);gl_FragColor=vec4(c,a*al);}`));
   m.scale.set(cw,ch,1);m.b={x:x+px+wd[wi]/2,y:y-li*size*lh+size*.35,z,w:cw,h:ch,li,wi,i,tw:tot};px+=wd[wi]+g;out.push(m);i++})});
 out.w=out.map(m=>m.b);
 // enter: rise with blur, word by word. leave: 'up','zoom','sq'(squeeze),'none'
 out.go=(t,a,z=99,k={})=>{const {st=.075,d=.5,dy=70,ex='up',xd=.26,s0=1,dz=0}=k;out.forEach((m,j)=>{const b=m.b,q=E.ex(P(t,a+j*st,d)),e=E.i(P(t,z+(ex=='sq'?0:j*.018),xd));const on=t>=a+j*st-.001&&e<1;m.visible=on;if(!on)return;let X=b.x,Y=b.y-(1-q)*dy,Z=b.z+(1-q)*dz,S=mix(s0,1,q),al=cl(q*1.6),bl=(1-q)*size*.16;
   if(ex=='up'){Y+=e*110;al*=1-e;bl+=e*size*.2}else if(ex=='zoom'){S*=1+e*5;X=mix(X,X*5,e);Y=mix(Y,Y*4,e);bl+=e*size*.3;al*=1-E.i(e)}else if(ex=='sq'){X=mix(X,x,e*.75);S*=1-e*.25;al*=1-e;bl+=e*size*.16}
   m.position.set(X,Y,Z);m.scale.set(b.w*S,b.h*S,1);m.u.al.value=al*(k.al??1);m.u.bl.value=bl})};
 out.color=(i,c)=>out[i].u.c.value.copy(c);return out}
// ---------- signed distance shapes: anything drawn can melt into anything else
function edt(g,w,h){const INF=1e9,f=new Float32Array(Math.max(w,h)),d=new Float32Array(Math.max(w,h)),v=new Int32Array(Math.max(w,h)),z=new Float32Array(Math.max(w,h)+1);
 const one=(n)=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<n;q++){let s;do{const r=v[k];s=(f[q]+q*q-f[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(q-v[k])*(q-v[k])+f[v[k]]}};
 for(let x=0;x<w;x++){for(let y=0;y<h;y++)f[y]=g[y*w+x];one(h);for(let y=0;y<h;y++)g[y*w+x]=d[y]}for(let y=0;y<h;y++){for(let x=0;x<w;x++)f[x]=g[y*w+x];one(w);for(let x=0;x<w;x++)g[y*w+x]=d[x]}}
export function sdf(draw,w=1080,h=1080,r=.75){const a=Math.round(w*r),b=Math.round(h*r),c=cv(a,b),k=c.getContext('2d',{willReadFrequently:true});k.scale(r,r);k.translate(w/2,h/2);k.fillStyle='#fff';draw(k);const d=k.getImageData(0,0,a,b).data,o=new Float32Array(a*b),i=new Float32Array(a*b);
 for(let n=0;n<a*b;n++){const v=d[n*4+3]/255;o[n]=v>=1?0:v<=0?1e9:Math.pow(Math.max(0,.5-v),2);i[n]=v<=0?0:v>=1?1e9:Math.pow(Math.max(0,v-.5),2)}edt(o,a,b);edt(i,a,b);
 const H=new Uint16Array(a*b);for(let y=0;y<b;y++)for(let x=0;x<a;x++){const n=y*a+x;H[(b-1-y)*a+x]=T.DataUtils.toHalfFloat(cl((Math.sqrt(i[n])-Math.sqrt(o[n]))/r,-2000,2000))}
 const t=new T.DataTexture(H,a,b,T.RedFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;t.w=w;t.h=h;return t}
export const rr=(k,x,y,w,h,r)=>{k.beginPath();k.roundRect(x,y,w,h,r);k.fill()};
export function morph(s,A,B,o={}){const m=add(s,G1,mat({a:{value:A},b:{value:B},q:{value:0},ca:{value:C(o.ca||'#ffffff')},cb:{value:C(o.cb||o.ca||'#ffffff')},soft:{value:0},goo:{value:o.goo??26},t:{value:0},al:{value:1},wob:{value:0},gl:{value:o.gl||0}},`varying vec2 u;uniform sampler2D a,b;uniform vec3 ca,cb;uniform float q,soft,goo,t,al,wob,gl;${NOISE}
 void main(){float d=mix(texture2D(a,u).r,texture2D(b,u).r,q);float k=sin(q*3.14159);d+=goo*k*(1.+.8*(vn(u*7.+t*1.5)-.5));d+=wob*(vn(u*5.+t)-.5)*2.;float w=max(fwidth(d)*.75,.5)+soft;float v=smoothstep(-w,w,d);vec3 c=mix(ca,cb,q);float g=gl*exp(-max(0.,-d)/70.)*.5;gl_FragColor=vec4(c,max(v,g)*al);}`));m.scale.set(A.w,A.h,1);m.set=(A,B)=>{m.u.a.value=A;m.u.b.value=B};return m}
// ---------- circle / ring that opens the next scene
export function ring(s,col){const m=add(s,G1,mat({c:{value:C(col)},r:{value:0},th:{value:1},soft:{value:6},al:{value:1}},`varying vec2 u;uniform vec3 c;uniform float r,th,soft,al;void main(){float d=length(u-.5)*4000.;float a=smoothstep(r+soft,r-soft,d)*smoothstep(r-th-soft,r-th+soft,d+.01);gl_FragColor=vec4(c,a*al);}`));m.scale.set(4000,4000,1);return m}
// ---------- solid rounded slab (phone, cards) with lit bevel
export function slab(s,w,h,r,d,col,o={}){const g=new T.Shape(),x=-w/2,y=-h/2;g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.absarc(x+w-r,y+r,r,-Math.PI/2,0);g.lineTo(x+w,y+h-r);g.absarc(x+w-r,y+h-r,r,0,Math.PI/2);g.lineTo(x+r,y+h);g.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);g.lineTo(x,y+r);g.absarc(x+r,y+r,r,Math.PI,1.5*Math.PI);
 const bv=o.bv||8,G=new T.ExtrudeGeometry(g,{depth:d-bv*2,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelOffset:-bv,bevelSegments:6,curveSegments:20});G.translate(0,0,-d+bv);
 const m=add(s,G,mat({c:{value:C(col)},e:{value:C(o.edge||'#ffffff')},al:{value:1},ek:{value:o.ek??.8},sw:{value:-1},hw:{value:w/2}},`varying vec3 n,v,o;uniform vec3 c,e;uniform float al,ek,sw,hw;void main(){vec3 N=normalize(n),V=normalize(-v);float f=pow(1.-abs(dot(N,V)),2.2);float l=.55+.6*max(0.,dot(N,normalize(vec3(-.5,.8,.6))));float b=smoothstep(.55,1.,sin(N.x*3.+N.y*4.+N.z*2.+1.)*.5+.5);float z=(o.x/hw+o.y/hw*.4)-sw*3.4+1.7;vec3 k=c*l+e*ek*(f*.55+b*.35*(1.-abs(N.z)))+e*exp(-z*z*9.)*.10*step(0.,sw)*step(sw,1.);gl_FragColor=vec4(k,al);}`,
 `varying vec3 n,v,o;void main(){o=position;vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,{depthTest:true,depthWrite:true,side:T.FrontSide}));m.onBeforeRender=()=>R.clearDepth();return m}
export const grp=(s,...m)=>{const g=new T.Group();s.add(g);m.forEach(x=>g.add(x));return g};
// live canvas (typed text, buttons)
export function panel(s,w,h,draw,res=2){const c=cv(w*res,h*res),k=c.getContext('2d');const t=tex(c);const m=pic(s,t,w,h);let last;m.draw=(...a)=>{const key=JSON.stringify(a);if(key===last)return;last=key;k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,c.width,c.height);k.scale(res,res);draw(k,...a);t.needsUpdate=true};return m}
export const font=(k,f,s,tr=-.01)=>{k.font=FN[f].replace('{}',s);k.letterSpacing=s*tr+'px'};
// ---------- pointer
export function pointer(s){const m=pic(s,tex((()=>{const c=cv(160,160),k=c.getContext('2d');k.scale(6,6);k.translate(2,2);const p=new Path2D('M2 1l17 13-7.6 1L7 22z');k.shadowColor='rgba(0,0,0,.45)';k.shadowBlur=9;k.shadowOffsetY=5;k.fillStyle='#fff';k.fill(p);k.shadowColor='transparent';k.fillStyle='#120b0d';k.translate(1.5,2);k.scale(.84,.84);k.fill(p);return c})()),110,110);return m}
// ---------- render: sub-frames averaged in linear light = true motion blur; then bloom, lens, grain
const ro=(w,h,ty,f=T.LinearFilter)=>new T.WebGLRenderTarget(w,h,{type:ty,minFilter:f,magFilter:f,generateMipmaps:false});
const A=new T.WebGLRenderTarget(W,H,{type:T.UnsignedByteType,samples:0}),SUM=ro(W,H,T.FloatType,T.NearestFilter),B1=ro(270,480,T.HalfFloatType),B2=ro(270,480,T.HalfFloatType);
const fs=new T.Scene(),fc=new T.OrthographicCamera(-1,1,1,-1,0,1),fq=new T.Mesh(new T.PlaneGeometry(2,2));fq.frustumCulled=false;fs.add(fq);const FV=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const mk=(uni,f,o={})=>new T.ShaderMaterial({uniforms:uni,vertexShader:FV,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false,...o});
const mAcc=mk({m:{value:A.texture},w:{value:1}},`uniform sampler2D m;uniform float w;void main(){gl_FragColor=vec4(pow(texture2D(m,u).rgb,vec3(2.2))*w,1.);}`,{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:true});
const mBr=mk({m:{value:SUM.texture}},`uniform sampler2D m;void main(){vec3 s=vec3(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++)s+=max(vec3(0.),texture2D(m,u+(vec2(x,y)-1.5)/vec2(1080.,1920.)).rgb-.30);gl_FragColor=vec4(s/16.,1.);}`);
const mBl=mk({m:{value:B1.texture},d:{value:new T.Vector2()}},`uniform sampler2D m;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-12;i<=12;i++){float g=exp(-float(i*i)/60.);s+=texture2D(m,u+d*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}`);
export const lens={bar:0,bloom:.35,ca:0,vig:.25,grain:.03,exp:1};
const mFi=mk({m:{value:SUM.texture},b:{value:B1.texture},n:{value:0},bar:{value:0},bloom:{value:0},ca:{value:0},vig:{value:0},gr:{value:0},ex:{value:1}},`uniform sampler2D m,b;uniform float n,bar,bloom,ca,vig,gr,ex;${NOISE}
 vec3 g(vec2 p){vec2 q=p*vec2(1080.,1920.)-.5,i=floor(q),f=q-i;vec2 s=vec2(1080.,1920.);vec3 a=texture2D(m,(i+.5)/s).rgb,c=texture2D(m,(i+vec2(1.5,.5))/s).rgb,d=texture2D(m,(i+vec2(.5,1.5))/s).rgb,e=texture2D(m,(i+1.5)/s).rgb;return mix(mix(a,c,f.x),mix(d,e,f.x),f.y);}
 void main(){vec2 c=u-.5;float r=dot(c*vec2(.75,1.),c*vec2(.75,1.));vec2 p=.5+c*(1.-bar*.25+bar*r);vec3 k;if(ca>.0001){k=vec3(g(.5+(p-.5)*(1.+ca*r)).r,g(p).g,g(.5+(p-.5)*(1.-ca*r)).b);}else k=g(p);k+=texture2D(b,p).rgb*bloom;k*=ex;k*=1.-vig*smoothstep(.08,.55,r);k=pow(k,vec3(1./2.2));
 float z=h2(floor(u*vec2(1080.,1920.)/1.35)+n*vec2(3.17,7.91))+h2(floor(u*vec2(1080.,1920.)/1.35)+n*vec2(5.3,1.7)+9.)-1.;float l=dot(k,vec3(.33));k+=z*gr*(.45+.9*l*(1.-l)*2.);gl_FragColor=vec4(k,1.);}`);
const pass=(m,to)=>{fq.material=m;R.setRenderTarget(to);R.render(fs,fc)};
let TL=()=>{},SB=()=>4;export const timeline=(f,s)=>{TL=f;SB=s};
window.quadro=(n,sub)=>{const S=sub||SB(n/FPS);R.setClearColor(0,1);R.setRenderTarget(SUM);R.clear();mAcc.uniforms.w.value=1/S;
 for(let k=0;k<S;k++){const t=(n+(k/S)*.55)/FPS;TL(t);R.setRenderTarget(A);R.setClearColor(0,1);R.clear();for(const s of SC)if(t>=s.a&&t<s.z){s.f(t,t-s.a);R.setRenderTarget(A);const J=[[.125,.375],[-.375,-.125],[.375,-.375],[-.125,.125],[-.25,.45],[.25,-.2],[.45,.1],[-.45,-.4]][k%8];s.c.setViewOffset(W,H,J[0],J[1],W,H);R.render(s.s,s.c)}pass(mAcc,SUM)}
 pass(mBr,B1);mBl.uniforms.m.value=B1.texture;mBl.uniforms.d.value.set(1.6/270,0);pass(mBl,B2);mBl.uniforms.m.value=B2.texture;mBl.uniforms.d.value.set(0,1.6/480);pass(mBl,B1);
 const f=mFi.uniforms;f.n.value=n%997;for(const [a,b] of [['bar','bar'],['bloom','bloom'],['ca','ca'],['vig','vig'],['gr','grain'],['ex','exp']])f[a].value=lens[b];pass(mFi,null)};
export const fontes=async()=>{for(const [n,f,w] of [['BC','barlow-condensed-latin-600-normal','600'],['BC','barlow-condensed-latin-500-normal','500'],['B','barlow-latin-600-normal','600'],['B','barlow-latin-500-normal','500']]){const x=new FontFace(n,`url(a/${f}.woff2)`,{weight:w});await x.load();document.fonts.add(x)}};
