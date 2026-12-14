// The Remix's "Orientações finais" for a Personalizador tee (owners, 2026-12-14): same model as the collection's PDFs,
// measures in real cm for the size ordered, and PNGs (transparent, sRGB, 300 DPI) at exactly those measures.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {dadosOrientacoes,uniao,posicaoCostas,posicaoFrente}=require('../src/lib/remix/orientacoes.ts');
const {documentoRemix}=require('../src/lib/remix/documento.ts');
const {pngCostas,pngFrente,px}=require('../src/lib/remix/pngs.ts');
const {Pdf,larguraTexto,quebrar}=require('../src/lib/remix/pdf.ts');
const sharp=require('sharp');

const criacao=(extra={})=>({id:'0b0c2de4-1111-4222-8333-944455556666',tamanho:'GG',pedido:'MER-1042',
 painel:{fit:'regular',fitName:'Regular',fabricName:'Preto',posicao:'back',marca:true,marcaDescricao:'Nome · Cormorant · Branco'},
 ficha:{ideia:'Leão dourado com coroa',texto:'Rei da praia',producao:{areaTopoCm:{back:9,front:10},referenciaCostas:'costura',
  layouts:{back:{widthCM:30,heightCM:36,offsetXCM:0,offsetYCM:0},brand:{widthCM:12,heightCM:2,offsetXCM:12,offsetYCM:7}}}},...extra});

test('page data: real cm for the size ordered, the back from the collar seam, file names',()=>{
 const o=dadosOrientacoes(criacao(),new Date('2026-12-14T12:00:00-03:00'));
 assert.equal(o.mesAno,'DEZEMBRO 2026');assert.equal(o.codigo,'MER-1042');assert.equal(o.aplicacao,'Frente + costas');
 // GG regular is 59 cm across the chest, M is 53: the print grows with the tee, capped at 36 × 45 cm
 assert.equal(o.costas.largura,+(30*59/53).toFixed(1));assert.equal(o.costas.altura,+(36*59/53).toFixed(1));
 assert.equal(o.costas.topo,9);assert.equal(o.costas.lado,'meio');
 assert.equal(posicaoCostas(o.costas),'Centralizar. Topo da arte a 9 cm abaixo da costura inferior da gola traseira.');
 assert.equal(o.frente.largura,+(12*59/53).toFixed(1));assert.deepEqual(o.frente.partes,['marca']);
 assert.match(posicaoFrente(o.frente),/centro a 13,4 cm à esquerda de quem veste/);
 assert.deepEqual(o.arquivos,{frente:'MERANNO_MER-1042_GG_FRENTE_300DPI.png',costas:'MERANNO_MER-1042_GG_COSTAS_300DPI.png'});
 assert.match(o.textos,/Rei da praia/);
});
test('front with the mark and a front print: one file holding both, in their places',()=>{
 const c=criacao({painel:{...criacao().painel,posicao:'both'}});c.ficha.producao.layouts.front={widthCM:10,heightCM:10,offsetXCM:-10,offsetYCM:4};c.tamanho='G';
 const o=dadosOrientacoes(c);
 assert.deepEqual(o.frente.partes,['marca','estampa']);
 const u=uniao([c.ficha.producao.layouts.brand,c.ficha.producao.layouts.front]);
 assert.deepEqual(u,{widthCM:33,heightCM:10,offsetXCM:1.5,offsetYCM:4});
 assert.equal(o.frente.largura,+(33*56/53).toFixed(1));
 // in GG the same front would pass 36 cm: it is held at the limit
 c.tamanho='GG';const gg=dadosOrientacoes(c);assert.equal(gg.frente.largura,36);assert.ok(gg.frente.limitada);
});
test('a print over the limit is held at 36 × 45 cm and the sheet says so',()=>{
 const c=criacao();c.ficha.producao.layouts.back={widthCM:36,heightCM:45,offsetXCM:0,offsetYCM:0};
 const o=dadosOrientacoes(c);
 assert.ok(o.costas.largura<=36&&o.costas.altura<=45);assert.ok(o.costas.limitada);assert.match(o.avisos.join(' '),/36 × 45/);
});
test('prints sent before the seam reference keep their own',()=>{
 const c=criacao();c.ficha.producao={layouts:c.ficha.producao.layouts,areaTopoCm:{back:8,front:10}};c.tamanho='M';
 const o=dadosOrientacoes(c);assert.equal(o.costas.topo,8);assert.match(posicaoCostas(o.costas),/parte de cima da gola/);
});

