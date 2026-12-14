// "Sem estampa" (Breno, 2026-12-14): the tee with a plain back; the MERANNO mark on the front is always there.
// Colour + fit + size + the brand's own mark: no art of the customer, so it goes straight to the cart, at the
// custom tee's price, and the Remix sheet says "costas sem estampa".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
const require = createRequire(import.meta.url), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, filename);
const { conferirSemEstampa, SEM_ESTAMPA } = require('../src/lib/personalizador/sem-estampa.ts');
const { dadosOrientacoes } = require('../src/lib/remix/orientacoes.ts');
const { documentoRemix } = require('../src/lib/remix/documento.ts');

const MARCA = '0b0c2de4-1111-4222-8333-944455556666.png';
const pedido = (extra = {}) => ({
  arte: MARCA,
  arquivos: { mockupFrente: '1b0c2de4-1111-4222-8333-944455556666.jpg', mockupCostas: '2b0c2de4-1111-4222-8333-944455556666.jpg', marca: MARCA },
  painel: { posicao: SEM_ESTAMPA, marca: true },
  producao: { layouts: { brand: { widthCM: 9, heightCM: 1.5, offsetXCM: 0, offsetYCM: 6 } } },
  ...extra,
});

test('the plain back is its own position', () => assert.equal(SEM_ESTAMPA, 'none'));

test('a plain back with the front mark is accepted', () => assert.equal(conferirSemEstampa(pedido()), null));

test('the front mark is required', () => {
  assert.match(conferirSemEstampa(pedido({ painel: { posicao: 'none', marca: false } })), /marca MERANNO/);
  const semArquivo = pedido(); delete semArquivo.arquivos.marca;
  assert.match(conferirSemEstampa(semArquivo), /marca MERANNO/);
  assert.match(conferirSemEstampa(pedido({ producao: { layouts: {} } })), /marca MERANNO/);
});

test('nothing of the customer goes with it: the only file printed is the mark', () => {
  assert.match(conferirSemEstampa(pedido({ arte: '9b0c2de4-1111-4222-8333-944455556666.png' })), /sem estampa/i);
  const frente = pedido(); frente.arquivos.arteFrente = '9b0c2de4-1111-4222-8333-944455556666.png';
  assert.match(conferirSemEstampa(frente), /sem estampa/i);
  assert.match(conferirSemEstampa(pedido({ casa: 'surf' })), /sem estampa/i);
  assert.match(conferirSemEstampa(pedido({ producao: { layouts: { brand: { widthCM: 9, heightCM: 1.5, offsetXCM: 0, offsetYCM: 6 }, back: { widthCM: 20, heightCM: 20, offsetXCM: 0, offsetYCM: 0 } } } })), /sem estampa/i);
});

test('other positions are not this check', () => assert.equal(conferirSemEstampa(pedido({ painel: { posicao: 'back', marca: true } })), null));

const criacao = { id: '0b0c2de4-1111-4222-8333-944455556666', tamanho: 'M', pedido: 'MER-2001',
  painel: { fit: 'oversized', fitName: 'Oversized', fabricName: 'Off-white', posicao: 'none', marca: true, marcaDescricao: 'Logo' },
  ficha: { producao: { areaTopoCm: { back: 9, front: 10 }, referenciaCostas: 'costura', layouts: { brand: { widthCM: 9, heightCM: 1.5, offsetXCM: 0, offsetYCM: 6 } } } } };

test('the Remix sheet: only the front mark, and it says the back has no print', () => {
  const o = dadosOrientacoes(criacao, new Date('2026-12-14T12:00:00-03:00'));
  assert.equal(o.costas, null);
  assert.deepEqual(o.frente.partes, ['marca']);
  assert.equal(o.aplicacao, 'Só frente (costas sem estampa)');
  assert.equal(o.nome, 'Sem estampa');
  assert.deepEqual(Object.keys(o.arquivos), ['frente']);
  assert.match(o.textos, /Costas sem estampa/);
  const pdf = Buffer.from(documentoRemix(o)).toString('latin1');
  assert.match(pdf, /Sem estampa nas costas/);
});

test('the Personalizador takes the print off ("Retirar estampa") and buys it without validation', () => {
  const ler = (f) => readFileSync(new URL('../public/personalizador/js/' + f, import.meta.url), 'utf8');
  assert.match(ler('estudio.js'), /Retirar estampa/);
  assert.match(ler('../css/estudio.css'), /es-det--ouro > summary { color: #BC9854/);
  assert.match(ler('app.js'), /semEstampa/);
  const compra = ler('meranno-compra.js');
  assert.match(compra, /posicao: 'none'/);
  assert.match(compra, /costas sem estampa/);
  assert.match(ler('production.js'), /buildPlain/);
});
