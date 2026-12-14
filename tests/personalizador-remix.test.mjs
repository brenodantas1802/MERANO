import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// The Remix's art limits (owners, 2026-12-07): each area up to 36 × 45 cm, the file up to 4200 × 5300 px at 300 DPI,
// PNG with a transparent background in sRGB IEC61966-2.1.
const stub = () => new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => '' : stub()), apply: () => stub(), set: () => true });
const context = vm.createContext({ TextEncoder, document: stub() });
vm.runInContext('window=globalThis;MERANNO={lum:()=>0.2,printArtwork:{back:()=>""}};', context);
for (const file of ['layout.js', 'marca-oficial.js', 'garments.js', 'production.js'])
  vm.runInContext(readFileSync(new URL('../public/personalizador/js/' + file, import.meta.url), 'utf8'), context);
const L = context.MerannoLayout, M = context.MERANNO, P = context.MerannoProduction;
const quadrada = { width: 100, height: 100 }, alta = { width: 100, height: 200 };
const perto = (a, b) => Math.abs(a - b) < 1e-9;

// Since 2026-12-14 (Orientações finais of the Remix): the whole 36 × 45 cm area at 300 DPI, 4252 × 5315 px.
test('the biggest print is the whole Remix area at 300 DPI', () => {
  assert.deepEqual({ ...L.FILE }, { dpi: 300, maxWidthPX: 4252, maxHeightPX: 5315 });
  assert.equal(L.MAX.widthCM, 36);
  assert.equal(L.MAX.heightCM, 45);
  assert.equal(L.normalize({ widthCM: 99 }, quadrada).widthCM, 36);
  assert.ok(perto(L.normalize({ widthCM: 99 }, alta).heightCM, L.MAX.heightCM));
  assert.equal(L.limits({ widthCM: 10 }, quadrada).widthMax, 36);
});

test('the print still moves over the whole 36 × 45 cm area', () => {
  assert.deepEqual({ ...L.AREA }, { widthCM: 36, heightCM: 45 });
  const grande = L.normalize({ widthCM: 99, offsetXCM: 99, offsetYCM: 99 }, quadrada);
  assert.ok(perto(grande.offsetXCM, 0));
  assert.ok(perto(grande.offsetYCM, 45 - 36));
  const pequena = L.normalize({ widthCM: 10, offsetXCM: 99, offsetYCM: 99 }, quadrada);
  assert.ok(perto(pequena.offsetXCM, 13) && perto(pequena.offsetYCM, 35));
});

test('the print file is at 300 DPI and never over 4252 × 5315 px', () => {
  for (const dims of [L.printFile, P.dimensions]) {
    assert.deepEqual({ ...dims(20, 1) }, { widthCM: 20, heightCM: 20, width: 2362, height: 2362 });
    // A draft saved before this limit, the whole 36 cm wide.
    const cheia = dims(36, 1);
    assert.deepEqual([cheia.width, cheia.height, cheia.widthCM], [4252, 4252, 36]);
    const funda = dims(22.5, 2);
    assert.equal(funda.height, 5315);
    assert.ok(perto(funda.heightCM, L.MAX.heightCM));
    // The cm on the production sheet are the file's own at 300 DPI.
    for (const f of [cheia, funda]) assert.ok(Math.abs(f.widthCM / 2.54 * 300 - f.width) < 1 && Math.abs(f.heightCM / 2.54 * 300 - f.height) < 1);
    assert.throws(() => dims(37, 1), /largura de 1 a 36 cm/);
    assert.throws(() => dims(30, 2), /altura máxima de 45 cm/);
  }
});

test('the editor says where the print sits on a real tee', () => {
  assert.deepEqual({ ...M.describePlace({ widthCM: 20, heightCM: 24, offsetXCM: 0, offsetYCM: 4 }, 'back') }, { horizontal: 'no centro', vertical: 'topo a 13 cm da costura da gola' });
  assert.deepEqual({ ...M.describePlace({ widthCM: 10, heightCM: 10, offsetXCM: 3.2, offsetYCM: 0 }, 'front') }, { horizontal: '3,2 cm à direita do centro', vertical: 'topo a 10 cm do ombro' });
  assert.equal(M.describePlace({ widthCM: 12, heightCM: 2, offsetXCM: -12, offsetYCM: 7 }, 'brand').horizontal, '12 cm à esquerda do centro');
  assert.equal(M.describePlace({ widthCM: 12, heightCM: 2, offsetXCM: -12, offsetYCM: 7 }, 'brand').vertical, 'topo a 17 cm do ombro');
});

test('the line under the tee gives size and place in real cm', () => {
  assert.equal(M.measuresText({ widthCM: 18, heightCM: 19.08, offsetXCM: -6, offsetYCM: 4 }, 'back'), '18 × 19,1 cm · 6 cm à esquerda do centro · topo a 13 cm da costura da gola');
  assert.equal(M.measuresText({ widthCM: 35.56, heightCM: 44.87, offsetXCM: 0, offsetYCM: 0 }, 'front'), '35,6 × 44,9 cm · no centro · topo a 10 cm do ombro');
});
