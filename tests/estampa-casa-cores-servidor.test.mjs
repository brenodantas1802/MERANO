import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import sharp from 'sharp';
import { CAMADAS_DA_CASA, coresDaCasa, comporCasa } from '../src/lib/personalizador/cores-casa.mjs';
import { assinaturaArte, mesmaArte } from '../src/lib/personalizador/assinatura-arte.mjs';

// The server's side of the house prints with parts to recolour (owners, 2026-12-07: Vodka & Friends with the phrase
// and the drink in the colours the customer wants). A recoloured house print is still the house art: the server
// rebuilds it from the layers with the same colours and compares, so it goes straight to the cart.
const pasta = new URL('../public/personalizador/', import.meta.url);
const ler = (arte) => readFileSync(new URL(arte, pasta));
const context = vm.createContext({});
vm.runInContext('window=globalThis;', context);
vm.runInContext(readFileSync(new URL('js/house-prints.js', pasta), 'utf8'), context);

test('the server knows the same layers as the Personalizador', () => {
  for (const item of context.MerannoHousePrints)
    assert.deepEqual(JSON.parse(JSON.stringify(item.camadas || null)), CAMADAS_DA_CASA[item.id] || null, item.id);
});

test('only colours a layer offers are taken; the starting ones are not a change', () => {
  assert.equal(coresDaCasa('match-point', { frase: '#551E2B' }), null);
  assert.deepEqual(coresDaCasa('surf', { desenho: '#c20000' }), { cores: { desenho: '#C20000' }, mudou: true });
  assert.deepEqual(coresDaCasa('vodka-friends', {}), { cores: { frase: '#FFFFFF', drink: '#0151F9' }, mudou: false });
  assert.deepEqual(coresDaCasa('vodka-friends', { frase: '#551e2b', drink: '#123456', outra: '#000000' }), { cores: { frase: '#551E2B', drink: '#0151F9' }, mudou: true });
});

test('the layers in their starting colours are the house file, for every print with layers', async () => {
  for (const id of Object.keys(CAMADAS_DA_CASA)) {
    const casa = await assinaturaArte(ler(`assets/house/${id}.png`));
    assert.ok(mesmaArte(casa, await assinaturaArte(await comporCasa(id, coresDaCasa(id, {}).cores, ler))), id);
  }
});

test('each of the four new prints, recoloured, is recognised; the house file in its own colour is not', async () => {
  for (const [id, cores] of [['verano', { lettering: '#F6F2E6' }], ['already-late', { texto: '#BA9654' }], ['surf', { desenho: '#1B55A4' }], ['lirio-azul', { texto: '#FFFFFF' }]]) {
    const enviada = await sharp(await comporCasa(id, cores, ler)).resize({ width: 3000 }).png().toBuffer();
    const recebida = await assinaturaArte(enviada);
    assert.ok(mesmaArte(await assinaturaArte(await comporCasa(id, cores, ler)), recebida), id);
    assert.equal(mesmaArte(await assinaturaArte(ler(`assets/house/${id}.png`)), recebida), false, id);
  }
});

test('a recoloured Vodka & Friends is recognised, redrawn at print size; another combination is not', async () => {
  const cores = { frase: '#551E2B', drink: '#BA9654' };
  const pronta = await comporCasa('vodka-friends', cores, ler);
  // The customer's browser sends it redrawn at 300 DPI, bigger.
  const enviada = await sharp(pronta).resize({ width: 3200 }).png().toBuffer();
  const esperada = await assinaturaArte(await comporCasa('vodka-friends', cores, ler));
  assert.ok(mesmaArte(esperada, await assinaturaArte(enviada)));
  assert.equal(mesmaArte(await assinaturaArte(ler('assets/house/vodka-friends.png')), await assinaturaArte(enviada)), false);
  const outra = await assinaturaArte(await comporCasa('vodka-friends', { frase: '#551E2B', drink: '#C20000' }, ler));
  assert.equal(mesmaArte(outra, await assinaturaArte(enviada)), false);
});
