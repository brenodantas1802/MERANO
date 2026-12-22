// The back print area on the mockup is the real one (owners, 2026-12-14: "não dá para levar a estampa mais para os
// lados, para cima e para baixo, e ela fica pequena"): the Remix prints up to 36 × 45 cm, centred, its top 9 cm under
// the lower seam of the back collar (Orientações finais, Nov 2026), at 300 DPI (4252 × 5315 px).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {medidasNaCamiseta,descreverMedidas,ARQUIVO_REMIX,TABELA_REMIX}=require('../src/lib/personalizador/medidas-camiseta.ts');

function editor(){
 const window={MERANNO:{}},ctx={window,document:{},console};ctx.globalThis=ctx;vm.createContext(ctx);
 for(const f of ['js/layout.js','js/garments.js'])vm.runInContext(readFileSync(new URL('../public/personalizador/'+f,import.meta.url),'utf8'),ctx);
 return {M:window.MERANNO,L:ctx.MerannoLayout};
}
// The photos measured by docs/medir-camisetas.py (2026-12-14): the body's width just under the sleeves (where a chest
// is measured), the length from the top of the collar to the hem, and the lower seam of the back collar under its top.
const FOTOS={
 regular:{peito:[423,414],comprimento:[892,885],costura:36},
 oversized:{peito:[500,500],comprimento:[851,847],costura:38},
 boxy:{peito:[492,483],comprimento:[647,645],costura:40},
};
const media=([a,b])=>(a+b)/2;

test('the file is the whole Remix area at 300 DPI: 36 × 45 cm = 4252 × 5315 px',()=>{
 const {L}=editor();
 assert.deepEqual({...L.FILE},{dpi:300,maxWidthPX:4252,maxHeightPX:5315});
 assert.deepEqual({...ARQUIVO_REMIX},{dpi:300,larguraPx:4252,alturaPx:5315});
 const full=L.printFile(36,45/36);
 assert.deepEqual([full.width,full.height],[4252,5315]);
 assert.ok(Math.abs(full.widthCM-36)<.01&&Math.abs(full.heightCM-45)<.01);
 // a print can now take the whole area: as wide as 36 cm, or as tall as 45 cm
 assert.ok(Math.abs(L.limits({widthCM:99},{width:1000,height:1000}).widthMax-36)<.01);
 assert.ok(Math.abs(L.normalize({widthCM:99},{width:800,height:1000}).heightCM-45)<.01);
});

// Owners, 2026-12-15: the regular tee is drawn up to 20 % taller than exact, so it does not look flat.
// Owners, 2026-12-22: prints follow the scale down the tee in every fit, so on the regular they are not drawn too short.
test('on the mockup, a print is drawn at the scale of the real length of each fit',()=>{
 const {M}=editor();
 for(const [fit,foto] of Object.entries(FOTOS)){
  const g=M.GARMENTS[fit],m=TABELA_REMIX[fit].M;
  assert.ok(Math.abs(g.cm-media(foto.peito)*g.sx/m.peito)/g.cm<(fit==='regular'?.2:.01),`${fit}: cm from the chest under the sleeves`);
  assert.ok(g.cmAltura===g.cm,`${fit}: same scale down the tee (${g.cm} × ${g.cmAltura})`);
  assert.ok(Math.abs(g.cm-media(foto.comprimento)*g.sy/m.comprimento)/g.cm<.01,`${fit}: the length of the M`);
 }
});

test('the back area is 36 × 45 cm, centred, its top 9 cm under the lower seam of the back collar',()=>{
 const {M}=editor();
 const fotoTopo={regular:73,oversized:95,boxy:188},centro={regular:376,oversized:379.5,boxy:378};
 for(const [fit,foto] of Object.entries(FOTOS)){
  const g=M.GARMENTS[fit],[x,y,w,h]=g.areas.back;
  assert.ok(Math.abs(w-36*g.cm)<.01&&Math.abs(h-45*g.cm)<.01,`${fit}: 36 × 45 cm`);
  assert.ok(Math.abs(x+w/2-(200+(centro[fit]-384)*g.sx))<.01,`${fit}: centred on the tee`);
  const costura=g.y0+(fotoTopo[fit]-g.top)*g.sy+foto.costura*g.sy;
  assert.ok(Math.abs(y-(costura+9*g.cmAltura))<.01,`${fit}: 9 cm under the collar seam`);
 }
});

test('the place in cm on the real tee counts the back from the collar seam: 9 cm in every size and fit',()=>{
 for(const fit of ['regular','oversized','boxy'])for(const t of ['P','M','G','GG']){
  const costas=medidasNaCamiseta(fit,t,{back:{widthCM:36,heightCM:45,offsetXCM:0,offsetYCM:0}},{back:9,front:10},'costura').partes[0];
  assert.equal(costas.topo,9,`${fit} ${t}`);
  assert.ok(costas.largura<=36&&costas.altura<=45,`${fit} ${t}: never past the Remix limit`);
 }
 const baixa=medidasNaCamiseta('regular','GG',{back:{widthCM:20,heightCM:20,offsetXCM:0,offsetYCM:10}},{back:9,front:10},'costura').partes[0];
 assert.equal(baixa.topo,+(9+10*79/73).toFixed(1));
 assert.match(descreverMedidas(baixa,'costura'),/abaixo da costura inferior da gola/);
 // prints sent before keep their own reference (the top of the collar)
 const antiga=medidasNaCamiseta('regular','M',{back:{widthCM:28,heightCM:33,offsetXCM:0,offsetYCM:3.5}}).partes[0];
 assert.equal(antiga.topo,11.5);
 assert.match(descreverMedidas(antiga),/da gola/);
});

test('new prints say their back is measured from the collar seam; the server takes it',()=>{
 const compra=readFileSync(new URL('../public/personalizador/js/meranno-compra.js',import.meta.url),'utf8');
 assert.match(compra,/referenciaCostas: *'costura'/);
 const registrar=readFileSync(new URL('../src/app/api/estampa/registrar/route.ts',import.meta.url),'utf8');
 assert.match(registrar,/referenciaCostas: z\.enum\(\["costura"\]\)\.optional\(\)/);
});

test('a new print starts where the Remix puts it: centred, its top at the top of the area',()=>{
 const {L}=editor();
 const l=L.initial({width:1000,height:1200});
 assert.equal(l.offsetXCM,0);assert.equal(l.offsetYCM,0);
 // Close to the biggest print (owners, 2026-12-22): 34 cm wide, or 45 cm tall when the art is tall.
 assert.equal(l.widthCM,34);assert.ok(Math.abs(L.initial({width:1000,height:1500}).heightCM-45)<.01);
});
