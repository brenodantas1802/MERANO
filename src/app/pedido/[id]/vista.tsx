import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { NOME_PROVEDOR, pagamentoOnline, type Provedor } from "@/lib/pagamento";
import { mensagemPedido, type Pedido, type StatusPedido } from "@/lib/pedidos";
import { EMPRESA, linkEmail, linkWhatsApp } from "@/lib/empresa";
import { dataChegada, esperaProducao, formatarDia, temPersonalizada } from "@/lib/entrega";
import { cheioPersonalizada, formatPrice, getPrecoCheio, getProduct } from "@/lib/products";
import { usarPrecos } from "@/lib/precos-servidor";
import { PagarAgora } from "./pagar-agora";
import { CancelarPedido } from "./cancelar";
import { DesistirDaCompra } from "./desistir";
import { clientePodeCancelar, clientePodeDesistir, PRAZO_CANCELAMENTO_HORAS } from "@/lib/pedido-status";
import { transportadoraDoPedido } from "@/lib/rastreio";
import { Rastreio } from "./rastreio";

// What the order's page (/pedido/[id]) shows, given the order: its steps, the tracking code once it ships, the
// summary and what the customer can do (pay, write to the brand by e-mail, cancel).
const ETAPAS: StatusPedido[] = ["aguardando_pagamento", "pago", "em_separacao", "enviado", "entregue"];
const ROTULO: Partial<Record<StatusPedido, string>> = { aguardando_pagamento: "Pedido feito", pago: "Pago", em_separacao: "Em preparo", enviado: "Enviado", entregue: "Entregue" };

const TITULO: Record<StatusPedido, [string, string]> = {
  aguardando_pagamento: ["Pedido registrado.", "Falta o pagamento."],
  pago: ["Pagamento confirmado.", "Obrigado."],
  em_separacao: ["Seu pedido", "está em preparo."],
  enviado: ["Seu pedido", "está a caminho."],
  entregue: ["Pedido entregue.", "Aproveite."],
  cancelado: ["Pedido cancelado.", ""],
};

// Orders keep their price for two days ("Pagar agora" opens a fresh payment link until then).
const passouDeDoisDias = (criadoEm: string) => Date.now() - new Date(criadoEm).getTime() > 2 * 86400_000;

