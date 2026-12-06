import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/empresa";
import { enviarEmail } from "@/lib/email";
import { dataChegada, esperaProducao, formatarDia } from "@/lib/entrega";
import { formatPrice } from "@/lib/products";
import { transportadoraDoPedido } from "@/lib/rastreio";
import type { Pedido } from "@/lib/pedidos";

// The customer hears from the site at each step of the order (owners, 2026-12-06: "acompanhamento do pedido... se
// está em preparo, se já foi enviado"), each e-mail with the link to the order's own page, where the same steps show:
// paid, being prepared, shipped (with the tracking code and the carrier's page), delivered, and cancelled by the team.
export type EventoPedido = "pago" | "em_separacao" | "enviado" | "entregue" | "cancelado";

export async function avisarClientePedido(admin: SupabaseClient, id: string, evento: EventoPedido) {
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
    const chegada = dataChegada(pedido.frete?.prazoMax, pagoEm);
    return enviarEmail({ ...base,
      assunto: `Pedido ${pedido.numero} confirmado`,
      paragrafos: [ola, `Recebemos o pagamento do pedido ${pedido.numero}: ${pecas}, total de ${formatPrice(Number(pedido.total))}.`,
        ...(chegada ? [`Entrega ${esperaProducao(pagoEm) ? "estimada" : "prevista"} até ${formatarDia(chegada)}.`] : []),
        "A cada etapa (preparo, envio e entrega) você recebe um e-mail. O andamento também fica na página do pedido."] });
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
      paragrafos: [ola, `O pedido ${pedido.numero} foi entregue. Esperamos que goste.`, "Se precisar de qualquer coisa, inclusive devolver em até 7 dias, é só responder este e-mail ou chamar no WhatsApp."] });
  }
  const estorno = pedido.pagamento?.estorno;
  return enviarEmail({ ...base,
    assunto: `Pedido ${pedido.numero} cancelado`,
    paragrafos: [ola, `O pedido ${pedido.numero} foi cancelado.`,
      estorno ? `O valor de ${formatPrice(estorno.valor)} voltou para onde você pagou (no Pix, para a mesma conta; no cartão, como crédito na fatura).` : "Se houve pagamento, a equipe fala com você sobre a devolução.",
      "Se foi engano ou tiver dúvida, é só responder este e-mail."] });
}
