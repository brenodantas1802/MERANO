// Automatic stock (owners, 2026-12-14): starts from the 13/12 count, paid orders take tees out, cancelled/returned put
// them back, reconciled per order so it never counts twice.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const E=require('../src/lib/estoque.ts');
const ler=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const total=(g)=>Object.values(g).reduce((s,t)=>s+t.P+t.M+t.G+t.GG,0);
const porTam=(g,t)=>Object.values(g).reduce((s,x)=>s+x[t],0);

test('the Breno numbers: production 83 (P25 M28 G25 GG5), count 46 (P13 M16 G17 GG0)',()=>{
 assert.equal(total(E.PRODUCAO_INICIAL),83);assert.deepEqual(['P','M','G','GG'].map(t=>porTam(E.PRODUCAO_INICIAL,t)),[25,28,25,5]);
 assert.equal(total(E.CONTAGEM_INICIAL),46);assert.deepEqual(['P','M','G','GG'].map(t=>porTam(E.CONTAGEM_INICIAL,t)),[13,16,17,0]);
 assert.equal(E.movimentosDaContagem().reduce((s,m)=>s+m.quantidade,0),46);
});
const ped=(x={})=>({id:'p1',numero:'MR-1',status:'pago',criado_em:'2026-12-14T10:00:00Z',pagamento:{pago_em:'2026-12-14T10:01:00Z'},itens:[{productId:'arancia',tamanho:'M',quantidade:1},{productId:'riviera',tamanho:'P',quantidade:2},{productId:null,criacaoId:'c',tamanho:'G',quantidade:1}],...x});
test('a paid order takes its tees out, custom ones apart; again changes nothing',()=>{
 const a=E.movimentosDoPedido(ped(),[]);
 assert.deepEqual(a.map(m=>[m.peca,m.tamanho,m.quantidade,m.tipo]),[['arancia','M',-1,'venda'],['riviera','P',-2,'venda']]);
 assert.deepEqual(E.movimentosDoPedido(ped(),a),[]);
 assert.deepEqual(E.movimentosDoPedido(ped({status:'enviado'}),a),[]);
});
test('cancelled puts them back once; returned is marked as a return',()=>{
 const a=E.movimentosDoPedido(ped(),[]);
 const c=E.movimentosDoPedido(ped({status:'cancelado'}),a);
 assert.deepEqual(c.map(m=>[m.peca,m.quantidade,m.tipo]),[['arancia',1,'cancelamento'],['riviera',2,'cancelamento']]);
 assert.deepEqual(E.movimentosDoPedido(ped({status:'cancelado'}),[...a,...c]),[]);
 assert.equal(E.movimentosDoPedido(ped({status:'cancelado',devolucao_pedida_em:'x'}),a)[0].tipo,'devolucao');
 assert.equal(new Set([...a,...c].map(m=>m.chave)).size,4);
 // paid again after a mistaken cancel: out again
 assert.equal(E.movimentosDoPedido(ped(),[...a,...c]).reduce((s,m)=>s+m.quantidade,0),-3);
});
test('waiting for payment, cancelled without paying, or paid before the count: nothing',()=>{
 assert.deepEqual(E.movimentosDoPedido(ped({status:'aguardando_pagamento',pagamento:null}),[]),[]);
 assert.deepEqual(E.movimentosDoPedido(ped({status:'cancelado',pagamento:null}),[]),[]);
 assert.deepEqual(E.movimentosDoPedido(ped({pagamento:{pago_em:'2026-12-10T19:42:48Z'},criado_em:'2026-12-10T19:41:00Z'}),[]),[]);
});
test('summary: start, sold, returned, adjustments, reserved, balance and alerts',()=>{
 const a=E.movimentosDoPedido(ped(),[]);
 const r=E.resumoEstoque([...E.movimentosDaContagem(),...a,{chave:'ajuste:1',peca:'arancia',tamanho:'G',quantidade:-1,tipo:'perda'}],[{productId:'why-not',tamanho:'G',quantidade:1}]);
 const l=(p,t)=>r.linhas.find(x=>x.peca===p&&x.tamanho===t);
 assert.deepEqual([l('arancia','M').inicial,l('arancia','M').vendidas,l('arancia','M').saldo,l('arancia','M').alerta],[2,1,1,'baixo']);
 assert.deepEqual([l('arancia','G').ajustes,l('arancia','G').saldo],[-1,4]);
 assert.equal(l('arancia','GG').alerta,'zerado');assert.equal(l('why-not','G').reservadas,1);
 assert.equal(r.soma('saldo'),46-3-1);assert.equal(r.soma('producao'),83);
});
test('the order flow calls the stock wherever the status changes',()=>{
 assert.match(ler('src/lib/pedidos.ts'),/sincronizarEstoque\(admin, pedido\.id\)/);
 assert.match(ler('src/app/admin/pedidos-acoes.ts'),/sincronizarEstoque\(sessao\.admin, id\)/);
 assert.match(ler('src/lib/cancelamento.ts'),/sincronizarEstoque\(admin, pedido\.id\)/);
});
test('owners adjust by hand with a reason; the panel has the Estoque tab',()=>{
 const acao=ler('src/app/admin/estoque-acoes.ts');assert.match(acao,/dono\(\)/);assert.match(acao,/motivo/);
 assert.match(ler('src/app/admin/dashboard.tsx'),/id: "estoque"/);
});
test('the migration creates the table and the 13/12 count, written but not applied',()=>{
 const p='supabase/migrations-pendentes/20261214_estoque_movimentos.sql';assert.ok(existsSync(new URL('../'+p,import.meta.url)));
 const sql=ler(p);assert.match(sql,/create table if not exists public\.estoque_movimentos/);assert.match(sql,/chave text not null unique/);assert.match(sql,/enable row level security/);
 for(const m of E.movimentosDaContagem())assert.ok(sql.includes(`'${m.chave}'`),m.chave);
});
