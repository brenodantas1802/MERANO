"use client";

import { createContext, useActionState, useContext, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Copy, Download, Package, Search } from "lucide-react";
import { STATUS_PEDIDO, situacaoEmails, type StatusPedido } from "@/lib/pedido-status";
import type { Pedido } from "@/lib/pedidos";
import { formatPrice, getProduct, TAMANHOS_LOJA, TAMANHOS_PERSONALIZADA } from "@/lib/products";
import { dataChegada, dataPostagem, formatarDia, temPersonalizada } from "@/lib/entrega";
import { ABERTURA_VENDA } from "@/lib/financeiro";
import { cancelarPedidoEquipe, editarPedido, excluirPedido, mudarStatusPedido, reenviarEmailPedido, salvarRastreio, type Resposta } from "./pedidos-acoes";

// The real orders, newest first, saved the moment the customer finishes the checkout: filter, search, see them one by
// one or by customer, change the status, add the tracking code, fix the data, cancel with the refund (owners, 2026-11-25).
const FILTROS: { id: string; nome: string; status: StatusPedido[] }[] = [
  { id: "todos", nome: "Todos", status: [] },
  { id: "aguardando", nome: "Aguardando pagamento", status: ["aguardando_pagamento"] },
  { id: "despachar", nome: "Para despachar", status: ["pago", "em_separacao"] },
  { id: "enviados", nome: "Enviados", status: ["enviado"] },
  { id: "entregues", nome: "Entregues", status: ["entregue"] },
  { id: "cancelados", nome: "Cancelados", status: ["cancelado"] },
];

const COR: Record<StatusPedido, string> = {
  aguardando_pagamento: "bg-[var(--areia)] text-[var(--ink)]",
  pago: "bg-[var(--vinho)] text-[var(--creme)]",
  em_separacao: "bg-[var(--vinho)]/80 text-[var(--creme)]",
  enviado: "bg-[#1f6e4a] text-white",
  entregue: "bg-[var(--ganho)]/15 text-[var(--ganho)]",
  cancelado: "bg-[var(--line)] text-[var(--muted)] line-through",
};

const PAGOS: StatusPedido[] = ["pago", "em_separacao", "enviado", "entregue"];
const SP = "America/Sao_Paulo";
const data = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: SP }).replace(", ", " às ");
const soDigitos = (valor: string) => valor.replace(/\D/g, "");

const cpfBonito = (cpf: string) => soDigitos(cpf).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
const celularBonito = (celular: string) => soDigitos(celular).replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
const cepBonito = (cep: string) => soDigitos(cep).replace(/^(\d{5})(\d{3})$/, "$1-$2");

// Orders made before the open sale (1/12, the same date the Financeiro uses) are the pre-sale's (owners, 2026-11-30:
// "só pra eu me organizar"). They get a "Pré-venda" tag, with the buyer's name and group on the closed pre-sale list
// when the account e-mail or the WhatsApp is on it ("Felipe Brasil · Amigos"). Built in page.tsx; keys are lowercase
// e-mails and numbers with the country code.
export type ListaPreVenda = Record<string, string>;
const daPreVenda = (pedido: Pedido) => Date.parse(pedido.criado_em) < ABERTURA_VENDA.getTime();
const ListaContexto = createContext<ListaPreVenda>({});
function nomeNaLista(lista: ListaPreVenda, pedido: Pedido) {
  const celular = soDigitos(pedido.cliente.celular);
  return lista[pedido.email.toLowerCase()] ?? lista[celular.length >= 12 && celular.startsWith("55") ? celular : `55${celular}`] ?? null;
}
const rotuloPreVenda = (lista: ListaPreVenda, pedido: Pedido) => {
  if (!daPreVenda(pedido)) return null;
  const nome = nomeNaLista(lista, pedido);
  return nome ? `Pré-venda · ${nome}` : "Pré-venda";
};
function SeloPreVenda({ pedido }: { pedido: Pedido }) {
  const rotulo = rotuloPreVenda(useContext(ListaContexto), pedido);
  return rotulo ? <span className="rounded-full bg-[var(--vinho)] px-2.5 py-1 text-[10px] uppercase tracking-[.1em] text-[var(--creme)]">{rotulo}</span> : null;
}
const reais = (valor: unknown) => Number(valor ?? 0).toFixed(2).replace(".", ",");
const NOMES_PROVEDOR: Record<string, string> = { asaas: "Asaas" };
const provedorDo = (pedido: Pedido) => NOMES_PROVEDOR[pedido.pagamento?.provedor ?? ""] ?? "on-line";
const formaPagamento = (pedido: Pedido) => pedido.metodo === "whatsapp" ? "WhatsApp" : `${pedido.metodo === "pix" ? "Pix" : "Cartão"} (${provedorDo(pedido)})`;
const diaCurto = (dia: string) => dia.slice(0, 10).split("-").reverse().slice(0, 2).join("/");
const BANDEIRAS: Record<string, string> = { VISA: "Visa", MASTERCARD: "Mastercard", ELO: "Elo", AMEX: "Amex", HIPERCARD: "Hipercard", DINERS: "Diners", DISCOVER: "Discover" };

