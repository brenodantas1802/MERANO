// The shop blocks a ready-made tee's size at 0 in stock (owners, 2026-12-14); the Personalizador never does.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const E=require('../src/lib/estoque.ts');
const ler=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const saldos=E.somarSaldos([...E.movimentosDaContagem(),{peca:'amore-white',tamanho:'P',quantidade:-1}]);

test('balances by tee and size; unknown or unread never blocks',()=>{
 assert.equal(E.saldoDe(saldos,'arancia','G'),5);assert.equal(E.saldoDe(saldos,'arancia','GG'),0);
 assert.equal(E.semEstoque(saldos,'amore-white','P'),true);assert.equal(E.semEstoque(saldos,'arancia','GG'),true);
 assert.equal(E.semEstoque(saldos,'arancia','P'),false);
 assert.equal(E.semEstoque(null,'arancia','P'),false);assert.equal(E.semEstoque(saldos,'personalizada','G'),false);
});
test('a tee is sold out only when every size it sells is at 0',()=>{
 assert.equal(E.esgotado(saldos,{id:'arancia',fits:['P','M','G']}),false);
 assert.equal(E.esgotado(saldos,{id:'vodka-friends',fits:['P','M','G']}),true);
 assert.equal(E.esgotado(null,{id:'vodka-friends',fits:['P','M','G']}),false);
});
test('the order is refused when a ready-made tee has no stock, summing the cart; custom tees pass',()=>{
 assert.equal(E.conferirEstoque([{productId:'arancia',tamanho:'M',quantidade:2}],saldos),null);
 assert.match(E.conferirEstoque([{productId:'arancia',tamanho:'M',quantidade:2},{productId:'arancia',tamanho:'M',quantidade:1,nome:'Arancia'}],saldos),/Só restam 2 peças da Arancia M/);
 assert.match(E.conferirEstoque([{productId:'amore-white',tamanho:'P',quantidade:1,nome:'Amore White'}],saldos),/Amore White P esgotou/);
 assert.equal(E.conferirEstoque([{productId:null,criacaoId:'x',tamanho:'GG',quantidade:3}],saldos),null);
 assert.equal(E.conferirEstoque([{productId:'amore-white',tamanho:'P',quantidade:5}],null),null);
});
test('wired: order creation checks fresh stock, the shop UI reads it, the feed marks out_of_stock, the Personalizador untouched',()=>{
 assert.match(ler('src/lib/pedidos.ts'),/conferirEstoque\(/);
 assert.match(ler('src/lib/estoque-saldo.ts'),/revalidate: 60/);
 assert.match(ler('src/app/api/estoque/route.ts'),/lerSaldosCache/);
 for(const f of ['src/components/product-buy.tsx','src/components/product-card.tsx','src/components/quick-add.tsx'])assert.match(ler(f),/useEstoque\(/,f);
 assert.match(ler('src/components/product-buy.tsx'),/Esgotado/);
 assert.match(ler('src/app/feed-google.xml/route.ts'),/out_of_stock/);
 assert.doesNotMatch(ler('public/personalizador/js/meranno-compra.js'),/estoque/i);
});
