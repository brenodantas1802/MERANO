import type { SupabaseClient } from "@supabase/supabase-js";
import { EMPRESA, SITE_URL } from "@/lib/empresa";
import { emailLigado, enviarEmail } from "@/lib/email";
import { dataChegada, esperaProducao, formatarDia, temPersonalizada } from "@/lib/entrega";
import { formatPrice } from "@/lib/products";
import { transportadoraDoPedido } from "@/lib/rastreio";
import type { Pedido } from "@/lib/pedidos";

// The customer hears from the site at each step of the order (owners, 2026-12-06: "acompanhamento do pedido... se
// está em preparo, se já foi enviado"), each e-mail with the link to the order's own page, where the same steps show:
// paid, being prepared, shipped (with the tracking code and the carrier's page), delivered, and cancelled by the team.
export type EventoPedido = "pago" | "em_separacao" | "enviado" | "entregue" | "cancelado";

export async function avisarClientePedido(admin: SupabaseClient, id: string, evento: EventoPedido) {
  const foi = await mandarEmailDoPedido(admin, id, evento);
  // Kept on the order (owners, 2026-12-11), so the panel shows who never got an e-mail and can send it again.
  if (emailLigado()) {
    const { error } = await admin.rpc("anotar_email_pedido", { p_id: id, p_evento: evento, p_ok: foi });
    if (error) console.error("anotar_email_pedido failed:", error.message);
  }
  return foi;
}

async function mandarEmailDoPedido(admin: SupabaseClient, id: string, evento: EventoPedido) {
  const { data } = await admin.from("pedidos").select("id, numero, email, cliente, itens, total, frete, rastreio, pagamento, criado_em").eq("id", id).maybeSingle();
  const pedido = data as Pick<Pedido, "id" | "numero" | "email" | "cliente" | "itens" | "total" | "frete" | "rastreio" | "pagamento" | "criado_em"> | null;
  if (!pedido?.email) return false;
  const nome = pedido.cliente?.nome?.split(" ")[0];
  const ola = nome ? `Olá, ${nome}!` : "Olá!";
  const pecas = pedido.itens.map((item) => `${item.quantidade}× ${item.nome} (${item.tamanho})`).join(", ");
  const pagina = { texto: "Acompanhar o pedido", link: `${SITE_URL}/pedido/${pedido.id}` };
  const base = { para: pedido.email, botao: pagina };

  if (evento === "pago") {
    const pagoEm = new Date(pedido.pagamento?.pago_em ?? pedido.criado_em);
    const tipo = { personalizada: temPersonalizada(pedido.itens) };
    const chegada = dataChegada(pedido.frete?.prazoMax, pagoEm, tipo);
    return enviarEmail({ ...base,
      assunto: `Pedido ${pedido.numero} confirmado`,
      paragrafos: [ola, `Recebemos o pagamento do pedido ${pedido.numero}: ${pecas}, total de ${formatPrice(Number(pedido.total))}.`,
        ...(chegada ? [`Entrega ${esperaProducao(pagoEm, tipo) ? "estimada" : "prevista"} até ${formatarDia(chegada)}.`] : []),
        "A cada etapa (preparo, envio e entrega) você recebe um e-mail. O andamento também fica na página do pedido.",
        `Dúvidas? Chame no WhatsApp ${EMPRESA.whatsapp} ou responda este e-mail.`] });
  }
  if (evento === "em_separacao") {
    return enviarEmail({ ...base,
      assunto: `Pedido ${pedido.numero} em preparo`,
      paragrafos: [ola, `O seu pedido ${pedido.numero} está sendo separado e embalado.`, "Quando ele sair, mandamos o código de rastreio por aqui."] });
  }
  if (evento === "enviado") {
    const transportadora = transportadoraDoPedido(pedido.frete);
    return enviarEmail({ ...base,
      assunto: `Pedido ${pedido.numero} enviado`,
      paragrafos: [ola, `O seu pedido ${pedido.numero} saiu${pedido.frete?.nome ? ` por ${pedido.frete.nome}` : ""}.`,
        ...(pedido.rastreio ? [`Para ver onde ele está (postado, em trânsito, saiu para entrega), copie o código abaixo e cole no site ${transportadora.nome === "Correios" ? "dos Correios" : `da ${transportadora.nome}`}: ${transportadora.link}`] : ["O código de rastreio aparece na página do pedido em breve."])],
      ...(pedido.rastreio ? { destaque: { rotulo: "Código de rastreio", valor: pedido.rastreio } } : {}) });
  }
  if (evento === "entregue") {
    return enviarEmail({ ...base,
      assunto: `Pedido ${pedido.numero} entregue`,
      paragrafos: [ola, `O pedido ${pedido.numero} foi entregue. Esperamos que goste.`, "Se não ficou como esperava, você pode devolver em até 7 dias: pelo botão Desistir da compra, na página do pedido, ou respondendo este e-mail.", `Qualquer dúvida, chame no WhatsApp ${EMPRESA.whatsapp}.`] });
  }
  const estorno = pedido.pagamento?.estorno;
  return enviarEmail({ ...base,
    assunto: `Pedido ${pedido.numero} cancelado`,
    paragrafos: [ola, `O pedido ${pedido.numero} foi cancelado.`,
      estorno ? `O valor de ${formatPrice(estorno.valor)} voltou para onde você pagou (no Pix, para a mesma conta; no cartão, como crédito na fatura).` : "Se houve pagamento, a equipe fala com você sobre a devolução.",
      `Se foi engano ou tiver dúvida, é só responder este e-mail ou chamar no WhatsApp ${EMPRESA.whatsapp}.`] });
}

