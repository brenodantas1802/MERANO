import { dono } from "../../../../dono";
import { dadosOrientacoes, type CriacaoRemix } from "@/lib/remix/orientacoes";
import { documentoRemix } from "@/lib/remix/documento";
import { Pdf } from "@/lib/remix/pdf";
import { pngCostas, pngFrente } from "@/lib/remix/pngs";

// The Remix pack of a Personalizador tee (owners, 2026-12-14), for the panel: the "Orientações finais" PDF and the
// front and back PNGs (transparent, sRGB, 300 DPI, at the PDF's cm). Made when asked, from what the customer sent, so
// nothing is stored twice; only for prints the team approved (or already ordered / in production). Owners only.
export const runtime = "nodejs";
export const maxDuration = 60;

const PRONTAS = ["aprovada", "pedida", "em_producao", "entregue"];
const nao = (texto: string, status = 404) => new Response(texto, { status, headers: { "Cache-Control": "private, no-store" } });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; arquivo: string }> }) {
  const sessao = await dono();
  if (!sessao) return nao("Não encontrado.");
  const { id, arquivo } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !["orientacoes.pdf", "frente.png", "costas.png"].includes(arquivo)) return nao("Não encontrado.");
  const { data } = await sessao.admin.from("criacoes_estampa").select("id, criada_em, status, tamanho, painel, ficha, arte_path, pedido").eq("id", id).maybeSingle();
  if (!data) return nao("Não encontrado.");
  if (!PRONTAS.includes(data.status)) return nao("A estampa ainda não foi aprovada.", 409);
  const criacao = data as CriacaoRemix & { arte_path: string; ficha: CriacaoRemix["ficha"] & { arquivos?: Record<string, string> } };
  const o = dadosOrientacoes(criacao);
  const baixar = async (caminho?: string) => {
    if (!caminho) return null;
    const { data: blob } = await sessao.admin.storage.from("estampas").download(caminho);
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  };
  const arquivos = criacao.ficha.arquivos ?? {}, posicao = criacao.painel.posicao ?? "back", layouts = criacao.ficha.producao?.layouts ?? {};
  const cabecalhos = (tipo: string, nome: string) => ({ "Content-Type": tipo, "Content-Disposition": `attachment; filename="${nome}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" });

  if (arquivo === "costas.png") {
    if (!o.costas || !o.arquivos.costas) return nao("Esta peça não tem estampa nas costas.");
    const arte = await baixar(criacao.arte_path);
    if (!arte) return nao("A arte não foi encontrada.", 502);
    return new Response(new Uint8Array(await pngCostas(arte, o.costas.largura)), { headers: cabecalhos("image/png", o.arquivos.costas) });
  }
  if (arquivo === "frente.png") {
    if (!o.frente || !o.arquivos.frente) return nao("Esta peça não tem nada na frente.");
    const pecas: { bytes: Uint8Array; layout: NonNullable<typeof layouts.front> }[] = [];
    if (o.frente.partes.includes("marca") && layouts.brand) { const b = await baixar(arquivos.marca); if (b) pecas.push({ bytes: b, layout: layouts.brand }); }
    if (o.frente.partes.includes("estampa") && layouts.front) { const b = await baixar(posicao === "front" ? criacao.arte_path : arquivos.arteFrente); if (b) pecas.push({ bytes: b, layout: layouts.front }); }
    if (pecas.length !== o.frente.partes.length) return nao("A arte da frente não foi encontrada.", 502);
    return new Response(new Uint8Array(await pngFrente(pecas, o.frente.escala)), { headers: cabecalhos("image/png", o.arquivos.frente) });
  }
  // The PDF, with the two mockups the customer's browser made (JPEG) when they fit.
  const { default: sharp } = await import("sharp");
  const pdf = new Pdf(), mockups: Parameters<typeof documentoRemix>[1] = {};
  for (const [lado, caminho] of [["frente", arquivos.mockupFrente], ["costas", arquivos.mockupCostas]] as const) {
    const bytes = await baixar(caminho);
    if (!bytes) continue;
    const jpeg = await sharp(bytes).flatten({ background: "#ffffff" }).resize(600, 600, { fit: "inside" }).jpeg({ quality: 85 }).toBuffer();
    const { width = 1, height = 1 } = await sharp(jpeg).metadata();
    mockups[lado] = pdf.jpeg(new Uint8Array(jpeg), width, height);
  }
  const nome = `MERANNO_${o.codigo}_${o.tamanho}_Orientacoes_Finais.pdf`;
  return new Response(new Uint8Array(documentoRemix(o, mockups, pdf)), { headers: cabecalhos("application/pdf", nome) });
}