// How the customer paid, said plainly (owners, 2026-11-26): Pix lands in the Asaas balance at once; a card is approved
// at once but Asaas credits it about 32 days later (each instalment a month apart), so it isn't in the statement yet.
function comoPagou(pedido: Pedido) {
  const pagamento = pedido.pagamento ?? {};
  const pix = (pagamento.metodo ?? pedido.metodo) === "pix";
  if (pedido.metodo === "whatsapp") return "Pagamento combinado no WhatsApp";
  if (pedido.status === "aguardando_pagamento") return `Escolheu ${pix ? "Pix" : "cartão"} · ainda não pagou`;
  const detalhes = pagamento.detalhes;
  const recebido = detalhes?.recebido || pagamento.status === "RECEIVED" || pagamento.status === "RECEIVED_IN_CASH";
  const liquido = detalhes?.liquido ? ` · ${formatPrice(detalhes.liquido)} líquido` : "";
  if (pix) return `Pagou no Pix${liquido} · ${recebido ? "já está no saldo do Asaas" : "confirmando"}`;
  const cartao = detalhes?.bandeira ? ` ${BANDEIRAS[detalhes.bandeira] ?? detalhes.bandeira}${detalhes.final ? ` •••• ${detalhes.final}` : ""}` : "";
  const parcelas = detalhes ? (detalhes.parcelas > 1 ? ` em ${detalhes.parcelas}x` : " à vista") : "";
  const quando = recebido ? "já está no saldo do Asaas"
    : `aprovado; o Asaas libera o dinheiro ${detalhes?.credito ? `em ${diaCurto(detalhes.credito)}` : "cerca de 32 dias depois"}${detalhes?.credito_final ? ` (a última parcela em ${diaCurto(detalhes.credito_final)})` : ""}`;
  return `Pagou no cartão${cartao}${parcelas}${liquido} · ${quando}`;
}
const pecasDo = (pedido: Pedido) => pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);
const botao = "sans press inline-flex h-10 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--paper)] px-4 text-[11px] uppercase tracking-[.12em] hover:bg-[var(--realce)]";
const campo = "mt-1 block h-11 w-full rounded-[10px] border border-[var(--line)] bg-[var(--campo)] px-3 text-sm normal-case tracking-normal text-[var(--ink)] outline-none focus:border-[var(--vinho)]";
const rotulo = "sans block text-[11px] uppercase tracking-[.12em] text-[var(--muted)]";

function dadosDeEnvio(pedido: Pedido) {
  const e = pedido.endereco;
  return [pedido.cliente.nome, `CPF ${cpfBonito(pedido.cliente.cpf)}`, `${e.rua}, ${e.numero}${e.complemento ? ` — ${e.complemento}` : ""}`, `${e.bairro} — ${e.cidade}/${e.uf}`, `CEP ${cepBonito(e.cep)}`, `Celular ${celularBonito(pedido.cliente.celular)}`].join("\n");
}

