import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {medidasNaCamiseta,descreverMedidas,AREA_TOPO_CM,TABELA_REMIX,ARQUIVO_REMIX}=require('../src/lib/personalizador/medidas-camiseta.ts');

test('the area depth and the size M are the same in the editor and in the panel',()=>{
 const garments=readFileSync(new URL('../public/personalizador/js/garments.js',import.meta.url),'utf8');
 const topo=garments.match(/const AREA_TOPO = \{ back: ([\d.]+), front: ([\d.]+) \}/);
 assert.ok(topo,'AREA_TOPO not found in garments.js');
 assert.deepEqual({back:+topo[1],front:+topo[2]},{...AREA_TOPO_CM});
 const layout=readFileSync(new URL('../public/personalizador/js/layout.js',import.meta.url),'utf8');
 const arquivo=layout.match(/const FILE=\{dpi:(\d+),maxWidthPX:(\d+),maxHeightPX:(\d+)\}/);
 assert.ok(arquivo,'FILE not found in layout.js');
 assert.deepEqual({dpi:+arquivo[1],larguraPx:+arquivo[2],alturaPx:+arquivo[3]},{...ARQUIVO_REMIX});
 for(const corte of ['regular','oversized','boxy']){
  const m=garments.match(new RegExp(corte+': \\{ peito: ([\\d.]+), comprimento: ([\\d.]+) \\}'));
  assert.ok(m,'MEDIDA_M of '+corte+' not found');
  assert.deepEqual({peito:+m[1],comprimento:+m[2]},TABELA_REMIX[corte].M);
 }
});

test('in size M the print keeps its cm; the depth counts from the collar',()=>{
 const {partes}=medidasNaCamiseta('regular','M',{back:{widthCM:28,heightCM:33,offsetXCM:0,offsetYCM:3.5},brand:{widthCM:4,heightCM:3.2,offsetXCM:10.5,offsetYCM:7}});
 assert.deepEqual(partes[0],{parte:'back',largura:28,altura:33,topo:11.5,centro:0,lado:'meio',limitada:false});
 assert.deepEqual(partes[1],{parte:'brand',largura:4,altura:3.2,topo:17,centro:10.5,lado:'esquerda',limitada:false});
 assert.equal(descreverMedidas(partes[1]),'Marca no peito: 4 × 3,2 cm · topo a 17 cm do ombro, junto à gola · centro a 10,5 cm à esquerda de quem veste');
});

test('a bigger size grows the print with the tee, never past the Remix limit of 36 × 45 cm (4252 × 5315 px at 300 DPI); a size off the chart uses the M',()=>{
 const gg=medidasNaCamiseta('regular','GG',{back:{widthCM:28,heightCM:33,offsetXCM:-2,offsetYCM:0}}).partes[0];
 assert.equal(gg.largura,+(28*59/53).toFixed(1));
 assert.equal(gg.topo,+(8*79/73).toFixed(1));
 assert.equal(gg.lado,'esquerda');
 const cheia=medidasNaCamiseta('boxy','XXG',{back:{widthCM:36,heightCM:40,offsetXCM:0,offsetYCM:0}}).partes[0];
 assert.ok(cheia.limitada&&cheia.largura<=36&&cheia.altura<=45);
 assert.equal(cheia.largura,36);
 assert.match(descreverMedidas(cheia),/\(no limite da Remix, 36 × 45 cm\)$/);
 const fora=medidasNaCamiseta('oversized','PP',{front:{widthCM:20,heightCM:10,offsetXCM:0,offsetYCM:2}});
 assert.equal(fora.estimado,true);
 assert.equal(fora.partes[0].largura,20);
});
