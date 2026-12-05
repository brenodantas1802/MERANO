import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

// The size advice against real people (the owners, measured 2026-12-05, each in the size that fits them in the store's
// tee). Bust, waist and hip are their tape measures, the whole way around; on 2026-12-05 they were first typed halved.
const require = createRequire(import.meta.url);
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};
const { recommendSize } = require('../src/lib/size-recommendation.ts');
const { SIZE_CHART } = require('../src/lib/products.ts');

const vazio = { altura: '', peso: '', busto: '', cintura: '', quadril: '', ombro: '', braco: '', tronco: '', entrepernas: '', idade: '' };
const pessoas = [
  { altura: 194, peso: 88, busto: 92, cintura: 86, quadril: 94, usa: 'G' },
  { altura: 183, peso: 75, busto: 61, cintura: 80, quadril: 87, usa: 'M' },
  { altura: 181, peso: 80, busto: 94, cintura: 83, quadril: 90, usa: 'M' },
  { altura: 180, peso: 65, busto: 80, cintura: 75, quadril: 81, usa: 'P' },
];

for (const { usa, ...medidas } of pessoas) {
  test(`${medidas.altura} cm e ${medidas.peso} kg: recomenda ${usa}, o tamanho que a pessoa veste`, () => {
    const perfil = { ...vazio, ...Object.fromEntries(Object.entries(medidas).map(([campo, valor]) => [campo, String(valor)])) };
    // With the tape measures, with height and weight only, and with the measures typed halved (left out as too small).
    assert.equal(recommendSize(perfil, SIZE_CHART)?.size, usa);
    assert.equal(recommendSize({ ...vazio, altura: String(medidas.altura), peso: String(medidas.peso) }, SIZE_CHART)?.size, usa);
    const metade = { ...perfil, busto: String(medidas.busto / 2), cintura: String(medidas.cintura / 2), quadril: String(medidas.quadril / 2) };
    assert.equal(recommendSize(metade, SIZE_CHART)?.size, usa);
  });
}