function baixarCsv(pedidos: Pedido[], listaPreVenda: ListaPreVenda) {
  const celula = (valor: unknown) => `"${String(valor ?? "").replace(/"/g, '""')}"`;
  const linhas = [["Pedido", "Data", "Status", "Cliente", "E-mail", "Celular", "CPF", "Peças", "Subtotal", "Cupom", "Desconto cupom", "Desconto Pix", "Frete", "Valor frete", "Total", "Pagamento", "CEP", "Endereço", "Cidade", "UF", "Rastreio", "Pré-venda"]];
  for (const p of pedidos) linhas.push([p.numero, data(p.criado_em), STATUS_PEDIDO[p.status], p.cliente.nome, p.email, celularBonito(p.cliente.celular), cpfBonito(p.cliente.cpf),
    p.itens.map((item) => `${item.quantidade}x ${item.nome} ${item.tamanho}${item.cor ? ` ${item.cor}` : ""}`).join(" + "), reais(p.subtotal), p.cupom ?? "", reais(p.desconto_cupom), reais(p.desconto_pix),
    p.frete?.nome ?? "", reais(p.frete?.preco), reais(p.total), formaPagamento(p), cepBonito(p.endereco.cep), `${p.endereco.rua}, ${p.endereco.numero} ${p.endereco.complemento} — ${p.endereco.bairro}`, p.endereco.cidade, p.endereco.uf, p.rastreio ?? "", rotuloPreVenda(listaPreVenda, p)?.replace(/^Pré-venda( · )?/, "Sim$1") ?? ""]);
  // BOM + semicolons: opens straight in Excel in Portuguese.
  const csv = "﻿" + linhas.map((linha) => linha.map(celula).join(";")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `pedidos-meranno-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

// What the customer was promised (lib/entrega), counted from the payment: the team posts by the first date. With a
// personalized shirt the order waits for Remix to make it, so both dates are later.
function Prazos({ pedido }: { pedido: Pedido }) {
  const pagoEm = new Date(pedido.pagamento?.pago_em ?? pedido.criado_em);
  const tipo = { personalizada: temPersonalizada(pedido.itens) };
  const chegada = dataChegada(pedido.frete?.prazoMax, pagoEm, tipo);
  return <p className="font-medium text-[var(--vinho)]">Postar até {formatarDia(dataPostagem(pagoEm, tipo))}{chegada ? ` · chega até ${formatarDia(chegada)}` : ""}</p>;
}

function Copiar({ texto, nome }: { texto: string; nome: string }) {
  const [feito, setFeito] = useState(false);
  return <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(texto); setFeito(true); setTimeout(() => setFeito(false), 1800); } catch { /* text stays visible */ } }}
    className={botao}>{feito ? <><Check size={13} /> Copiado</> : <><Copy size={13} /> {nome}</>}</button>;
}

// The order's customer and delivery data and the size of each piece, editable (pedidos-acoes editarPedido).
function EditarPedido({ pedido, fechar }: { pedido: Pedido; fechar: (resposta: Resposta) => void }) {
  const [resposta, salvar, salvando] = useActionState(async (anterior: Resposta, form: FormData) => {
    const resultado = await editarPedido(pedido.id, anterior, form);
    if (resultado?.tipo === "ok") fechar(resultado);
    return resultado;
  }, null);
  const c = pedido.cliente;
  const e = pedido.endereco;
  // The sizes on sale, plus the one already in the order: GG left the shop on 2026-12-05, and an order placed in GG must
  // not turn into a P just because the list no longer has it.
  const tamanhos = (item: Pedido["itens"][number]) => {
    const lista: string[] = item.criacaoId ? [...TAMANHOS_PERSONALIZADA] : (item.productId ? getProduct(item.productId)?.fits : undefined) ?? [...TAMANHOS_LOJA];
    return lista.includes(item.tamanho) ? lista : [...lista, item.tamanho];
  };
  return <form action={salvar} className="sans mt-2 grid gap-3 rounded-[18px] bg-[var(--cartao)] p-4 md:grid-cols-6">
    <label className={`${rotulo} md:col-span-3`}>Nome<input name="nome" defaultValue={c.nome} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-3`}>E-mail<input name="email" type="email" defaultValue={pedido.email} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>Celular<input name="celular" inputMode="tel" defaultValue={celularBonito(c.celular)} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>CPF<input name="cpf" inputMode="numeric" defaultValue={cpfBonito(c.cpf)} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>CEP<input name="cep" inputMode="numeric" defaultValue={cepBonito(e.cep)} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-4`}>Rua<input name="rua" defaultValue={e.rua} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>Número<input name="numero" defaultValue={e.numero} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>Complemento<input name="complemento" defaultValue={e.complemento} className={campo} /></label>
    <label className={`${rotulo} md:col-span-2`}>Bairro<input name="bairro" defaultValue={e.bairro} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-1`}>Cidade<input name="cidade" defaultValue={e.cidade} required className={campo} /></label>
    <label className={`${rotulo} md:col-span-1`}>UF<input name="uf" defaultValue={e.uf} maxLength={2} required className={`${campo} uppercase`} /></label>
    {pedido.itens.map((item, indice) => <label key={indice} className={`${rotulo} md:col-span-3`}>Tamanho · {item.quantidade}× {item.nome}
      <select name={`tamanho_${indice}`} defaultValue={item.tamanho} className={campo}>{tamanhos(item).map((tamanho) => <option key={tamanho}>{tamanho}</option>)}</select>
    </label>)}
    <div className="flex flex-wrap items-center gap-2 md:col-span-6">
      <button type="button" onClick={() => fechar(null)} className={botao}>Cancelar edição</button>
      <button type="submit" disabled={salvando} className="press h-10 rounded-full bg-[var(--vinho)] px-5 text-[11px] uppercase tracking-[.12em] text-[var(--creme)] disabled:opacity-60">{salvando ? "Salvando…" : "Salvar dados"}</button>
      {resposta?.tipo === "erro" && <p role="alert" className="text-sm text-[var(--vinho)]">{resposta.texto}</p>}
    </div>
  </form>;
}

