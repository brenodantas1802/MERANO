import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { assinaturaArte, mesmaArte } from "../src/lib/personalizador/assinatura-arte.mjs";

const casa = (id) => readFileSync(new URL(`../public/personalizador/assets/house/${id}.png`, import.meta.url));
// The browser crops the art to its visible area and redraws it at 300 DPI for the chosen width.
async function comoNoPedido(bytes, largura) {
  const recortada = await sharp(bytes).trim({ threshold: 0 }).png().toBuffer();
  return sharp(recortada).resize({ width: largura, kernel: "lanczos3" }).png().toBuffer();
}
async function comTexto(bytes, texto, tamanho, x, y) {
  const { width, height } = await sharp(bytes).metadata();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><text x="${x * width}" y="${y * height}" font-size="${tamanho * height}" font-family="Arial" font-weight="700" fill="#c00000">${texto}</text></svg>`;
  return sharp(bytes).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
}

for (const id of ["match-point", "already-late", "verano", "lirio-azul", "surf", "vodka-friends"]) {
  test(`${id}: the same house print at any print size is recognised`, async () => {
    const original = await assinaturaArte(casa(id));
    for (const largura of [3307, 2400, 900]) assert.ok(mesmaArte(original, await assinaturaArte(await comoNoPedido(casa(id), largura))), `${id} at ${largura}px`);
  });
  test(`${id}: with words written over it, it is not the house print any more`, async () => {
    const original = await assinaturaArte(casa(id));
    assert.ok(!mesmaArte(original, await assinaturaArte(await comTexto(casa(id), "JOAO 10", 0.12, 0.3, 0.55))));
    assert.ok(!mesmaArte(original, await assinaturaArte(await comTexto(casa(id), "SEU NOME", 0.06, 0.25, 0.3))));
  });
}

test("one house print is never taken for another", async () => {
  const ids = ["match-point", "already-late", "verano", "lirio-azul", "surf", "vodka-friends"];
  const assinaturas = await Promise.all(ids.map(async (id) => assinaturaArte(casa(id))));
  for (let i = 0; i < ids.length; i++) for (let j = 0; j < ids.length; j++) if (i !== j) assert.ok(!mesmaArte(assinaturas[i], assinaturas[j]), `${ids[i]} x ${ids[j]}`);
});