// The customer asked to give the purchase back on the order's page (app/pedido/[id]/acoes, desistirDaCompra): the
// receipt goes to them right away (Decreto 7.962/2013, art. 5, §4) and the request to the team's inbox.
export async function avisarDesistencia(admin: SupabaseClient, id: string) {
  const { data } = await admin.from("pedidos").select("id, numero, email, cliente, itens, total, devolucao_pedida_em").eq("id", id).maybeSingle();
  const pedido = data as Pick<Pedido, "id" | "numero" | "email" | "cliente" | "itens" | "total" | "devolucao_pedida_em"> | null;
  if (!pedido?.email) return false;
  const quando = new Date(pedido.devolucao_pedida_em ?? Date.now()).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(", ", " às ");
  const nome = pedido.cliente?.nome?.split(" ")[0];
  const pecas = pedido.itens.map((item) => `${item.quantidade}× ${item.nome} (${item.tamanho})`).join(", ");
  const pagina = { texto: "Ver o pedido", link: `${SITE_URL}/pedido/${pedido.id}` };
  await enviarEmail({ para: pedido.email, botao: pagina,
    assunto: `Devolução do pedido ${pedido.numero} recebida`,
    paragrafos: [nome ? `Olá, ${nome}!` : "Olá!", `Recebemos em ${quando} o seu pedido de devolução do pedido ${pedido.numero}: ${pecas}.`,
      "Em até 2 dias úteis mandamos por e-mail o código para postar a peça nos Correios, sem custo para você. A peça precisa voltar como chegou: sem sinais de uso, sem lavagem e com a etiqueta.",
      `Assim que ela for postada, devolvemos tudo o que foi pago (${formatPrice(Number(pedido.total))}, frete incluído), pelo mesmo meio do pagamento.`] });
  return enviarEmail({ para: EMPRESA.email, responderPara: pedido.email, botao: { texto: "Abrir o painel", link: `${SITE_URL}/admin` },
    assunto: `Devolução pedida · ${pedido.numero}`,
    paragrafos: [`${pedido.cliente?.nome ?? pedido.email} pediu a devolução do pedido ${pedido.numero} (${pecas}, ${formatPrice(Number(pedido.total))}) em ${quando}, pela página do pedido.`,
      "Em até 2 dias úteis: gere a etiqueta de devolução e mande o código ao cliente (responda este e-mail). Quando a peça for postada, cancele o pedido no painel para estornar o valor."] });
}