// Cancel, with a second tap that says what happens to the money.
// A cancelled order can be deleted for good, after a confirmation (owners, 2026-11-26), or simply left in the list.
function Excluir({ pedido, agir, salvando }: { pedido: Pedido; agir: (acao: () => Promise<Resposta>) => void; salvando: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  if (!confirmando) return <button type="button" onClick={() => setConfirmando(true)} className={`${botao} text-[var(--vinho)]`}>Excluir pedido</button>;
  return <div className="rounded-[16px] border border-[var(--vinho)]/40 bg-[var(--vinho)]/[.05] p-4 text-sm">
    <p><b className="font-medium">Excluir o pedido {pedido.numero} para sempre?</b> Ele some do painel e da página do cliente. Não dá para desfazer.{pedido.pagamento?.estorno ? " O estorno continua registrado no Asaas." : ""}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={() => setConfirmando(false)} className={botao}>Voltar</button>
      <button type="button" disabled={salvando} onClick={() => { setConfirmando(false); agir(() => excluirPedido(pedido.id)); }} className="press h-10 rounded-full bg-[var(--vinho)] px-5 text-[11px] uppercase tracking-[.12em] text-[var(--creme)]">Sim, excluir</button>
    </div>
  </div>;
}

function Cancelar({ pedido, agir, salvando }: { pedido: Pedido; agir: (acao: () => Promise<Resposta>) => void; salvando: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  const pago = PAGOS.includes(pedido.status);
  const estornaSozinho = pago && pedido.pagamento?.provedor === "asaas";
  if (pedido.status === "cancelado") return <Excluir pedido={pedido} agir={agir} salvando={salvando} />;
  if (!confirmando) return <button type="button" onClick={() => setConfirmando(true)} className={`${botao} text-[var(--vinho)]`}>{estornaSozinho ? "Cancelar e estornar" : "Cancelar pedido"}</button>;
  return <div className="rounded-[16px] border border-[var(--vinho)]/40 bg-[var(--vinho)]/[.05] p-4 text-sm">
    <p><b className="font-medium">Cancelar o pedido {pedido.numero}?</b> {estornaSozinho ? `Os ${formatPrice(Number(pedido.total))} voltam agora pelo Asaas para onde o cliente pagou (Pix: precisa ter saldo no Asaas; cartão: crédito na fatura).` : pago ? "O pagamento não foi pelo Asaas: o estorno é com vocês." : "Ele ainda não foi pago: só sai da lista."} Não dá para desfazer.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" onClick={() => setConfirmando(false)} className={botao}>Voltar</button>
      <button type="button" disabled={salvando} onClick={() => { setConfirmando(false); agir(() => cancelarPedidoEquipe(pedido.id)); }} className="press h-10 rounded-full bg-[var(--vinho)] px-5 text-[11px] uppercase tracking-[.12em] text-[var(--creme)]">{estornaSozinho ? "Sim, cancelar e estornar" : "Sim, cancelar"}</button>
    </div>
  </div>;
}

// Which e-mails the customer got (owners, 2026-12-11: some orders had none) and a button to send the current step's.
function EmailsDoPedido({ pedido, agir, salvando }: { pedido: Pedido; agir: (acao: () => Promise<Resposta>) => void; salvando: boolean }) {
  const { evento, ultimo, faltando, semRegistro, antesDoGmail } = situacaoEmails(pedido);
  if (!evento) return null;
  return <div className="pt-2 text-xs">
    {ultimo ? <p className={ultimo.ok ? "text-[var(--muted)]" : "text-[var(--vinho)]"}>Último e-mail: {STATUS_PEDIDO[ultimo.evento]} · {ultimo.ok ? "enviado" : "o Gmail recusou"} em {data(ultimo.em)}</p>
      : semRegistro ? <p className="text-[var(--muted)]">E-mail de confirmação provavelmente enviado (de antes do registro de e-mails, em 11/12).</p>
      : <p className="text-[var(--vinho)]">{antesDoGmail ? "Nenhum e-mail enviado a este cliente (pago antes de o Gmail do site ser ligado, em 7/12)." : "Nenhum e-mail registrado para este cliente."}</p>}
    {faltando && <p className="text-[var(--vinho)]">O e-mail de “{STATUS_PEDIDO[evento]}” não chegou a sair.</p>}
    <button type="button" disabled={salvando} onClick={() => agir(() => reenviarEmailPedido(pedido.id))} className={`${botao} mt-2`}>{faltando ? `Mandar e-mail de “${STATUS_PEDIDO[evento]}”` : "Reenviar e-mail"}</button>
  </div>;
}

function Linha({ pedido, comCliente = true }: { pedido: Pedido; comCliente?: boolean }) {
  const [salvando, startTransition] = useTransition();
  const [resposta, setResposta] = useState<Resposta>(null);
  const [rastreio, setRastreio] = useState(pedido.rastreio ?? "");
  const [editando, setEditando] = useState(false);
  const celular = soDigitos(pedido.cliente.celular);
  const pecas = pecasDo(pedido);
  const agir = (acao: () => Promise<Resposta>) => startTransition(async () => setResposta(await acao()));
  const estorno = pedido.pagamento?.estorno;

  return <details className={`group rounded-[20px] bg-[var(--paper)] px-4 shadow-[0_10px_30px_-24px_rgba(20,17,16,.5)] md:px-6 ${salvando ? "opacity-60" : ""}`}>
    <summary className="flex cursor-pointer list-none flex-col gap-1.5 py-4 [&::-webkit-details-marker]:hidden">
      <span className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 truncate text-[17px]">{comCliente ? pedido.cliente.nome : `${pecas} ${pecas === 1 ? "peça" : "peças"} · ${formaPagamento(pedido)}`}</span>
        <span className="sans shrink-0 text-[15px] tabular-nums">{formatPrice(Number(pedido.total))}</span>
      </span>
      <span className="sans flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
        <span className="font-semibold tracking-[.06em] text-[var(--ink)]">{pedido.numero}</span>
        <span>Feito em {data(pedido.criado_em)}{comCliente ? ` · ${pecas} ${pecas === 1 ? "peça" : "peças"} · ${pedido.metodo === "pix" ? "Pix" : pedido.metodo === "cartao" ? `Cartão${(pedido.pagamento?.detalhes?.parcelas ?? 1) > 1 ? ` ${pedido.pagamento?.detalhes?.parcelas}x` : ""}` : "WhatsApp"}` : ""}</span>
        <span className={`rounded-full px-2.5 py-1 text-[10px] uppercase tracking-[.1em] ${COR[pedido.status]}`}>{STATUS_PEDIDO[pedido.status]}</span>
        <SeloPreVenda pedido={pedido} />
        {pedido.devolucao_pedida_em && pedido.status !== "cancelado" && <span className="rounded-full bg-[var(--vinho)] px-2.5 py-1 text-[10px] uppercase tracking-[.1em] text-[var(--creme)]">Devolução pedida</span>}
        {situacaoEmails(pedido).faltando && <span className="rounded-full border border-[var(--vinho)] px-2.5 py-1 text-[10px] uppercase tracking-[.1em] text-[var(--vinho)]">Sem e-mail</span>}
      </span>
    </summary>
    <div className="grid gap-6 pb-6 pt-1 md:grid-cols-3">
      <div className="sans space-y-1 text-sm">
        <p className="mb-2 text-[11px] uppercase tracking-[.14em] text-[var(--muted)]">Peças</p>
        {pedido.itens.map((item, indice) => <p key={indice}>{item.quantidade}× {item.nome} · <b>{item.tamanho}</b>{item.cor ? ` · ${item.cor}` : ""}{item.criacaoId ? " · personalizada" : ""} · {formatPrice(Number(item.preco))}{item.criacaoId && pedido.direitos?.includes(item.criacaoId) ? <strong className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-amber-900">Possível direitos autorais</strong> : null}</p>)}
        <p className="pt-3 text-[var(--muted)]">Subtotal {formatPrice(Number(pedido.subtotal))}{pedido.cupom ? ` · cupom ${pedido.cupom} −${formatPrice(Number(pedido.desconto_cupom))}` : ""}{Number(pedido.desconto_pix) > 0 ? ` · Pix −${formatPrice(Number(pedido.desconto_pix))}` : ""} · {pedido.frete?.nome} {formatPrice(Number(pedido.frete?.preco ?? 0))}</p>
        <p className="text-[var(--ink)]">{comoPagou(pedido)}</p>
        {["pago", "em_separacao"].includes(pedido.status) && <Prazos pedido={pedido} />}
        {pedido.devolucao_pedida_em && pedido.status !== "cancelado" && <p className="pt-2 text-[var(--vinho)]">Devolução pedida pelo cliente em {data(pedido.devolucao_pedida_em)}. Em até 2 dias úteis, mande o código de postagem de volta (sem custo para ele); quando a peça for postada, cancele o pedido para estornar tudo, frete incluído.</p>}
        {pedido.status === "cancelado" && <p className="pt-2 text-[var(--vinho)]">Cancelado{pedido.pagamento?.cancelado_em ? ` em ${data(pedido.pagamento.cancelado_em)}` : ""}{pedido.pagamento?.cancelado_por ? ` por ${pedido.pagamento.cancelado_por === "cliente" ? "o cliente" : pedido.pagamento.cancelado_por}` : ""}{estorno ? ` · estorno de ${formatPrice(estorno.valor)} pelo Asaas` : ""}.</p>}
      </div>
      <div className="sans space-y-1 text-sm">
        <p className="mb-2 text-[11px] uppercase tracking-[.14em] text-[var(--muted)]">Cliente e entrega</p>
        <p className="whitespace-pre-line">{dadosDeEnvio(pedido)}</p>
        <p><a className="underline underline-offset-4" href={`mailto:${pedido.email}`}>{pedido.email}</a></p>
        <EmailsDoPedido pedido={pedido} agir={agir} salvando={salvando} />
        <div className="flex flex-wrap gap-2 pt-3">
          <Copiar texto={dadosDeEnvio(pedido)} nome="Copiar envio" />
          {celular && <a href={`https://wa.me/55${celular}?text=${encodeURIComponent(`Olá, ${pedido.cliente.nome.split(" ")[0]}! Aqui é da Meranno, sobre o pedido ${pedido.numero}.`)}`} target="_blank" rel="noopener noreferrer" className="sans press inline-flex h-10 items-center rounded-full bg-[#1f9e55] px-4 text-[11px] uppercase tracking-[.12em] text-white">WhatsApp</a>}
          {!editando && <button type="button" onClick={() => { setResposta(null); setEditando(true); }} className={botao}>Editar dados</button>}
        </div>
      </div>
      <div className="sans space-y-4 text-sm">
        <label className={rotulo}>Status
          <select value={pedido.status} disabled={salvando} onChange={(event) => agir(() => mudarStatusPedido(pedido.id, event.target.value))} className={campo}>
            {Object.entries(STATUS_PEDIDO).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </label>
        <form onSubmit={(event) => { event.preventDefault(); agir(() => salvarRastreio(pedido.id, rastreio)); }} className="block">
          <label className={rotulo} htmlFor={`rastreio-${pedido.id}`}>Código de rastreio</label>
          <div className="mt-1 flex gap-2">
            <input id={`rastreio-${pedido.id}`} value={rastreio} onChange={(event) => setRastreio(event.target.value)} placeholder="AA123456789BR" className={`${campo} mt-0 min-w-0 flex-1 uppercase`} />
            <button type="submit" disabled={salvando} className="press h-11 shrink-0 rounded-full bg-[var(--vinho)] px-4 text-[11px] uppercase tracking-[.12em] text-[var(--creme)]">Salvar</button>
          </div>
        </form>
        <Cancelar pedido={pedido} agir={agir} salvando={salvando} />
        {resposta && <p role="status" className={resposta.tipo === "erro" ? "text-[var(--vinho)]" : "text-[var(--ganho)]"}>{resposta.texto}</p>}
        <Link href={`/pedido/${pedido.id}`} target="_blank" className="inline-block text-[12px] uppercase tracking-[.12em] text-[var(--muted)] underline underline-offset-4">Página do cliente</Link>
      </div>
    </div>
    {editando && <div className="pb-6"><EditarPedido pedido={pedido} fechar={(resultado) => { setEditando(false); if (resultado) setResposta(resultado); }} /></div>}
  </details>;
}

// One customer (same e-mail): who they are, what they bought, and each of their orders.
function Cliente({ pedidos }: { pedidos: Pedido[] }) {
  const [primeiro] = pedidos;
  const pagos = pedidos.filter((pedido) => PAGOS.includes(pedido.status));
  const gasto = pagos.reduce((soma, pedido) => soma + Number(pedido.total), 0);
  const pecas = pagos.reduce((soma, pedido) => soma + pecasDo(pedido), 0);
  return <div className="rounded-[24px] bg-[var(--paper)] p-4 shadow-[0_10px_30px_-24px_rgba(20,17,16,.5)] md:p-6">
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <p className="text-xl">{primeiro.cliente.nome}</p>
      <p className="sans text-sm tabular-nums">{formatPrice(gasto)} <span className="text-[var(--muted)]">em {pecas} {pecas === 1 ? "peça paga" : "peças pagas"}</span></p>
    </div>
    <p className="sans mt-1 text-xs text-[var(--muted)]">{primeiro.email} · {celularBonito(primeiro.cliente.celular)} · CPF {cpfBonito(primeiro.cliente.cpf)} · {primeiro.endereco.cidade}/{primeiro.endereco.uf} · {pedidos.length} {pedidos.length === 1 ? "pedido" : "pedidos"}</p>
    <div className="mt-3 space-y-2 rounded-[18px] bg-[var(--cartao)] p-2">{pedidos.map((pedido) => <Linha key={pedido.id} pedido={pedido} comCliente={false} />)}</div>
  </div>;
}

export function PedidosAdmin({ pedidos, listaPreVenda = {} }: { pedidos: Pedido[] | null; listaPreVenda?: ListaPreVenda }) {
  const [filtro, setFiltro] = useState("todos");
  const [soPreVenda, setSoPreVenda] = useState(false);
  const [semEmail, setSemEmail] = useState(false);
  const [busca, setBusca] = useState("");
  const [porCliente, setPorCliente] = useState(false);
  const lista = useMemo(() => {
    if (!pedidos) return [];
    const status = FILTROS.find((item) => item.id === filtro)?.status ?? [];
    const termo = busca.trim().toLowerCase();
    const digitos = soDigitos(termo);
    return pedidos.filter((pedido) => (!status.length || status.includes(pedido.status)) && (!soPreVenda || daPreVenda(pedido)) && (!semEmail || situacaoEmails(pedido).faltando)
      && (!termo || [pedido.numero, pedido.cliente.nome, pedido.email, nomeNaLista(listaPreVenda, pedido) ?? ""].some((campo) => campo.toLowerCase().includes(termo)) || (digitos.length >= 4 && [pedido.cliente.celular, pedido.cliente.cpf].some((campo) => soDigitos(campo).includes(digitos)))));
  }, [pedidos, filtro, soPreVenda, semEmail, busca, listaPreVenda]);
  // Customers by e-mail, the one with the latest order first (the list is newest first already).
  const clientes = useMemo(() => {
    const grupos = new Map<string, Pedido[]>();
    for (const pedido of lista) grupos.set(pedido.email, [...(grupos.get(pedido.email) ?? []), pedido]);
    return [...grupos.values()];
  }, [lista]);

  if (pedidos === null) return <section><h2 className="display text-6xl">Pedidos.</h2><p className="sans mt-8 max-w-2xl text-sm text-[var(--muted)]">Para ver os pedidos aqui, cadastre a variável <code>SUPABASE_SECRET_KEY</code> na Vercel.</p></section>;

  const contar = (status: StatusPedido[]) => pedidos.filter((pedido) => status.includes(pedido.status)).length;
  const recebido = pedidos.filter((pedido) => PAGOS.includes(pedido.status)).reduce((soma, pedido) => soma + Number(pedido.total), 0);
  const pecasPagas = pedidos.filter((pedido) => PAGOS.includes(pedido.status)).reduce((soma, pedido) => soma + pecasDo(pedido), 0);
  const chip = (ativo: boolean) => `sans press h-10 rounded-full px-4 text-[11px] uppercase tracking-[.12em] ${ativo ? "bg-[var(--ink)] text-[var(--paper)]" : "bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)]"}`;

  return <section>
    <p className="sans mb-4 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Operação</p>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h2 className="display text-7xl">Pedidos.</h2>
      <span className="sans flex items-center gap-2 text-[11px] uppercase tracking-[.14em] text-[var(--muted)]"><Package size={15} /> {contar(["pago", "em_separacao"])} para despachar · {contar(["aguardando_pagamento"])} aguardando pagamento</span>
    </div>
    <p className="sans mt-4 text-sm text-[var(--muted)]">Cada pedido aparece aqui assim que o cliente termina a compra. Pagos até agora: <b className="text-[var(--ink)]">{formatPrice(recebido)}</b> · {pecasPagas} {pecasPagas === 1 ? "peça" : "peças"}. O cliente pode cancelar sozinho, com o dinheiro de volta, nas primeiras 24 horas e antes do envio; depois disso, use “Cancelar e estornar” aqui.</p>

    <div className="mt-6 flex flex-wrap gap-2">
      {FILTROS.map((item) => <button key={item.id} type="button" onClick={() => setFiltro(item.id)} className={chip(filtro === item.id)}>{item.nome}{item.status.length ? ` · ${contar(item.status)}` : ` · ${pedidos.length}`}</button>)}
      <button type="button" onClick={() => setSoPreVenda((ligado) => !ligado)} aria-pressed={soPreVenda} className={chip(soPreVenda)}>Pré-venda · {pedidos.filter(daPreVenda).length}</button>
      <button type="button" onClick={() => setSemEmail((ligado) => !ligado)} aria-pressed={semEmail} className={chip(semEmail)}>Sem e-mail · {pedidos.filter((pedido) => situacaoEmails(pedido).faltando).length}</button>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <div className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full bg-[var(--paper)] px-4 max-md:basis-full">
        <Search size={15} className="shrink-0 text-[var(--muted)]" />
        <input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar por pedido, nome, e-mail, celular ou CPF" className="sans min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </div>
      <div className="flex rounded-full bg-[var(--paper)] p-1">
        <button type="button" onClick={() => setPorCliente(false)} className={`sans h-9 rounded-full px-4 text-[11px] uppercase tracking-[.12em] ${porCliente ? "text-[var(--muted)]" : "bg-[var(--ink)] text-[var(--paper)]"}`}>Por pedido</button>
        <button type="button" onClick={() => setPorCliente(true)} className={`sans h-9 rounded-full px-4 text-[11px] uppercase tracking-[.12em] ${porCliente ? "bg-[var(--ink)] text-[var(--paper)]" : "text-[var(--muted)]"}`}>Por cliente</button>
      </div>
      <button type="button" onClick={() => baixarCsv(lista, listaPreVenda)} disabled={!lista.length} className={`${botao} disabled:opacity-40`}><Download size={13} /> Planilha</button>
    </div>
    {lista.length === 0 ? <p className="sans mt-8 text-sm text-[var(--muted)]">{pedidos.length ? "Nenhum pedido com esse filtro." : "Nenhum pedido ainda."}</p>
      : <ListaContexto.Provider value={listaPreVenda}>{porCliente ? <div className="mt-5 space-y-3">{clientes.map((grupo) => <Cliente key={grupo[0].email} pedidos={grupo} />)}</div>
        : <div className="mt-5 space-y-2.5">{lista.map((pedido) => <Linha key={pedido.id} pedido={pedido} />)}</div>}</ListaContexto.Provider>}
  </section>;
}
