import {T,scene,flood,solid,pic,words,sdf,morph,slab,panel,pointer,ring,cloth,glow,grp,rr,font,K,P,E,mix,cl,sp,rnd,C,TX,D0,lens,load,fontes,W,H} from './motor.js';
export const VI='#551E2B',VC='#B3203F',OFF='#F1EFEC',CREME='#E9DFCF';
const ct=(c)=>{const t=new T.CanvasTexture(c);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=8;return t};export {ct};
// phone screen: status bar + real capture of the site
export function tela(name,ih){const im=TX[name].image,c=document.createElement('canvas');c.width=1206;c.height=2466;const k=c.getContext('2d');k.scale(3,3);k.fillStyle='#fff';k.fillRect(0,0,402,822);k.fillStyle='#111';font(k,'b',15,0);k.fillText('9:41',38,32);rr(k,338,20,24,12,4);rr(k,141,11,120,33,17);k.drawImage(im,0,50,402,402*im.height/im.width);k.fillStyle='#111';rr(k,134,808,134,5,3);return ct(c)}
export function fone(s,telas,w=600){const f=w/402,h=822*f,b=slab(s,w+34,h+34,86,64,'#17110f',{edge:'#cdbcae',bv:12,ek:.75});const S=telas.map(t=>{const m=pic(s,t,w,h,{r:70});m.position.z=1.5;return m});const g=grp(s,b,...S);g.f=f;g.S=S;g.body=b;g.pt=(x,y)=>[(x-201)*f,(411-(y+50))*f];g.show=i=>S.forEach((m,j)=>m.visible=j==i);return g}
export function clique(m,r,t,tc,x,y,z=30,S=1){const d=t-tc;m.scale.setScalar(110*S*(1-.22*Math.exp(-Math.pow(d/.07,2))));m.position.set(x+34*S,y-40*S,z)}
// closing: tees fold into a drop, the drop becomes the mark, a line becomes the name
export function fecho(s,t0,frase,tam=150){const M=MerannoMarcaOficial,ps=(m,h)=>k=>{const f=h/m.h;k.save();k.scale(f,f);k.translate(-m.w/2,-m.h/2);k.fill(new Path2D(m.d),'evenodd');k.restore()};
 const gota=sdf(k=>{k.beginPath();k.arc(0,0,95,0,7);k.fill()},900,700,1.2),sim=sdf(ps(M.simbolo,250),900,700,1.2),lin=sdf(k=>rr(k,-120,-4,240,8,4),1080,300,1.6),nom=sdf(ps(M.nome,74),1080,300,1.6);
 const a=morph(s,gota,sim,{ca:'#ffffff',goo:46,gl:.0}),b=morph(s,lin,nom,{ca:'#ffffff',goo:7}),w=words(s,frase,{y:-190,size:tam}),u=words(s,'merannoclothing.com.br',{y:-420,size:58,font:'b'}),v=words(s,'@merannoclothing',{y:-515,size:48,font:'m',col:CREME});
 return t=>{const d=t-t0;a.visible=b.visible=d>0;const q=E.io(P(d,.22,.5));a.u.q.value=q;a.u.t.value=t;a.u.wob.value=30*(1-q)*P(d,0,.1);a.position.set(0,mix(-60,330,E.io(P(d,.15,.6))),0);const k=mix(.2,1,sp(d,1.7,7));a.scale.set(900*k,700*k,1);
  b.visible=d>.5;b.u.q.value=E.io(P(d,.55,.5));b.u.al.value=P(d,.5,.12);b.position.set(0,90,0);const lx=mix(.05,1,E.o(P(d,.5,.35)));b.scale.set(1080*lx,300,1);w.go(t,t0+.78,99,{dy:60});u.go(t,t0+1.0,99,{dy:40});v.go(t,t0+1.12,99,{dy:40})}}
