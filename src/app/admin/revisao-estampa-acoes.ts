"use server";
import { refresh } from "next/cache";
import { after } from "next/server";
import { avisarDecisaoEstampa, fotoDaCriacao } from "@/lib/email";
import { dono } from "./dono";

// The team's manual check (owners, 2026-12-05: "precisa passar manualmente por a gente"). A print waiting for
// validation (or already decided, while not yet in an order) becomes "aprovada", which the customer can then buy from
// Minha conta, or "recusada", with an optional reason the customer sees. A print already in an order ("pedida", from
// before validation existed) only gets the review noted, as before. A decision e-mails the customer (lib/email), after
// the panel has its answer.
const DECIDIVEIS = ["em_validacao", "aprovada", "recusada"];

export async function revisarEstampa(id: string, decisao: "aprovada" | "recusada", motivo = "") {
  if (!/^[0-9a-f-]{36}$/.test(id) || !["aprovada", "recusada"].includes(decisao) || typeof motivo !== "string") return { erro: "Revisão inválida." };
  const sessao = await dono();
  if (!sessao) return { erro: "Entre como responsável pela loja para revisar a arte." };
  const { data, error } = await sessao.admin.from("criacoes_estampa").select("ficha,status,arte_path,email,painel").eq("id", id).maybeSingle();
  if (error || !data || ![...DECIDIVEIS, "pedida"].includes(data.status)) return { erro: "Esta estampa não pode mais ser revisada." };
  const texto = decisao === "recusada" ? motivo.trim().slice(0, 300) : "";
  const revisao = { ...data.ficha?.revisao, humana: decisao, responsavel: sessao.email, data: new Date().toISOString(), ...(texto ? { motivo: texto } : { motivo: undefined }) };
  // Approving art does not mark payment, start production, or send files to anyone.
  const mudanca = DECIDIVEIS.includes(data.status) ? { ficha: { ...data.ficha, revisao }, status: decisao } : { ficha: { ...data.ficha, revisao } };
  const result = await sessao.admin.from("criacoes_estampa").update(mudanca).eq("id", id).eq("status", data.status).eq("arte_path", data.arte_path).select("id");
  if (result.error || !result.data?.length) return { erro: "Não consegui salvar a revisão. Atualize e tente novamente." };
  const para = data.email as string | null;
  if (DECIDIVEIS.includes(data.status) && para) after(async () => { await avisarDecisaoEstampa({ para, decisao, motivo: texto || undefined, foto: await fotoDaCriacao(sessao.admin, data) }); });
  refresh();
  return { ok: true };
}
