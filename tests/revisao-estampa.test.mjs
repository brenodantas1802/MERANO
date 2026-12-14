// The approval screen (owners, 2026-12-14): four clear statuses, a reason required to refuse or ask for a change,
// kept for the team only and shown in the history.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
const require=createRequire(import.meta.url),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const {conferirDecisao,novaRevisao,STATUS_REVISAO,DECIDIVEIS}=require('../src/lib/revisao-estampa.ts');
const ler=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('four statuses with clear names',()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(STATUS_REVISAO).map(([k,v])=>[k,v.rotulo])),{em_validacao:'Em aprovação',aprovada:'Aprovada',recusada:'Recusada',alteracao:'Pedir alteração'});
 assert.ok(DECIDIVEIS.includes('alteracao'));
});
test('refusing or asking for a change needs a reason; approving does not',()=>{
 assert.match(conferirDecisao('recusada','').erro,/motivo da recusa/);
 assert.match(conferirDecisao('alteracao','  ').erro,/precisa ser alterado/);
 assert.deepEqual(conferirDecisao('alteracao','  Aumentar o contraste do texto  '),{decisao:'alteracao',motivo:'Aumentar o contraste do texto'});
 assert.deepEqual(conferirDecisao('aprovada','qualquer'),{decisao:'aprovada',motivo:''});
 assert.equal(conferirDecisao('apagar','x').erro,'Revisão inválida.');
 assert.equal(conferirDecisao('recusada','x'.repeat(900)).motivo.length,500);
});
test('the reason stays with the team (motivoEquipe) and every step goes in the history',()=>{
 const a=novaRevisao({automatica:'aprovada',motivo:'antigo, que o cliente via'},'alteracao','Trocar a fonte','dono@x.com','2026-12-14T10:00:00Z');
 assert.equal(a.motivo,undefined);assert.equal(a.motivoEquipe,'Trocar a fonte');assert.equal(a.humana,'alteracao');
 const b=novaRevisao(a,'aprovada','','socio@x.com','2026-12-14T11:00:00Z');
 assert.equal(b.motivoEquipe,undefined);assert.equal(b.automatica,'aprovada');
 assert.deepEqual(b.historico,[{status:'alteracao',motivo:'Trocar a fonte',responsavel:'dono@x.com',data:'2026-12-14T10:00:00Z'},{status:'aprovada',responsavel:'socio@x.com',data:'2026-12-14T11:00:00Z'}]);
});
test('the action uses these rules and the customer never sees the team reason',()=>{
 const acao=ler('src/app/admin/revisao-estampa-acoes.ts');
 assert.match(acao,/conferirDecisao\(/);assert.match(acao,/novaRevisao\(/);
 assert.doesNotMatch(acao,/motivo: texto/);
 const conta=ler('src/app/conta/pecas-personalizadas.tsx');
 assert.doesNotMatch(conta,/motivoEquipe/);assert.match(conta,/"alteracao"/);
});
test('the migration that allows the new status is written, not applied',()=>{
 const caminho='supabase/migrations-pendentes/20261214_criacoes_estampa_status_alteracao.sql';
 assert.ok(existsSync(new URL('../'+caminho,import.meta.url)));
 const sql=ler(caminho);assert.match(sql,/'alteracao'/);for(const s of ['em_validacao','aprovada','recusada','no_carrinho','pedida','em_producao','entregue','cancelada'])assert.match(sql,new RegExp(`'${s}'`));
});
test('the Remix files are in the panel for approved prints',()=>{
 const painel=ler('src/app/admin/dashboard.tsx');
 assert.match(painel,/\/admin\/estampas\/\$\{c\.id\}\/remix/);for(const f of ["orientacoes.pdf","costas.png","frente.png"])assert.ok(painel.includes(`\${remix}/${f}`),f);
});
