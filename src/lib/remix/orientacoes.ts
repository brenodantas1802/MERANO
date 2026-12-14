import { medidasNaCamiseta, type Corte, type LayoutCm, type ReferenciaCostas } from "../personalizador/medidas-camiseta";

// The Remix's "Orientações finais" for a Personalizador tee (owners, 2026-12-14), in the same model as the PDFs the
// team sends for the collection (docs/conhecimento/producao-remix.md): page 1 with the order and the standards, one
// page per size. Everything in real cm for the size ordered (lib/personalizador/medidas-camiseta), and the PNGs made
// at exactly those cm at 300 DPI (lib/remix/pngs), so the file and the sheet always agree.

export type CriacaoRemix = {
  id: string;
  tamanho: string;
  pedido?: string | null;
  criada_em?: string;
  painel: { fit?: string; fitName?: string; fabricName?: string; posicao?: "back" | "front" | "both" | "none"; marca?: boolean; marcaDescricao?: string; colecao?: string };
  ficha: { ideia?: string; texto?: string; producao?: { layouts?: Partial<Record<"front" | "back" | "brand", LayoutCm>>; areaTopoCm?: { back: number; front: number }; referenciaCostas?: ReferenciaCostas; arteOriginal?: boolean } };
};

export type Peca = { largura: number; altura: number; topo: number; centro: number; lado: "meio" | "direita" | "esquerda"; escala: number; limitada: boolean };
export type Orientacoes = {
  codigo: string; nome: string; mesAno: string; cor: string; modelagem: string; aplicacao: string; total: number; tamanho: string; estimado: boolean;
  frente: (Peca & { descricao: string; partes: ("marca" | "estampa")[] }) | null;
  costas: (Peca & { referencia: "costura" | "topo" }) | null;
  textos: string; arquivos: { frente?: string; costas?: string }; avisos: string[];
};

const MESES = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
export const cm = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

// The smallest rectangle (in the 36 × 45 cm area, size M) holding every layout given.
export function uniao(layouts: LayoutCm[]): LayoutCm {
  const esq = Math.min(...layouts.map((l) => l.offsetXCM - l.widthCM / 2)), dir = Math.max(...layouts.map((l) => l.offsetXCM + l.widthCM / 2));
  const cima = Math.min(...layouts.map((l) => l.offsetYCM)), baixo = Math.max(...layouts.map((l) => l.offsetYCM + l.heightCM));
  return { widthCM: dir - esq, heightCM: baixo - cima, offsetXCM: (esq + dir) / 2, offsetYCM: cima };
}

function corte(fit?: string): Corte { return fit === "oversized" || fit === "boxy" ? fit : "regular"; }

export function dadosOrientacoes(c: CriacaoRemix, agora = new Date()): Orientacoes {
  const p = c.ficha.producao ?? {}, layouts = p.layouts ?? {}, fit = corte(c.painel.fit), posicao = c.painel.posicao ?? "back";
  const areaTopo = p.areaTopoCm ?? { back: 8, front: 10 }, referencia = p.referenciaCostas;
  const usaFrente = posicao !== "back" && !!layouts.front, usaMarca = c.painel.marca !== false && !!layouts.brand, usaCostas = posicao !== "front" && posicao !== "none" && !!layouts.back;
  // "Sem estampa" (2026-12-14): only the mark on the front, the back plain.
  const lisa = posicao === "none";
  const daFrente = [...(usaMarca ? [layouts.brand!] : []), ...(usaFrente ? [layouts.front!] : [])];
  const medir = (parte: "front" | "back", l: LayoutCm) => {
    const r = medidasNaCamiseta(fit, c.tamanho, { [parte]: l }, areaTopo, referencia);
    const x = r.partes[0];
    return { estimado: r.estimado, peca: { largura: x.largura, altura: x.altura, topo: x.topo, centro: x.centro, lado: x.lado, limitada: x.limitada, escala: x.largura / l.widthCM } satisfies Peca };
  };
  const costas = usaCostas ? medir("back", layouts.back!) : null;
  const frente = daFrente.length ? medir("front", uniao(daFrente)) : null;
  const codigo = c.pedido || c.id.slice(0, 8).toUpperCase();
  const nome = c.painel.colecao || (lisa ? "Sem estampa" : "Estampa personalizada");
  const partes: ("marca" | "estampa")[] = [...(usaMarca ? ["marca" as const] : []), ...(usaFrente ? ["estampa" as const] : [])];
  const descricao = partes.length === 2 ? `MERANNO (${c.painel.marcaDescricao ?? "marca"}) e a estampa da frente do cliente, num só arquivo, nas posições do arquivo.` : partes[0] === "marca" ? `MERANNO: ${c.painel.marcaDescricao ?? "marca da frente"}.` : "Estampa da frente criada pelo cliente.";
  const textos = [lisa ? "Costas sem estampa: não aplicar nada nas costas." : "", c.ficha.texto ? `Texto escrito pelo cliente: “${c.ficha.texto}”.` : "", c.ficha.ideia ? `Ideia: ${c.ficha.ideia}` : "", "Preservar a arte completa, sem cortar elementos, nas cores do arquivo."].filter(Boolean).join(" ");
  const avisos = [
    ...((costas?.estimado || frente?.estimado) ? [`Tamanho ${c.tamanho} fora da tabela da Remix: medidas calculadas com o M.`] : []),
    ...(costas?.peca.limitada || frente?.peca.limitada ? ["No limite de impressão da Remix (36 × 45 cm)."] : []),
    ...(p.arteOriginal ? ["A arte foi enviada na resolução original (grande demais a 300 DPI): o PNG foi ampliado para a medida."] : []),
  ];
  return {
    codigo, nome, mesAno: `${MESES[agora.getMonth()]} ${agora.getFullYear()}`,
    cor: (c.painel.fabricName ?? "").toLowerCase(), modelagem: c.painel.fitName ?? ({ regular: "Regular", oversized: "Oversized", boxy: "Boxy" } as const)[fit],
    aplicacao: costas && frente ? "Frente + costas" : costas ? "Só costas" : lisa ? "Só frente (costas sem estampa)" : "Só frente", total: 1, tamanho: c.tamanho,
    estimado: !!(costas?.estimado || frente?.estimado),
    frente: frente ? { ...frente.peca, descricao, partes } : null,
    costas: costas ? { ...costas.peca, referencia: referencia === "costura" ? "costura" : "topo" } : null,
    textos,
    arquivos: { ...(frente ? { frente: `MERANNO_${codigo}_${c.tamanho}_FRENTE_300DPI.png` } : {}), ...(costas ? { costas: `MERANNO_${codigo}_${c.tamanho}_COSTAS_300DPI.png` } : {}) },
    avisos,
  };
}

const lado = (p: Peca) => p.lado === "meio" ? "centralizada" : `centro a ${cm(p.centro)} cm à ${p.lado} de quem veste`;
export function posicaoFrente(p: Peca) { return `Topo da arte a ${cm(p.topo)} cm do ombro, junto à gola; ${lado(p)}.`; }
export function posicaoCostas(p: Orientacoes["costas"] & object) {
  const centro = p.lado === "meio" ? "Centralizar" : `Centro a ${cm(p.centro)} cm à ${p.lado} de quem veste`;
  return `${centro}. Topo da arte a ${cm(p.topo)} cm abaixo da ${p.referencia === "costura" ? "costura inferior da gola traseira" : "parte de cima da gola traseira"}.`;
}
