import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {clientePodeDesistir,clientePodeCancelar}=require('../src/lib/pedido-status.ts');

const agora=Date.parse('2026-12-20T12:00:00Z'),dia=86400e3,antes=(dias)=>new Date(agora-dias*dia).toISOString();

test('the customer can give the purchase back from shipping until 7 days after it arrives, once',()=>{
 assert.equal(clientePodeDesistir({status:'enviado',atualizado_em:antes(20)},agora),true);
 assert.equal(clientePodeDesistir({status:'entregue',atualizado_em:antes(6)},agora),true);
 assert.equal(clientePodeDesistir({status:'entregue',atualizado_em:antes(7.5)},agora),true,'a day of margin for a late "delivered" mark');
 assert.equal(clientePodeDesistir({status:'entregue',atualizado_em:antes(9)},agora),false);
 assert.equal(clientePodeDesistir({status:'enviado',atualizado_em:antes(1),devolucao_pedida_em:antes(0.5)},agora),false);
 for(const status of ['aguardando_pagamento','pago','em_separacao','cancelado'])assert.equal(clientePodeDesistir({status,atualizado_em:antes(0)},agora),false,status);
});

test('before shipping it is the 24-hour cancel instead',()=>{
 assert.equal(clientePodeCancelar({status:'pago',criado_em:antes(0.5)},agora),true);
 assert.equal(clientePodeCancelar({status:'enviado',criado_em:antes(0.5)},agora),false);
});
