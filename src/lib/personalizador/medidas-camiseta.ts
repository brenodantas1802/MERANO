// Where a Personalizador print goes on the real tee, in cm, for the size the customer chose (owners, 2026-12-07: "em
// que ponto da camiseta, em quantos centímetros ... baseado no tamanho que o cara escolheu"). The editor places each
// print in cm inside a 36 × 45 cm area that starts AREA_TOPO_CM under the top of the collar and is centred on the tee
// (public/personalizador/js/garments.js, which draws the preview at the scale of a size M). For another size the place
// and the size grow or shrink with the tee, chest for widths and sideways, length for depth, so the print looks on
// the customer's tee as it did on the preview; never beyond the biggest file the printer takes (ARQUIVO_REMIX).

export type Corte = "regular" | "oversized" | "boxy";
type Linha = { peito: number; comprimento: number };

// Remix On Demand's charts (remixondemand.com/catalogo, read 2026-12-07; ±2 cm). A size outside the chart (an old
// order) is shown with the size M's measures, flagged.
export const TABELA_REMIX: Record<Corte, Record<string, Linha>> = {
  regular: { P: { peito: 50, comprimento: 70 }, M: { peito: 53, comprimento: 73 }, G: { peito: 56, comprimento: 76 }, GG: { peito: 59, comprimento: 79 }, XXG: { peito: 62, comprimento: 82 } },
  oversized: { P: { peito: 52, comprimento: 70.5 }, M: { peito: 55, comprimento: 73.5 }, G: { peito: 58, comprimento: 76.5 }, GG: { peito: 61, comprimento: 79.5 }, XXG: { peito: 64, comprimento: 82.5 } },
  boxy: { P: { peito: 57, comprimento: 66 }, M: { peito: 60, comprimento: 69 }, G: { peito: 63, comprimento: 72 }, GG: { peito: 66, comprimento: 75 }, XXG: { peito: 69, comprimento: 78 } },
};
// Keep in step with AREA_TOPO in public/personalizador/js/garments.js (a test checks it). Since 2026-12-14 the back
// counts from the lower seam of the collar, as the Remix does (9 cm in every size); prints sent before carry their own
// areaTopoCm, counted from the top of the collar (8 cm).
export const AREA_TOPO_CM = { back: 9, front: 10 } as const;
// "costura": the back area's top counts from the lower seam of the back collar and stays the same in every size.
export type ReferenciaCostas = "costura" | undefined;
// The Remix prints up to 36 × 45 cm at 300 DPI (Orientações finais, Nov 2026; owners, 2026-12-14): a file up to
// 4252 × 5315 px. Keep in step with FILE in public/personalizador/js/layout.js (a test checks it).
export const ARQUIVO_REMIX = { dpi: 300, larguraPx: 4252, alturaPx: 5315 } as const;
export const LIMITE_REMIX_CM = { largura: 36, altura: 45 } as const;
const MAXIMO = LIMITE_REMIX_CM;

export type LayoutCm = { widthCM: number; heightCM: number; offsetXCM: number; offsetYCM: number };
export type Parte = "back" | "front" | "brand";
export type MedidaParte = {
  parte: Parte;
  largura: number;
  altura: number;
  // from the top of the collar (back) or the top of the shoulder by the collar (front), to the top of the print
  topo: number;
  // from the tee's middle to the middle of the print; on the front, + is the wearer's left (the right of the picture)
  centro: number;
  lado: "meio" | "direita" | "esquerda";
  // the scaled print passed the biggest file the Remix takes and was held there
  limitada: boolean;
};

function linha(corte: Corte, tamanho: string): { linha: Linha; estimado: boolean } {
  const tabela = TABELA_REMIX[corte];
  if (tabela[tamanho]) return { linha: tabela[tamanho], estimado: false };
  return { linha: tabela.M, estimado: true };
}

const umaCasa = (n: number) => Math.round(n * 10) / 10;

export function medidasNaCamiseta(corte: Corte, tamanho: string, layouts: Partial<Record<Parte, LayoutCm>>, areaTopo: { back: number; front: number } = { back: 8, front: 10 }, referencia?: ReferenciaCostas) {
  const m = TABELA_REMIX[corte].M, { linha: t, estimado } = linha(corte, tamanho);
  const kx = t.peito / m.peito, ky = t.comprimento / m.comprimento;
  const partes: MedidaParte[] = [];
  for (const parte of ["back", "front", "brand"] as const) {
    const l = layouts[parte];
    if (!l) continue;
    const lado = parte === "back" ? "back" : "front";
    let largura = l.widthCM * kx, altura = l.heightCM * kx;
    const teto = Math.min(1, MAXIMO.largura / largura, MAXIMO.altura / altura);
    largura *= teto; altura *= teto;
    const centro = l.offsetXCM * kx;
    // On the back, + is the right of the picture, which is the wearer's right; on the front it is the wearer's left.
    const ladoDe: MedidaParte["lado"] = Math.abs(centro) < 0.25 ? "meio" : (centro > 0) === (lado === "back") ? "direita" : "esquerda";
    partes.push({ parte, largura: umaCasa(largura), altura: umaCasa(altura), topo: umaCasa(lado === "back" && referencia === "costura" ? areaTopo.back + l.offsetYCM * ky : (areaTopo[lado] + l.offsetYCM) * ky), centro: umaCasa(Math.abs(centro)), lado: ladoDe, limitada: teto < 1 });
  }
  return { tamanho, estimado, partes };
}

const NOMES: Record<Parte, string> = { back: "Costas", front: "Frente", brand: "Marca no peito" };
const cm = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

// One line per print, for the team: "Costas: 29,6 × 34,9 cm · topo a 12,1 cm da gola · no meio".
export function descreverMedidas(medida: MedidaParte, referencia?: ReferenciaCostas) {
  const de = medida.parte === "back" ? (referencia === "costura" ? "abaixo da costura inferior da gola" : "da gola") : "do ombro, junto à gola";
  const onde = medida.lado === "meio" ? "no meio" : `centro a ${cm(medida.centro)} cm à ${medida.lado} de quem veste`;
  return `${NOMES[medida.parte]}: ${cm(medida.largura)} × ${cm(medida.altura)} cm · topo a ${cm(medida.topo)} cm ${de} · ${onde}${medida.limitada ? ` (no limite da Remix, ${cm(MAXIMO.largura)} × ${cm(MAXIMO.altura)} cm)` : ""}`;
}
