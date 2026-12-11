import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {emailDoStatus,situacaoEmails}=require('../src/lib/pedido-status.ts');

// Owners, 2026-12-11: "alguns pedidos estão vindo sem e-mail". Every order now keeps which e-mails went to the customer
// (column pedidos.emails), so the panel shows the ones that never got one and can send the e-mail of the current step.

test('each step the customer follows has its own e-mail; waiting for payment has none',()=>{
 for(const status of ['pago','em_separacao','enviado','entregue','cancelado'])assert.equal(emailDoStatus(status),status);
 assert.equal(emailDoStatus('aguardando_pagamento'),null);
});

test('a paid order with no e-mail recorded is flagged (orders from before the Gmail was connected)',()=>{
 const s=situacaoEmails({status:'pago',emails:[]});
 assert.equal(s.faltando,true);
 assert.equal(s.ultimo,null);
 assert.equal(situacaoEmails({status:'em_separacao'}).faltando,true,'orders saved before the column existed');
});

test('a sent e-mail of the current step clears the flag; a failed one does not',()=>{
 const ok={evento:'pago',ok:true,em:'2026-12-09T21:20:00Z'};
 assert.equal(situacaoEmails({status:'pago',emails:[ok]}).faltando,false);
 assert.deepEqual(situacaoEmails({status:'pago',emails:[ok]}).ultimo,ok);
 const falhou={evento:'enviado',ok:false,em:'2026-12-10T10:00:00Z'};
 assert.equal(situacaoEmails({status:'enviado',emails:[ok,falhou]}).faltando,true);
 assert.deepEqual(situacaoEmails({status:'enviado',emails:[ok,falhou]}).ultimo,falhou);
});

test('waiting for payment never asks for an e-mail',()=>{
 assert.equal(situacaoEmails({status:'aguardando_pagamento',emails:[]}).faltando,false);
});
