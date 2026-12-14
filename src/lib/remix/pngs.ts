import type { LayoutCm } from "../personalizador/medidas-camiseta";
import { uniao } from "./orientacoes";

// The print files for the Remix (owners, 2026-12-14): one PNG for the front and one for the back, transparent, sRGB,
// 300 DPI set in the file, at exactly the cm of the "Orientações finais" for the size ordered (lib/remix/orientacoes).
// The Personalizador's own files are made at the size M (public/personalizador/js/production.js); here they are
// resampled to the size's cm, and the front's mark and print go together in one file, in their places.

export const DPI = 300;
export const px = (cmValor: number) => Math.max(1, Math.round(cmValor / 2.54 * DPI));

// sharp as a function, whether it comes as an ES module (Next) or CommonJS (node:test).
async function carregarSharp() {
  const mod = (await import("sharp")) as unknown as { default?: typeof import("sharp") } & typeof import("sharp");
  return mod.default ?? mod;
}

async function final(imagem: import("sharp").Sharp) {
  return imagem.toColorspace("srgb").withMetadata({ density: DPI }).png({ compressionLevel: 9 }).toBuffer();
}

// The back: the art, `larguraCm` wide, proportion kept.
export async function pngCostas(arte: Uint8Array, larguraCm: number) {
  const sharp = await carregarSharp();
  const { width = 1, height = 1 } = await sharp(arte).metadata();
  const w = px(larguraCm), h = Math.max(1, Math.round(w * height / width));
  return final(sharp(arte).ensureAlpha().resize(w, h, { fit: "fill", kernel: "lanczos3" }));
}

// The front: each piece (the MERANNO mark, the customer's front print) where the customer put it, all scaled by
// `escala` (cm on this tee ÷ cm on the size M), on a transparent canvas just big enough for them.
export async function pngFrente(pecas: { bytes: Uint8Array; layout: LayoutCm }[], escala: number) {
  const sharp = await carregarSharp();
  const caixa = uniao(pecas.map((p) => p.layout));
  const largura = px(caixa.widthCM * escala), altura = px(caixa.heightCM * escala);
  const camadas = await Promise.all(pecas.map(async ({ bytes, layout }) => {
    const w = Math.min(largura, px(layout.widthCM * escala)), h = Math.min(altura, px(layout.heightCM * escala));
    const input = await sharp(bytes).ensureAlpha().resize(w, h, { fit: "fill", kernel: "lanczos3" }).png().toBuffer();
    const emPx = (cmValor: number) => Math.round(cmValor * escala / 2.54 * DPI);
    const left = Math.min(largura - w, Math.max(0, emPx(layout.offsetXCM - layout.widthCM / 2 - (caixa.offsetXCM - caixa.widthCM / 2))));
    const top = Math.min(altura - h, Math.max(0, emPx(layout.offsetYCM - caixa.offsetYCM)));
    return { input, left, top };
  }));
  return final(sharp({ create: { width: largura, height: altura, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(camadas));
}
