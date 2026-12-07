import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const context=vm.createContext({btoa:value=>Buffer.from(value).toString('base64')});
vm.runInContext('window=globalThis;MERANNO={lum:()=>0.2,printArtwork:{back:()=>""}};',context);
for(const file of ['layout.js','marca-oficial.js','garments.js','snapshot.js'])vm.runInContext(readFileSync(new URL('../public/personalizador/js/'+file,import.meta.url),'utf8'),context);
const image='data:image/png;base64,aGVsbG8=';
const design={aiImage:image,placement:'both',artDimensions:{width:100,height:100},printBounds:{x:0,y:0,width:100,height:100},layouts:{back:{widthCM:20,offsetXCM:-3,offsetYCM:5},front:{widthCM:10,offsetXCM:7,offsetYCM:2}}};
test('front and back have independent positions and widths in the mockup',()=>{
 const front=context.MERANNO.shirtSVG({side:'front',design}),back=context.MERANNO.shirtSVG({side:'back',design});
 const position=s=>s.match(/class="garment-print" x="([^"]+)" y="([^"]+)" width="([^"]+)"/).slice(1).map(Number);
 assert.notDeepEqual(position(front),position(back));assert.equal(position(back)[2],position(front)[2]*2);
});
test('the brand is a separate layer and switching it never changes the main print',()=>{
 const print=s=>s.match(/<svg class="garment-print"[^>]*>/)[0];
 const marks=['wordmark','logo','symbol'].map(kind=>context.MERANNO.shirtSVG({side:'front',design,brand:context.MERANNO.frontBrand({kind,color:'#BA9654'})}));
 for(const front of marks){assert.equal((front.match(/class="front-wordmark"/g)||[]).length,1);assert.match(front,/fill="#BA9654"/);assert.equal(print(front),print(marks[0]));}
});
test('a snapshot keeps both layouts and the chosen mark, and drops credentials and pictures in place of the mark',()=>{
 const raw={version:1,fit:'regular',palette:['preto'],font:'cormorant',design,brand:{kind:'symbol',font:'bebas',color:'#ba9654',image,dimensions:{width:185,height:148},layout:{widthCM:3.8,offsetXCM:10.5,offsetYCM:5}},apiKey:'never-persist-this'};
 const saved=context.MerannoSnapshot.normalize(raw);
 assert.equal(saved.design.layouts.front.widthCM,10);assert.equal(saved.design.layouts.back.widthCM,20);assert.equal(saved.apiKey,undefined);
 assert.equal(saved.brand.kind,'symbol');assert.equal(saved.brand.font,'bebas');assert.equal(saved.brand.color,'#BA9654');assert.equal(saved.brand.image,null);
 const odd=context.MerannoSnapshot.normalize({...raw,brand:{kind:'upload',font:'<b>',color:'red'}});assert.equal(odd.brand.kind,'wordmark');assert.equal(odd.brand.font,'oficial');assert.equal(odd.brand.color,'auto');
});
test('legacy snapshots still load with the text brand and their saved back layout',()=>{
 const old=context.MerannoSnapshot.normalize({version:1,fit:'regular',palette:['preto'],font:'cormorant',design:{...design,layouts:undefined,layout:design.layouts.back}});
 assert.equal(old.brand.kind,'wordmark');assert.equal(old.design.layout.widthCM,20);
});
test('dragging remains within the printable area, for every layer',()=>{
 const normalized=context.MerannoLayout.normalize({widthCM:10,offsetXCM:999,offsetYCM:-999},{width:100,height:100});
 assert.equal(normalized.offsetXCM,13);assert.equal(normalized.offsetYCM,0);
});

test('garment inventory exactly matches each cut and survives saved drafts',()=>{
 const source=readFileSync(new URL('../public/personalizador/js/designs.js',import.meta.url),'utf8');
 const inventory=vm.createContext({});vm.runInContext('window=globalThis;',inventory);vm.runInContext(source,inventory);
 const expected={regular:['offwhite','preto','marinho','army','marrom','vermelho','amarelo','royal','bandeira'],oversized:['offwhite','preto','marinho','army','marrom'],boxy:['offwhite','preto','marinho','army','marrom','chumbo']};
 for(const [fit,ids]of Object.entries(expected)){
  assert.deepEqual(Array.from(inventory.MERANNO.COLORS.filter(c=>c.fits.includes(fit)),c=>c.id),ids);
  for(const color of ids){const saved=context.MerannoSnapshot.normalize({version:1,fit,palette:[color],font:'cormorant',design:null,brandVisible:false});assert.equal(saved.fit,fit);assert.equal(saved.palette[0],color);assert.equal(saved.brandVisible,true);}
 }
 for(const fit of ['regular','oversized'])assert.throws(()=>context.MerannoSnapshot.normalize({version:1,fit,palette:['chumbo'],font:'cormorant'}));
});
test('the frontal mark can be absent independently of the print',()=>{const svg=context.MERANNO.shirtSVG({side:'front',design,brandVisible:false});assert.doesNotMatch(svg,/class="front-wordmark"/);assert.match(svg,/class="garment-print"/);});

