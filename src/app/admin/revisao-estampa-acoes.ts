"use server";
import { refresh } from "next/cache";
import { after } from "next/server";
import { avisarDecisaoEstampa, fotoDaCriacao } from "@/lib/email";
import { conferirDecisao, DECIDIVEIS, novaRevisao } from "@/lib/revisao-estampa";
import { dono } from "./dono";

// The team's manual check (owners, 2026-12-05: "precisa passar manualmente por a gente"; 2026-12-14: four clear
// statuses and a required reason, for the team only, to refuse or to ask for a change; lib/revisao-estampa). A print
// waiting for validation (or already decided, while not yet in an order) becomes "aprovada", which the customer can
// then buy from Minha conta, "recusada" or "alteracao" (the team talks to the customer about the change). A print
// already in an order ("pedida", from before validation existed) only gets the review noted, as before. Approving or
// refusing e-mails the customer (lib/email), without the team's reason, after the panel has its answer.
export async function revisarEstampa(id: string, decisao: string, motivo = "") {
  const pedido = conferirDecisao(decisao, motivo);
  if (!/^[0-9a-f-]{36}$/.test(id) || "erro" in pedido) return { erro: "erro" in pedido ? pedido.erro : "Revisão inválida." };
  const sessao = await dono();
  if (!sessao) return { erro: "Entre como responsável pela loja para revisar a arte." };
  const { data, error } = await sessao.admin.from("criacoes_estampa").select("ficha,status,arte_path,email,painel").eq("id", id).maybeSingle();
  if (error || !data || ![...DECIDIVEIS, "pedida"].includes(data.status)) return { erro: "Esta estampa não pode mais ser revisada." };
  if (data.status === "pedida" && pedido.decisao === "alteracao") return { erro: "Esta estampa já está num pedido: fale com o cliente antes de mudar." };
  const revisao = novaRevisao(data.ficha?.revisao, pedido.decisao, pedido.motivo, sessao.email, new Date().toISOString());
  // Approving art does not mark payment, start production, or send files to anyone.
  const mudanca = DECIDIVEIS.includes(data.status) ? { ficha: { ...data.ficha, revisao }, status: pedido.decisao } : { ficha: { ...data.ficha, revisao } };
  const result = await sessao.admin.from("criacoes_estampa").update(mudanca).eq("id", id).eq("status", data.status).eq("arte_path", data.arte_path).select("id");
  if (result.error || !result.data?.length) return { erro: result.error?.message?.includes("check") ? "O status “Pedir alteração” ainda não foi liberado no banco (migração pendente)." : "Não consegui salvar a revisão. Atualize e tente novamente." };
  const para = data.email as string | null, aviso = pedido.decisao;
  if (DECIDIVEIS.includes(data.status) && para && aviso !== "alteracao") after(async () => { await avisarDecisaoEstampa({ para, decisao: aviso, foto: await fotoDaCriacao(sessao.admin, data) }); });
  refresh();
  return { ok: true };
}
