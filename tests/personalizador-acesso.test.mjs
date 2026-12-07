import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {decidirAcesso,respostaSemAcesso,rotaDoPersonalizador,acessoRestrito}=require('../src/lib/personalizador-acesso.ts');
const {PERSONALIZADOR_ABRE_MS:launch}=require('../src/lib/personalizador-lancamento.ts');
const comLista=(lista,fn)=>{const antes=process.env.PERSONALIZADOR_ACESSO;if(lista==null)delete process.env.PERSONALIZADOR_ACESSO;else process.env.PERSONALIZADOR_ACESSO=lista;try{return fn();}finally{if(antes==null)delete process.env.PERSONALIZADOR_ACESSO;else process.env.PERSONALIZADOR_ACESSO=antes;}};

test('with the access list, only those accounts get in, before and after the launch date',()=>comLista('dono@exemplo.com, outra@exemplo.com',()=>{
 assert.equal(acessoRestrito(),true);
 for(const agora of [launch-1,launch+86400000]){
  assert.equal(decidirAcesso('dono@exemplo.com',agora),'livre');
  assert.equal(decidirAcesso('Dono@Exemplo.com',agora),'livre');
  assert.equal(decidirAcesso('outra@exemplo.com',agora),'livre');
  assert.equal(decidirAcesso('socio@exemplo.com',agora),'fechado');
  assert.equal(decidirAcesso(undefined,agora),'fechado');
 }
}));
test('without the list: closed before the date, then sign-in is required to create',()=>comLista(null,()=>{
 assert.equal(acessoRestrito(),false);
 assert.equal(decidirAcesso('cliente@exemplo.com',launch-1),'fechado');
 assert.equal(decidirAcesso('cliente@exemplo.com',launch),'livre');
 // Open to everyone once launched (owners, 2026-12-06); sending a piece still asks for an account.
 assert.equal(decidirAcesso(undefined,launch),'livre');
 assert.equal(decidirAcesso(null,launch+1000),'livre');
}));
test('an empty or blank list counts as no list',()=>{for(const vazio of ['',' , '])comLista(vazio,()=>assert.equal(acessoRestrito(),false));});
test('the APIs answer 401 to someone signed out and 503 while closed, never cached',async()=>{
 assert.equal(respostaSemAcesso('livre'),null);
 const entrar=respostaSemAcesso('entrar'),fechado=respostaSemAcesso('fechado');
 assert.equal(entrar.status,401);assert.equal(fechado.status,503);
 for(const r of [entrar,fechado])assert.match(r.headers.get('Cache-Control'),/no-store/);
 assert.match((await entrar.json()).error,/Entre na sua conta/);
});
test('the guarded paths: page, editor file and APIs; the clock and assets stay open',()=>{
 assert.equal(rotaDoPersonalizador('/personalizar-estampa'),'pagina');
 for(const p of ['/personalizador','/personalizador/index.html','/personalizador/index.html/'])assert.equal(rotaDoPersonalizador(p),'editor');
 for(const p of ['/api/personalizador/chat','/api/personalizador/generate','/api/personalizador/creations','/api/personalizador/creations/session','/api/estampa/envio','/api/estampa/registrar'])assert.equal(rotaDoPersonalizador(p),'api');
 for(const p of ['/api/personalizador/disponibilidade','/personalizador/js/app.js','/personalizador/css/estilo-app.css','/shop','/conta'])assert.equal(rotaDoPersonalizador(p),null);
});