export async function PedidoVista({ pedido }: { pedido: Pedido }) {
  const status = pedido.status;
  const [linha1, linha2] = TITULO[status];
  const etapa = ETAPAS.indexOf(status);
  const forma = pedido.metodo === "cartao" ? "cartao" : pedido.metodo === "pix" ? "pix" : pedido.pagamento?.metodo === "cartao" ? "cartao" : "pix";
  // Orders closed by hand (metodo "whatsapp", when online payment is off) are sent by e-mail with the order written.
  const porEmail = status === "aguardando_pagamento" && pedido.metodo === "whatsapp";
  const contato = linkEmail(`Pedido ${pedido.numero}`, porEmail ? mensagemPedido(pedido, forma) : `Olá, Meranno! Tenho uma dúvida sobre o pedido ${pedido.numero}.`);
  // After buying, the customer can also talk to the brand on WhatsApp (owners, 2026-12-07), the order number written.
  const whatsapp = linkWhatsApp(`Olá, Meranno! Tenho uma dúvida sobre o pedido ${pedido.numero}.`);
  const recusado = status === "aguardando_pagamento" && ["rejected", "cancelled"].includes(pedido.pagamento?.status ?? "");
  const emAnalise = status === "aguardando_pagamento" && ["in_process", "pending", "authorized", "AWAITING_RISK_ANALYSIS"].includes(pedido.pagamento?.status ?? "");
  const provedor = NOME_PROVEDOR[pedido.pagamento?.provedor as Provedor] ?? "pagamento";
  // Pre-sale buyers who paid: the owners' thank-you note (2026-11-22), with the discount they really got, if any.
  const comprou = ["pago", "em_separacao"].includes(status);
  // Cancelling on their own, with the money back automatically: 24 hours, before shipping (lib/pedido-status).
  const podeCancelar = clientePodeCancelar(pedido);
  const prazoCancelar = new Date(Date.parse(pedido.criado_em) + PRAZO_CANCELAMENTO_HORAS * 3600e3).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(", ", " às ");
  // After it ships: giving the purchase back within 7 days of receiving it, asked here (lib/pedido-status).
  const podeDesistir = clientePodeDesistir(pedido);
  const devolucaoPedida = pedido.devolucao_pedida_em && status !== "cancelado" ? new Date(pedido.devolucao_pedida_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(", ", " às ") : "";
  const estorno = pedido.pagamento?.estorno;
  const transportadora = transportadoraDoPedido(pedido.frete);
  await usarPrecos();
  // Pre-sale price under the launch price (personalised tees too), plus coupon and Pix discounts.
  const precoCheio = pedido.itens.reduce((total, item) => {
    const produto = item.productId ? getProduct(item.productId) : undefined;
    const cheio = (item.criacaoId ? cheioPersonalizada() : produto ? getPrecoCheio(produto) : null) ?? item.preco;
    return total + Math.max(0, cheio - item.preco) * item.quantidade;
  }, 0);
  const economia = precoCheio + Number(pedido.desconto_cupom ?? 0) + Number(pedido.desconto_pix ?? 0);
  const expirado = passouDeDoisDias(pedido.criado_em);
  const primeiroNome = pedido.cliente?.nome?.split(" ")[0] ?? "";
  // Latest arrival for the shipping they chose, counted from the payment (lib/entrega); longer with a personalized shirt.
  const tipo = { personalizada: temPersonalizada(pedido.itens) };
  const chegada = dataChegada(pedido.frete?.prazoMax, new Date(pedido.pagamento?.pago_em ?? pedido.criado_em), tipo);
  // While the date depends on Remix making the shirts it is said as an estimate (owners, 2026-11-26 and 2026-12-08).
  const estimada = esperaProducao(new Date(pedido.pagamento?.pago_em ?? pedido.criado_em), tipo);

  return <main><SiteHeader /><div className="mx-auto max-w-5xl px-6 pb-24 pt-10 md:px-12">
    {/* On phones the header's own "Voltar para o início" sits just above, so this one is for wider screens. */}
    <Link href="/shop" className="sans mb-10 flex min-h-11 w-fit items-center gap-2 text-[11px] uppercase tracking-[.15em] text-[var(--muted)] max-md:hidden"><ArrowLeft size={14} /> Voltar à loja</Link>
    <p className="sans mb-5 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Pedido {pedido.numero} · {formatPrice(Number(pedido.total))}</p>
    <h1 className="display text-5xl md:text-7xl">{linha1}{linha2 && <><br /><i>{linha2}</i></>}</h1>

    {status !== "cancelado" && <ol className="mt-10 grid grid-cols-5 gap-2" aria-label="Andamento do pedido">
      {ETAPAS.map((nome, indice) => <li key={nome} className="min-w-0">
        <span className={`block h-1 rounded-full ${indice <= etapa ? "bg-[var(--vinho)]" : "bg-[var(--line)]"}`} />
        <span className={`sans mt-2 block text-[10px] uppercase leading-tight tracking-[.1em] md:text-[11px] ${indice === etapa ? "text-[var(--ink)]" : "text-[var(--muted)]"}`}>{ROTULO[nome]}</span>
      </li>)}
    </ol>}

    <div className="mt-10 max-w-2xl text-xl leading-snug md:text-2xl">
      {porEmail && <p>Envie o pedido por e-mail para {EMPRESA.email} e a equipe Meranno responde com {forma === "pix" ? "o Pix" : "o link do cartão"} para você pagar.</p>}
      {status === "aguardando_pagamento" && !porEmail && (recusado
        ? <p>O pagamento não foi aprovado. Você pode tentar de novo, com outro cartão ou com Pix.</p>
        : emAnalise ? <p>O pagamento está em análise no {provedor}. Assim que for aprovado, esta página muda sozinha quando você voltar a ela.</p>
          : <p>{primeiroNome ? `${primeiroNome}, falta` : "Falta"} só o pagamento para garantir as suas peças.</p>)}
      {status === "pago" && <p>Recebemos o pagamento{primeiroNome ? `, ${primeiroNome}` : ""}. Seu pedido está na nossa lista{chegada ? `, com entrega ${estimada ? "estimada" : "prevista"} até ${formatarDia(chegada)}` : ""}.</p>}
      {status === "em_separacao" && <p>As peças estão sendo separadas e embaladas. O código de rastreio aparece aqui, e chega no seu e-mail, quando o pedido sair.</p>}
      {status === "enviado" && <p>O pedido saiu{pedido.frete?.nome ? ` por ${pedido.frete.nome}` : ""}.{pedido.rastreio ? ` Com o código abaixo você vê, no site ${transportadora.nome === "Correios" ? "dos Correios" : `da ${transportadora.nome}`}, onde ele está.` : " O código de rastreio aparece aqui em breve."}</p>}
      {status === "entregue" && !devolucaoPedida && <p>Esperamos que goste. Qualquer coisa, é só escrever para a gente.</p>}
      {devolucaoPedida && <p className="mt-4">Recebemos o seu pedido de devolução em {devolucaoPedida}. Em até 2 dias úteis mandamos por e-mail o código para postar a peça nos Correios, sem custo. Assim que ela for postada, devolvemos tudo o que foi pago, frete incluído.</p>}
      {status === "cancelado" && <p>Este pedido foi cancelado.{estorno ? ` O valor de ${formatPrice(estorno.valor)} voltou para onde você pagou (no cartão, como crédito na fatura).` : ""} Se foi engano, escreva para a gente.</p>}
    </div>

    {comprou && <section className="mt-10 max-w-2xl rounded-[28px] bg-[var(--vinho)] px-7 py-8 text-[var(--creme)] shadow-[0_24px_50px_-30px_rgba(85,30,43,.8)] md:px-9">
      <p className="sans text-[11px] uppercase tracking-[.2em] text-[var(--latao)]">Pedido confirmado</p>
      <p className="display mt-3 text-3xl leading-tight md:text-4xl">Obrigado pela preferência{primeiroNome ? `, ${primeiroNome}` : ""}.</p>
      <p className="mt-4 text-lg leading-snug text-[var(--creme)]/85">{economia > 0 ? <>Você garantiu {formatPrice(economia)} de desconto. </> : null}O andamento do pedido fica nesta página.</p>
      {chegada && <p className="sans mt-6 inline-flex rounded-full border border-[var(--latao)]/60 px-4 py-2 text-[12px] uppercase tracking-[.14em]">{estimada ? "Estimativa de entrega" : "Entrega prevista"}: até {formatarDia(chegada, { semana: false })}</p>}
    </section>}

    {pedido.rastreio && <Rastreio codigo={pedido.rastreio} transportadora={transportadora.nome} link={transportadora.link} />}

    <div className="mt-10 flex flex-wrap gap-3">
      {status === "aguardando_pagamento" && !porEmail && pagamentoOnline() && !expirado && !emAnalise && <PagarAgora id={pedido.id} />}
      <a href={contato} className={`press label inline-flex min-h-12 items-center gap-2 rounded-full px-7 text-[12px] ${porEmail ? "bg-[var(--ink)] text-[var(--paper)]" : "border border-[var(--line)] text-[var(--ink)]"}`}>
        {porEmail ? "Enviar por e-mail" : "Falar por e-mail"} <ArrowRight size={14} />
      </a>
      <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="press label inline-flex min-h-12 items-center gap-2 rounded-full bg-[#1f9e55] px-7 text-[12px] text-white">
        Falar no WhatsApp <ArrowRight size={14} />
      </a>
      {podeCancelar && <CancelarPedido id={pedido.id} pago={status !== "aguardando_pagamento"} prazo={prazoCancelar} />}
      {podeDesistir && <DesistirDaCompra id={pedido.id} />}
    </div>

    <section className="glass mt-14 rounded-[28px] p-6 md:p-8">
      <h2 className="display text-3xl">Resumo</h2>
      <ul className="mt-6 divide-y divide-[var(--line)]">
        {pedido.itens.map((item, indice) => <li key={indice} className="flex items-baseline justify-between gap-4 py-3">
          <span>{item.quantidade}× {item.nome}<span className="sans ml-2 text-[12px] text-[var(--muted)]">{item.tamanho}{item.cor ? ` · ${item.cor}` : ""}</span></span>
          <span className="sans shrink-0 text-sm tabular-nums">{formatPrice(item.preco * item.quantidade)}</span>
        </li>)}
      </ul>
      <dl className="sans mt-4 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
        <div className="flex justify-between"><dt className="text-[var(--muted)]">Subtotal</dt><dd className="tabular-nums">{formatPrice(Number(pedido.subtotal))}</dd></div>
        {Number(pedido.desconto_cupom) > 0 && <div className="flex justify-between"><dt className="text-[var(--muted)]">Cupom {pedido.cupom}</dt><dd className="tabular-nums">−{formatPrice(Number(pedido.desconto_cupom))}</dd></div>}
        {Number(pedido.desconto_pix) > 0 && <div className="flex justify-between"><dt className="text-[var(--muted)]">Desconto Pix</dt><dd className="tabular-nums">−{formatPrice(Number(pedido.desconto_pix))}</dd></div>}
        <div className="flex justify-between"><dt className="text-[var(--muted)]">Frete{pedido.frete?.nome ? ` · ${pedido.frete.nome}` : ""}</dt><dd className="tabular-nums">{formatPrice(Number(pedido.frete?.preco ?? 0))}</dd></div>
        <div className="flex justify-between border-t border-[var(--line)] pt-3 text-base text-[var(--ink)]"><dt>Total</dt><dd className="tabular-nums">{formatPrice(Number(pedido.total))}</dd></div>
      </dl>
      {pedido.endereco && <p className="sans mt-6 flex items-start gap-2 text-[13px] text-[var(--muted)]"><Check size={14} className="mt-0.5 shrink-0" />Entrega em {pedido.endereco.cidade}/{pedido.endereco.uf}, CEP {pedido.endereco.cep}</p>}
    </section>

    <p className="sans mt-8 text-[12px] text-[var(--muted)]">A cada etapa você recebe um e-mail com o link desta página. Com a conta, os pedidos também ficam em <Link href="/meus-pedidos" className="underline underline-offset-2">Meus pedidos</Link>. Dúvidas: WhatsApp <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{EMPRESA.whatsapp}</a> ou e-mail <a href={contato} className="underline underline-offset-2">{EMPRESA.email}</a>.</p>
  </div></main>;
}
