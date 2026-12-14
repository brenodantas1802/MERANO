import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {contarPersonalizadas}=require('../src/lib/contadores-personalizadas.ts');

const criacoes=[
 {status:'no_carrinho'},{status:'em_validacao'},{status:'recusada',historico:[{status:'recusada'}]},
 {status:'aprovada'},{status:'pedida'},{status:'em_producao'},{status:'entregue'},
 {status:'alteracao',historico:[{status:'aprovada'},{status:'alteracao'}]},
];
const pedidos=[
 {status:'pago',itens:[{criacaoId:'a',quantidade:2},{criacaoId:null,quantidade:5}]},
 {status:'em_separacao',itens:[{criacaoId:'b',quantidade:1}]},
 {status:'enviado',itens:[{criacaoId:'c',quantidade:1}]},
 {status:'entregue',itens:[{criacaoId:'d',quantidade:1}]},
 {status:'aguardando_pagamento',itens:[{criacaoId:'e',quantidade:3}]},
 {status:'cancelado',itens:[{criacaoId:'f',quantidade:1}]},
];

test('criadas counts every print; aprovadas counts every print the team ever approved',()=>{
 const r=contarPersonalizadas(criacoes,pedidos);
 assert.equal(r.criadas,8);
 assert.equal(r.aprovadas,5,'aprovada, pedida, em_producao, entregue, and one approved before an alteration');
});

test('pagas sums the quantity of personalised tees in paid, preparing, shipped or delivered orders',()=>{
 assert.equal(contarPersonalizadas(criacoes,pedidos).pagas,5);
});

test('a source that failed to load gives null (shown as a dash), the other still counts',()=>{
 assert.deepEqual(contarPersonalizadas(null,pedidos),{criadas:null,aprovadas:null,pagas:5});
 assert.deepEqual(contarPersonalizadas([],null),{criadas:0,aprovadas:0,pagas:null});
});
