import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import { corrigirMarca, corrigirMarcaEm } from '../src/lib/personalizador/worker/marca.js';
import { handleApi } from '../src/lib/personalizador/worker/api.js';

const context=vm.createContext({});
vm.runInContext('window=globalThis;',context);
vm.runInContext(readFileSync(new URL('../public/personalizador/js/marca-nome.js',import.meta.url),'utf8'),context);
const casos=[
 ['Merano','Meranno'],['MERANO','MERANNO'],['merano','meranno'],['Meranno','Meranno'],['MERANNNO','MERANNO'],
 ['Escreve MERANO grande nas costas','Escreve MERANNO grande nas costas'],['"merano", 2026','"meranno", 2026'],
 ['MERANO™ EST. 2026','MERANNO™ EST. 2026'],['meranos emerano merano2','meranos emerano merano2'],['Sem a marca','Sem a marca'],
];
test('MERANNO is always written with two Ns, keeping capitals, in the editor and on the server',()=>{
 for(const [entrada,saida] of casos){assert.equal(corrigirMarca(entrada),saida,entrada);assert.equal(context.MerannoNome.corrigirMarca(entrada),saida,'navegador: '+entrada);}
 assert.deepEqual(corrigirMarcaEm({texto:'Merano',lista:['MERANO'],n:3}),{texto:'Meranno',lista:['MERANNO'],n:3});
});
test('the chat sends MERANNO with two Ns to the AI even when the customer typed one',async()=>{
 let enviado='';
 const fetcher=async(url,init)=>{const corpo=JSON.parse(init.body);if(corpo.temperature===.6){enviado=JSON.stringify(corpo.messages);return Response.json({choices:[{message:{content:JSON.stringify({reply:'Vamos de MERANO então.',ready:false,brief:{},suggestions:['Merano em serifa']})}}]});}return Response.json({choices:[{message:{content:JSON.stringify({allowed:true,category:'none',thirdParty:false,containsGarment:false})}}]});};
 const request=new Request('https://loja.test/api/chat',{method:'POST',headers:{Origin:'https://loja.test','Content-Type':'application/json'},body:JSON.stringify({preferences:{},references:[],messages:[{role:'user',text:'Quero escrito MERANO nas costas'}]})});
 const resposta=await (await handleApi(request,{OPENROUTER_API_KEY:'test-key-not-a-real-secret'},fetcher)).json();
 assert.match(enviado,/MERANNO nas costas/);assert.doesNotMatch(enviado,/MERANO nas/);
 assert.equal(resposta.reply,'Vamos de MERANNO então.');assert.deepEqual(resposta.suggestions,['Meranno em serifa']);
});
