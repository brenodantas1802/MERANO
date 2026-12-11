// Order statuses and their names, shared by the server (lib/pedidos) and the owners' panel in the browser.
export const STATUS_PEDIDO = { aguardando_pagamento: "Aguardando pagamento", pago: "Pago", em_separacao: "Em preparo", enviado: "Enviado", entregue: "Entregue", cancelado: "Cancelado" } as const;
export type StatusPedido = keyof typeof STATUS_PEDIDO;

// Cancelling (owners, 2026-11-25). The customer can cancel on their own, with the money back automatically, for 24 hours
// after the order and while it hasn't been shipped. After that, they talk to the team; and after delivery the law's
// 7-day right of withdrawal (CDC, art. 49) still applies: asked on the order's page (clientePodeDesistir), handled by
// the team from the panel.
export const PRAZO_CANCELAMENTO_HORAS = 24;
const CANCELAVEIS_PELO_CLIENTE: StatusPedido[] = ["aguardando_pagamento", "pago", "em_separacao"];
export function clientePodeCancelar(pedido: { status: StatusPedido; criado_em: string }, agora = Date.now()) {
  return CANCELAVEIS_PELO_CLIENTE.includes(pedido.status) && agora - Date.parse(pedido.criado_em) < PRAZO_CANCELAMENTO_HORAS * 3600e3;
}

// Giving up the purchase after it ships (2026-12-07). The law wants the customer able to do it through the same tool they
// bought with (Decreto 7.962/2013, art. 5, §1), so the order's page has a button for it: from shipping until 7 days after
// receiving (CDC, art. 49). The site doesn't know the exact day it arrived, so it counts from when the team marked it
// delivered (the order's last change) plus a day of margin; asking twice does nothing.
export const DIAS_DESISTENCIA = 7;
export function clientePodeDesistir(pedido: { status: StatusPedido; atualizado_em?: string; devolucao_pedida_em?: string | null }, agora = Date.now()) {
  if (pedido.devolucao_pedida_em) return false;
  if (pedido.status === "enviado") return true;
  return pedido.status === "entregue" && agora - Date.parse(pedido.atualizado_em ?? "") < (DIAS_DESISTENCIA + 1) * 86400e3;
}

// E-mails to the customer (owners, 2026-12-11: "alguns pedidos estão vindo sem e-mail"). Each order keeps the ones the
// site tried to send (column pedidos.emails, written by lib/email-pedido): which step, whether Gmail took it and when.
// Orders paid before the Gmail was connected (2026-12-07) have none. The panel flags a paid order whose current
// step has no e-mail that went, and can send it.
export type EventoEmail = "pago" | "em_separacao" | "enviado" | "entregue" | "cancelado";
export type EmailEnviado = { evento: EventoEmail; ok: boolean; em: string };
const COM_EMAIL: EventoEmail[] = ["pago", "em_separacao", "enviado", "entregue", "cancelado"];
export const emailDoStatus = (status: StatusPedido): EventoEmail | null => (COM_EMAIL as string[]).includes(status) ? status as EventoEmail : null;
// No record can mean two things. Before the Gmail went live (GMAIL_SENHA_APP, 2026-12-07) nothing was ever sent; between
// then and the record starting (this column, 2026-12-11) the e-mail most likely went (no send failed in the logs), so
// those orders are not flagged, to spare the customer a second e-mail.
const GMAIL_DESDE = Date.parse("2026-12-07T05:21:00Z");
const REGISTRO_DESDE = Date.parse("2026-12-11T19:00:00Z");
export function situacaoEmails(pedido: { status: StatusPedido; emails?: EmailEnviado[] | null; criado_em?: string; pagamento?: { pago_em?: string } | null }) {
  const emails = pedido.emails ?? [];
  const evento = emailDoStatus(pedido.status);
  const ultimo = emails.at(-1) ?? null;
  const quando = Date.parse(pedido.pagamento?.pago_em ?? pedido.criado_em ?? "");
  const semRegistro = emails.length === 0 && quando >= GMAIL_DESDE && quando < REGISTRO_DESDE;
  return { evento, ultimo, semRegistro, antesDoGmail: quando < GMAIL_DESDE, faltando: evento !== null && !semRegistro && !emails.some((email) => email.evento === evento && email.ok) };
}
