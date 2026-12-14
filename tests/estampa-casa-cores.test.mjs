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

// The brand's 10 colours (garments.js BRAND_COLORS), the ones the owners used for the variations (Meranno_variacoes.pdf).
const VODKA_PDF = ['#171415', '#FFFFFF', '#F7F4E7', '#571E2D', '#BC9854', '#32426D', '#4C5D55', '#73452E', '#C20100', '#1D56A5'];
const MARCA = ['#171513', '#FFFFFF', '#F6F2E6', '#551E2B', '#BA9654', '#31426B', '#4D5D55', '#71452F', '#C20000', '#1B55A4'];

// The house prints in Meranno_variacoes.pdf (owners, 2026-12-08: "faz funcionar todas as cores, todas as estampas"):
// each colour part, with the colour it has today first and then the brand's 10. Match Point has no variations.
const PARTES = {
  'vodka-friends': [['garrafa', null], ['frase', '#FFFFFF'], ['drink', '#0051F8']],
  verano: [['lettering', '#690109']],
  'already-late': [['texto', '#F81728']],
  surf: [['desenho', '#040403']],
  'lirio-azul': [['flor', null], ['texto', '#12181D']],
};

test('every house print of the variations has its parts to recolour; Match Point loads as before', () => {
  for (const item of context.MerannoHousePrints) {
    assert.equal(C.conferir(item), true);
    assert.deepEqual(JSON.parse(JSON.stringify(C.camadas(item).map((c) => [c.id, c.cor]))), PARTES[item.id] || [], item.id);
    for (const c of C.coloriveis(item)) {
      assert.equal(c.opcoes[0], c.cor, `${item.id}/${c.id}: the original colour comes first`);
      // Vodka & Friends v2 (owners, 2026-12-13) uses the 10 colours of its own PDF, MERANNO-Vodka-Cores-v2.pdf.
      for (const hex of item.id === 'vodka-friends' ? VODKA_PDF : MARCA) assert.ok(c.opcoes.includes(hex), `${item.id}/${c.id} offers ${hex}`);
      assert.equal(new Set(c.opcoes).size, c.opcoes.length, `${item.id}/${c.id}: no colour twice`);
    }
  }
});

test('Lírio azul: the text changes colour, the watercolour lily never', () => {
  const item = context.MerannoHousePrints.find((p) => p.id === 'lirio-azul');
  assert.deepEqual({ ...C.normalizar(item, { texto: '#ba9654', flor: '#FFFFFF' }) }, { texto: '#BA9654' });
  assert.equal(C.mudou(item, { texto: '#12181D' }), false);
});

test('Vodka & Friends: the phrase and the drink change apart, the bottle never', () => {
  const item = context.MerannoHousePrints.find((p) => p.id === 'vodka-friends');
  // Any combination: a wine phrase with the drink kept blue, or both changed.
  assert.deepEqual({ ...C.normalizar(item, { frase: '#571e2d' }) }, { frase: '#571E2D', drink: '#0051F8' });
  assert.deepEqual({ ...C.normalizar(item, { frase: '#571E2D', drink: '#BC9854' }) }, { frase: '#571E2D', drink: '#BC9854' });
  assert.equal(C.mudou(item, { frase: '#FFFFFF', drink: '#0051F8' }), false);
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
