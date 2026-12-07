"use server";

import { refresh } from "next/cache";
import { cancelarPedido } from "@/lib/cancelamento";
import { clientePodeCancelar, clientePodeDesistir } from "@/lib/pedido-status";
import { depois } from "@/lib/avisos";
import { avisarDesistencia } from "@/lib/email-pedido";
import type { Pedido } from "@/lib/pedidos";
import { createSecretClient } from "@/lib/supabase/publico";
import { EMPRESA } from "@/lib/empresa";

// "Cancelar pedido" on the order's page. Whoever has the order's link can use it, like the page itself: the refund only
// ever goes back to the payment it came from, so nobody else can get the money. Only within the 24 hours and before
// shipping (clientePodeCancelar); after that the team handles it.
export async function cancelarMeuPedido(id: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, erro: "Pedido não encontrado." };
  const admin = createSecretClient();
  if (!admin) return { ok: false, erro: `Não consegui cancelar agora. Escreva para ${EMPRESA.email}.` };
  const { data } = await admin.from("pedidos").select("*").eq("id", id).maybeSingle();
  const pedido = data as Pedido | null;
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  if (!clientePodeCancelar(pedido)) return { ok: false, erro: `Por aqui dá para cancelar só nas primeiras 24 horas e antes do envio. Escreva para ${EMPRESA.email}.` };
  const resultado = await cancelarPedido(admin, pedido, "cliente");
  // The customer doesn't need Asaas's reason; the team sees it in the logs and refunds by hand if needed.
  if (!resultado.ok) return { ok: false, erro: `Não consegui cancelar automaticamente. Escreva para ${EMPRESA.email} que a gente resolve.` };
  refresh();
  return { ok: true };
}

// "Desistir da compra" on the order's page, once it ships (lib/pedido-status, clientePodeDesistir): records when it was
// asked, so the page and the panel show it, and e-mails the receipt to the customer, as the law asks (Decreto 7.962/2013,
// art. 5, §4), and the request to the team, who send the free return label and refund once the piece is posted back.
export async function desistirDaCompra(id: string): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return { ok: false, erro: "Pedido não encontrado." };
  const admin = createSecretClient();
  if (!admin) return { ok: false, erro: `Não consegui registrar agora. Escreva para ${EMPRESA.email}.` };
  const { data } = await admin.from("pedidos").select("*").eq("id", id).maybeSingle();
  const pedido = data as Pedido | null;
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  if (!clientePodeDesistir(pedido)) return { ok: false, erro: pedido.devolucao_pedida_em ? "A devolução deste pedido já foi pedida." : `Por aqui dá para pedir a devolução do envio até 7 dias depois de receber. Escreva para ${EMPRESA.email}.` };
  const { error } = await admin.from("pedidos").update({ devolucao_pedida_em: new Date().toISOString() }).eq("id", id).is("devolucao_pedida_em", null);
  if (error) {
    console.error("desistirDaCompra failed:", error.message);
    return { ok: false, erro: `Não consegui registrar agora. Tente de novo ou escreva para ${EMPRESA.email}.` };
  }
  depois(() => avisarDesistencia(admin, id));
  refresh();
  return { ok: true };
}