test('the PDF: two A4 pages, a valid cross-reference table, the texts of the model',async()=>{
 const o=dadosOrientacoes(criacao());
 const jpg=await sharp({create:{width:60,height:62,channels:3,background:'#222'}}).jpeg().toBuffer();
 const pdf=new Pdf();const im=pdf.jpeg(jpg,60,62);
 const bytes=documentoRemix(o,{frente:im,costas:im},pdf);
 const s=Buffer.from(bytes).toString('latin1');
 assert.ok(s.startsWith('%PDF-1.4'));assert.ok(s.trimEnd().endsWith('%%EOF'));
 assert.match(s,/\/Count 2/);assert.match(s,/\/DCTDecode/);
 const xref=+s.match(/startxref\n(\d+)/)[1];assert.ok(s.slice(xref).startsWith('xref'));
 const linhas=s.slice(xref).split('\n'),total=+linhas[1].split(' ')[1];
 for(let i=1;i<total;i++){const off=+linhas[2+i].slice(0,10);assert.ok(s.slice(off).startsWith(`${i} 0 obj`),`object ${i} at ${off}`);}
 for(const t of ['ORIENTA\\307\\325ES FINAIS / ','GRADE DO PEDIDO E DIMENS\\325ES DE IMPRESS\\303O','AS MEDIDAS DESTE PDF PREVALECEM.','CONFER\\312NCIA T\\311CNICA PR\\311-PRODU\\307\\303O','MERANNO_MER-1042_GG_COSTAS_300DPI.png','Algod\\343o Unissex Remix'])assert.ok(s.includes(t),t);
});
test('the PDF text measures and wraps with Helvetica widths',()=>{
 assert.equal(larguraTexto('MERANNO',10),(833+667+722+667+722+722+778)/100);
 const linhas=quebrar('uma frase longa para quebrar em linhas',8,60);
 assert.ok(linhas.length>1);assert.equal(linhas.join(' '),'uma frase longa para quebrar em linhas');
 for(const l of linhas)assert.ok(larguraTexto(l,8)<=60||!l.includes(' '),l);
});

test('the back PNG: transparent, 300 DPI, at the width of the sheet',async()=>{
 const arte=await sharp({create:{width:300,height:360,channels:4,background:{r:200,g:30,b:40,alpha:.5}}}).png().toBuffer();
 const out=await pngCostas(arte,33.4);const m=await sharp(out).metadata();
 assert.equal(m.width,px(33.4));assert.equal(m.height,Math.round(px(33.4)*360/300));
 assert.equal(m.density,300);assert.equal(m.hasAlpha,true);assert.equal(m.space,'srgb');
});
test('the front PNG holds the mark and the print in their places, at 300 DPI',async()=>{
 const red=await sharp({create:{width:120,height:20,channels:4,background:{r:255,g:0,b:0,alpha:1}}}).png().toBuffer();
 const blue=await sharp({create:{width:100,height:100,channels:4,background:{r:0,g:0,b:255,alpha:1}}}).png().toBuffer();
 const out=await pngFrente([{bytes:red,layout:{widthCM:12,heightCM:2,offsetXCM:12,offsetYCM:7}},{bytes:blue,layout:{widthCM:10,heightCM:10,offsetXCM:-10,offsetYCM:4}}],1);
 const m=await sharp(out).metadata();assert.equal(m.width,px(33));assert.equal(m.height,px(10));assert.equal(m.density,300);
 const {data,info}=await sharp(out).raw().toBuffer({resolveWithObject:true});
 const at=(xcm,ycm)=>{const i=(Math.round(ycm/2.54*300)*info.width+Math.round(xcm/2.54*300))*4;return [...data.slice(i,i+4)];};
 assert.deepEqual(at(2,2),[0,0,255,255]);          // the print, on the left
 assert.deepEqual(at(28,4),[255,0,0,255]);         // the mark, on the right, 3 cm down
 assert.equal(at(28,1)[3],0);                       // transparent between them
});
