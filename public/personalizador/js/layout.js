/* Physical placement inside a 36 × 45 cm print area. No bitmap edits. */
(()=>{
 const AREA={widthCM:36,heightCM:45};
 // The Remix's final guidance (Orientações finais, Nov 2026; owners, 2026-12-14): the print limit is 36 × 45 cm, at
 // 300 DPI, so the file is up to 4252 × 5315 px and a print can take the whole area (it was 4200 × 5300 px, 35.56 ×
 // 44.87 cm, from the older art guide).
 const FILE={dpi:300,maxWidthPX:4252,maxHeightPX:5315};
 const MAX={widthCM:Math.min(AREA.widthCM,FILE.maxWidthPX/FILE.dpi*2.54),heightCM:Math.min(AREA.heightCM,FILE.maxHeightPX/FILE.dpi*2.54)};
 const widest=(w,h)=>Math.min(MAX.widthCM,MAX.heightCM*w/h);
 function dimensions(value={width:300,height:360}){const width=value.width,height=value.height;if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>16384||height>16384||width*height>40000000)throw Error('Dimensões da imagem inválidas.');return {width,height};}
 function bounds(value,dims){const d=dimensions(dims),b=value||{x:0,y:0,...d};for(const key of ['x','y','width','height'])if(!Number.isInteger(b[key]))throw Error('Área visível da estampa inválida.');if(b.x<0||b.y<0||b.width<1||b.height<1||b.x+b.width>d.width||b.y+b.height>d.height)throw Error('Área visível da estampa inválida.');return {x:b.x,y:b.y,width:b.width,height:b.height};}
 function number(value,fallback){if(value===undefined)return fallback;if(typeof value!=='number'||!Number.isFinite(value))throw Error('Informe uma medida válida para a estampa.');return value;}
 function normalize(value={},dims={width:300,height:360}){
  const d=dimensions(dims),maxWidth=widest(d.width,d.height);if(maxWidth<1)throw Error('A estampa é estreita demais para esta área de impressão.');
  const widthCM=Math.max(1,Math.min(maxWidth,number(value.widthCM,Math.min(28,maxWidth)))),heightCM=widthCM*d.height/d.width,xMax=Math.max(0,(36-widthCM)/2),yMax=Math.max(0,45-heightCM);
  return {widthCM,heightCM,offsetXCM:Math.max(-xMax,Math.min(xMax,number(value.offsetXCM,0))),offsetYCM:Math.max(0,Math.min(yMax,number(value.offsetYCM,0)))};
 }
 // Fit visible artwork, not the transparent canvas, into the upper back. Its top starts where the Remix puts it, 9 cm
 // under the collar seam, the top of the area (owners, 2026-12-14). It starts close to the
 // biggest print the Remix makes: 34 cm wide or 45 cm tall (owners, 2026-12-22: 32 × 36 cm looked small on the tee).
 function initial(dims,visible){const d=dimensions(dims),b=bounds(visible,d),widthCM=Math.min(34,MAX.heightCM*b.width/b.height);return normalize({widthCM,offsetXCM:0,offsetYCM:0},b);}
 function limits(value,dims){const d=dimensions(dims),l=normalize(value,d);return {widthMax:widest(d.width,d.height),xMax:Math.max(0,(36-l.widthCM)/2),yMax:Math.max(0,45-l.heightCM)};}
 // The PNG for the Remix: a print of widthCM (up to the 36 × 45 cm area, as older drafts may have) at 300 DPI, made
 // smaller when needed to fit 4200 × 5300 px. The cm returned are the file's own, the ones the production sheet shows.
 function printFile(widthCM,ratio){
  const heightCM=widthCM*ratio;
  if(!Number.isFinite(widthCM)||!Number.isFinite(ratio)||ratio<=0||widthCM<1||widthCM>AREA.widthCM||heightCM>AREA.heightCM+.00001)throw Error('A estampa deve ter largura de 1 a 36 cm e altura máxima de 45 cm.');
  const w=Math.min(widthCM,MAX.widthCM,MAX.heightCM/ratio),h=w*ratio;
  // Rounded to the nearest pixel (36 cm is 4251.97 px): never more than a hundredth of a millimetre off the size asked.
  const px=cm=>Math.round(cm/2.54*FILE.dpi);
  return {widthCM:w,heightCM:h,width:Math.min(FILE.maxWidthPX,px(w)),height:Math.min(FILE.maxHeightPX,px(h))};
 }
 globalThis.MerannoLayout={AREA,FILE,MAX,dimensions,bounds,normalize,initial,limits,printFile};
})();