test('mandatory brand migrates legacy hidden snapshots to a visible name',()=>{const saved=context.MerannoSnapshot.normalize({version:1,fit:'boxy',palette:['chumbo'],font:'cormorant',brandVisible:false});assert.equal(saved.brandVisible,true);assert.equal(saved.brand.kind,'wordmark');});

test('the front mark is the official name, logo or symbol, on the right of the chest',()=>{
 const M=context.MERANNO,o=context.MerannoMarcaOficial;
 const name=M.frontBrand(),logo=M.frontBrand('logo'),symbol=M.frontBrand({kind:'symbol'});
 assert.equal(name.kind,'wordmark');assert.equal(name.font,'oficial');assert.equal(name.color,'auto');assert.equal(name.layout.offsetXCM,12);assert.equal(name.layout.offsetYCM,7);assert.equal(name.layout.widthCM,12);assert.equal(logo.layout.widthCM,10);assert.equal(symbol.layout.widthCM,6);
 // A mark left where the old start put it starts again bigger; one the customer moved stays put.
 assert.equal(M.frontBrand({layout:{widthCM:8,offsetXCM:10.5,offsetYCM:7}}).layout.widthCM,12);assert.deepEqual({...M.frontBrand({layout:{widthCM:14,offsetXCM:4,offsetYCM:12}}).layout,heightCM:0},{widthCM:14,heightCM:0,offsetXCM:4,offsetYCM:12});
 assert.deepEqual({...name.dimensions},{width:o.nome.w,height:o.nome.h});assert.deepEqual({...symbol.dimensions},{width:o.simbolo.w,height:o.simbolo.h});assert.equal(logo.dimensions.width,o.nome.w);
 assert.equal(M.frontBrand('upload').kind,'wordmark');assert.equal(M.frontBrand({color:'#zzzzzz'}).color,'auto');
 // Automática: ink on light tees, off-white on dark ones (lum is 0.2 here: a dark tee).
 assert.match(M.shirtSVG({side:'front',brand:name}),/fill="#F6F2E6"/);
 assert.equal(M.brandLabel(logo),'Logo · Automática');assert.equal(M.brandLabel({kind:'wordmark',font:'bebas',color:'#551E2B'}),'Nome · Bebas Neue · Vinho');
 assert.match(Buffer.from(M.brandSource('#0A0A0A',symbol).split(',')[1],'base64').toString(),/^<svg[^>]+width="2035" height="1628" viewBox="0 0 185 148"/);
});

// Owners, 2026-12-07 (evening): "acho que ele tá meio que muito pro meio ainda ... mais pras laterais". The Remix prints
// each area at most 36 cm wide (remixondemand.com/guia-de-arte), centred on the tee, so a 12 cm name can have its
// middle at most 12 cm from the tee's middle: it now starts there, with its outer edge on the edge of the area.
test('the chest mark starts as far to the side as the Remix area allows for the name',()=>{
 const M=context.MERANNO;
 assert.deepEqual({...M.BRAND_START},{offsetXCM:12,offsetYCM:7});
 for(const kind of ['wordmark','logo','symbol'])assert.equal(M.frontBrand(kind).layout.offsetXCM,12);
 const name=M.frontBrand(),longe=M.brandLayout(name,{...name.layout,offsetXCM:99});
 assert.equal(longe.offsetXCM,12);assert.equal(longe.offsetXCM+longe.widthCM/2,18);
 // A mark never moved from this afternoon's start (10 cm) goes to the new one; a moved one stays.
 assert.equal(M.frontBrand({layout:{widthCM:12,offsetXCM:10,offsetYCM:7}}).layout.offsetXCM,12);
 assert.equal(M.frontBrand({layout:{widthCM:12,offsetXCM:6,offsetYCM:7}}).layout.offsetXCM,6);
 const saved=context.MerannoSnapshot.normalize({version:1,fit:'regular',palette:['preto'],font:'cormorant',brand:{kind:'wordmark'}});
 assert.equal(saved.brand.layout.offsetXCM,12);
});
