import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import Module from 'node:module';

// "Casa" or "Condomínio/prédio" on the payment page, run with the project's own TypeScript compiler.
const require = createRequire(import.meta.url);
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};
// "@/" is the src folder, as in tsconfig.
const resolver = Module._resolveFilename;
Module._resolveFilename = (pedido, ...resto) => resolver(pedido.startsWith('@/') ? fileURLToPath(new URL(`../src/${pedido.slice(2)}.ts`, import.meta.url)) : pedido, ...resto);
const { complementoDoPedido, lerMoradia } = require('../src/lib/moradia.ts');
const { pedidoSchema } = require('../src/lib/pedidos.ts');
const complementoSchema = pedidoSchema.shape.endereco.shape.complemento;

test('casa sem complemento vira "Casa" no pedido', () => {
  assert.equal(complementoDoPedido('casa', ''), 'Casa');
  assert.equal(complementoDoPedido('casa', '  '), 'Casa');
  assert.equal(complementoDoPedido('casa', 'fundos'), 'Casa, fundos');
  assert.equal(complementoDoPedido('casa', 'casa 2'), 'casa 2');
});

test('condomínio manda o que o cliente escreveu', () => {
  assert.equal(complementoDoPedido('condominio', ' Apto 12, torre B '), 'Apto 12, torre B');
  assert.equal(complementoDoPedido('condominio', ' '), '');
});

test('sem marcar nada, um complemento escrito ainda vale e o vazio continua vazio', () => {
  assert.equal(complementoDoPedido(null, ''), '');
  assert.equal(complementoDoPedido(null, 'Apto 3'), 'Apto 3');
});

test('o endereço salvo volta com a opção marcada', () => {
  assert.deepEqual(lerMoradia(''), { moradia: null, complemento: '' });
  assert.deepEqual(lerMoradia('Casa'), { moradia: 'casa', complemento: '' });
  assert.deepEqual(lerMoradia('casa'), { moradia: 'casa', complemento: '' });
  assert.deepEqual(lerMoradia('Casa, fundos'), { moradia: 'casa', complemento: 'fundos' });
  assert.deepEqual(lerMoradia('Apto 12'), { moradia: 'condominio', complemento: 'Apto 12' });
});

test('o servidor recusa pedido sem complemento e explica', () => {
  for (const vazio of ['', '   ', undefined]) {
    const r = complementoSchema.safeParse(vazio);
    assert.equal(r.success, false);
    assert.match(r.error.issues[0].message, /casa ou condomínio/i);
  }
  assert.equal(complementoSchema.parse(' Casa '), 'Casa');
  assert.equal(complementoSchema.safeParse('x'.repeat(81)).success, false);
});

test('a página obriga a marcar e, no condomínio, a escrever', () => {
  const pagina = readFileSync(new URL('../src/app/pagamento/pagamento-cliente.tsx', import.meta.url), 'utf8');
  assert.match(pagina, /name="moradia" required/);
  assert.match(pagina, /required=\{moradia === "condominio"\}/);
});
