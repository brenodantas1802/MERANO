import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// House prints whose parts change colour (public/personalizador/js/house-colors.js): the structure, before the layers.
const context = vm.createContext({});
vm.runInContext('window=globalThis;MERANNO={lum:()=>0.2,printArtwork:{back:()=>""}};', context);
for (const file of ['layout.js', 'marca-oficial.js', 'garments.js', 'house-prints.js', 'house-colors.js', 'snapshot.js'])
  vm.runInContext(readFileSync(new URL('../public/personalizador/js/' + file, import.meta.url), 'utf8'), context);
const C = context.MerannoHouseColors;
const vodka = {
  id: 'vodka-friends',
  camadas: [
    { id: 'frase', nome: 'Frase', arte: 'assets/house/camadas/vodka-friends/frase.png', cor: '#F1E6CF' },
    { id: 'garrafa', nome: 'Garrafa e drink', arte: 'assets/house/camadas/vodka-friends/garrafa.png', cor: '#2F5DA8', opcoes: ['#2F5DA8', '#551E2B'] },
    { id: 'detalhes', nome: 'Detalhes', arte: 'assets/house/camadas/vodka-friends/detalhes.png', cor: null },
  ],
};

test('the house prints of today have no layers and load as before', () => {
  for (const item of context.MerannoHousePrints) { assert.equal(C.camadas(item).length, 0); assert.equal(C.conferir(item), true); }
});

test('colours start as the brand made them and only valid picks are kept', () => {
  assert.deepEqual({ ...C.normalizar(vodka) }, { frase: '#F1E6CF', garrafa: '#2F5DA8' });
  assert.deepEqual({ ...C.normalizar(vodka, { frase: '#ff0000', garrafa: '#551e2b', detalhes: '#000000', outra: '#123456' }) }, { frase: '#FF0000', garrafa: '#551E2B' });
  // A colour outside the layer's options, or not a colour at all, falls back to the starting one.
  assert.deepEqual({ ...C.normalizar(vodka, { frase: 'red', garrafa: '#00FF00' }) }, { frase: '#F1E6CF', garrafa: '#2F5DA8' });
  assert.equal(C.mudou(vodka, {}), false);
  assert.equal(C.mudou(vodka, { garrafa: '#2f5da8' }), false);
  assert.equal(C.mudou(vodka, { garrafa: '#551E2B' }), true);
});

test('a badly written layer list is caught with the print and the layer named', () => {
  assert.equal(C.conferir(vodka), true);
  assert.throws(() => C.conferir({ id: 'x', camadas: [{ id: 'a', arte: 'assets/house/x.png', cor: '#FFFFFF' }] }), /x\/a: a arte/);
  assert.throws(() => C.conferir({ id: 'x', camadas: [{ id: 'a', arte: 'assets/house/camadas/x/a.png', cor: 'azul' }] }), /cor inicial/);
  assert.throws(() => C.conferir({ id: 'x', camadas: [vodka.camadas[0], { ...vodka.camadas[1], id: 'frase' }] }), /repetida/);
  assert.throws(() => C.conferir({ id: 'x', camadas: [vodka.camadas[2]] }), /nenhuma camada pode mudar/);
  assert.throws(() => C.conferir({ id: 'x', camadas: [{ ...vodka.camadas[1], opcoes: ['#551E2B'] }] }), /inclua a cor inicial/);
});

test('a saved draft keeps the chosen colours of a house print, and only those', () => {
  const image = 'data:image/png;base64,aGVsbG8=';
  const base = { version: 1, fit: 'regular', palette: ['preto'], font: 'cormorant' };
  const saved = context.MerannoSnapshot.normalize({ ...base, design: { aiImage: image, placement: 'back', houseId: 'vodka-friends', houseColors: { garrafa: '#551e2b', 'Bad Id': '#000000', frase: 'red' } } });
  assert.deepEqual({ ...saved.design.houseColors }, { garrafa: '#551E2B' });
  const semCasa = context.MerannoSnapshot.normalize({ ...base, design: { aiImage: image, placement: 'back', houseColors: { garrafa: '#551E2B' } } });
  assert.equal(semCasa.design.houseColors, undefined);
});
