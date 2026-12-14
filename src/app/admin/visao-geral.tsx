"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Clock, Package, Palette, RotateCcw } from "lucide-react";
import { STATUS_PAGOS, type ConfigFinanceira, type ResumoFinanceiro } from "@/lib/financeiro";
import { STATUS_PEDIDO } from "@/lib/pedido-status";
import type { Pedido } from "@/lib/pedidos";
import type { LimitesAdminDados } from "./limites-admin";
import type { Conta } from "./contas-admin";
import { Anel, GraficoArea, GraficoBarras, GraficoColunas, type Ponto } from "./graficos";

// The panel's first screen (owners, 2026-12-07): the money at a glance, what needs someone now, how sales go day by
// day, what sells, and today's use of the site. Everything is worked out here from what page.tsx already loads.

export type Vista = "visao" | "pedidos" | "estoque" | "financeiro" | "estampas" | "clientes" | "cupons" | "precos" | "limites" | "senhas" | "visual";

const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: valor % 1 ? 2 : 0 });
const reaisCurto = (valor: number) => valor >= 1000 ? `R$ ${(valor / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(valor)}`;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const diaSP = (data: Date) => data.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
const rotuloDia = (dia: string) => { const [, mes, d] = dia.split("-").map(Number); return `${d} ${MESES[mes - 1]}`; };
const receitaDe = (pedido: Pedido) => Number(pedido.subtotal) - Number(pedido.desconto_cupom) - Number(pedido.desconto_pix);
const pecasDe = (pedido: Pedido) => pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);
const ORDEM_TAMANHOS = ["PP", "P", "M", "G", "GG", "XG", "XXG"];
const PERIODOS = [["7", "7 dias"], ["30", "30 dias"], ["tudo", "Desde o início"]] as const;

export function Cartao({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <section className={`adm-vidro p-5 md:p-6 ${className}`}>{children}</section>;
}
export function TituloCartao({ children, acao }: { children: React.ReactNode; acao?: React.ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><h3 className="adm-rotulo">{children}</h3>{acao}</div>;
}

export function VisaoGeral({ pedidos, resumo, config, pendentesEstampa, limites, contas, cadastros, agora, irPara }: {
  pedidos: Pedido[] | null; resumo: ResumoFinanceiro; config: ConfigFinanceira; pendentesEstampa: number; limites: LimitesAdminDados;
  contas: Conta[] | null; cadastros: number; agora: string; irPara: (vista: Vista) => void;
}) {
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number][0]>("30");
  const todos = useMemo(() => pedidos ?? [], [pedidos]);
  const pagos = useMemo(() => todos.filter((pedido) => STATUS_PAGOS.includes(pedido.status)), [todos]);

  // Money and orders per São Paulo day, from today backwards.
  const serie = useMemo<Ponto[]>(() => {
    const hoje = new Date(agora);
    const porDia = new Map<string, { receita: number; pedidos: number }>();
    for (const pedido of pagos) {
      const dia = diaSP(new Date(pedido.criado_em));
      const atual = porDia.get(dia) ?? { receita: 0, pedidos: 0 };
      porDia.set(dia, { receita: atual.receita + receitaDe(pedido), pedidos: atual.pedidos + 1 });
    }
    const primeiro = pagos.length ? Math.min(...pagos.map((pedido) => Date.parse(pedido.criado_em))) : hoje.getTime();
    const dias = periodo === "tudo" ? Math.max(7, Math.ceil((hoje.getTime() - primeiro) / 864e5) + 1) : Number(periodo);
    // Summed day by day inside the period: sales come a few a day, and a running total reads better than spikes.
    const pontos: Ponto[] = [];
    for (let i = 0, soma = 0; i < dias; i++) {
      const dia = diaSP(new Date(hoje.getTime() - (dias - 1 - i) * 864e5));
      const valores = porDia.get(dia);
      soma += valores?.receita ?? 0;
      pontos.push({ rotulo: rotuloDia(dia), valor: Math.round(soma * 100) / 100, detalhe: valores ? `${reaisCurto(valores.receita)} no dia · ${valores.pedidos} ${valores.pedidos === 1 ? "pedido" : "pedidos"}` : "sem vendas no dia" });
    }
    return pontos;
  }, [pagos, periodo, agora]);
  const noPeriodo = serie.at(-1)?.valor ?? 0;

  const tamanhos = useMemo<Ponto[]>(() => {
    const conta = new Map<string, number>();
    for (const pedido of pagos) for (const item of pedido.itens) conta.set(item.tamanho, (conta.get(item.tamanho) ?? 0) + item.quantidade);
    const lista = [...new Set(["P", "M", "G", "GG", ...conta.keys()])].filter((tamanho) => tamanho !== "PP" || conta.has("PP"));
    return lista.sort((a, b) => (ORDEM_TAMANHOS.indexOf(a) + 99) % 99 - (ORDEM_TAMANHOS.indexOf(b) + 99) % 99).map((tamanho) => ({ rotulo: tamanho, valor: conta.get(tamanho) ?? 0 }));
  }, [pagos]);

  const maisVendidas = useMemo<Ponto[]>(() => {
    const conta = new Map<string, { pecas: number; receita: number }>();
    for (const pedido of pagos) for (const item of pedido.itens) {
      const atual = conta.get(item.nome) ?? { pecas: 0, receita: 0 };
      conta.set(item.nome, { pecas: atual.pecas + item.quantidade, receita: atual.receita + item.preco * item.quantidade });
    }
    return [...conta.entries()].sort((a, b) => b[1].pecas - a[1].pecas).slice(0, 5).map(([nome, valores]) => ({ rotulo: nome, valor: valores.pecas, detalhe: reaisCurto(valores.receita) }));
  }, [pagos]);

  const pagamento = useMemo<Ponto[]>(() => {
    const nomes: Record<string, string> = { pix: "Pix", cartao: "Cartão", whatsapp: "Pix pelo WhatsApp" };
    const conta = new Map<string, number>();
    for (const pedido of pagos) {
      const forma = pedido.pagamento?.metodo === "cartao" || pedido.metodo === "cartao" ? "cartao" : pedido.metodo === "whatsapp" ? "whatsapp" : "pix";
      conta.set(forma, (conta.get(forma) ?? 0) + 1);
    }
    return [...conta.entries()].sort((a, b) => b[1] - a[1]).map(([forma, quantos]) => ({ rotulo: nomes[forma], valor: quantos, detalhe: `${Math.round((quantos / pagos.length) * 100)}%` }));
  }, [pagos]);

  const despachar = todos.filter((pedido) => pedido.status === "pago" || pedido.status === "em_separacao").length;
  const devolucoes = todos.filter((pedido) => pedido.devolucao_pedida_em && pedido.status !== "cancelado").length;
  const aguardando = todos.filter((pedido) => pedido.status === "aguardando_pagamento").length;
  const meta = config.meta_pre_venda + config.meta_lancamento;
  const saldo = limites.saldos?.length ? Math.min(...limites.saldos.map((s) => Math.min(s.credito, s.limiteChave ?? Infinity))) : null;
  const semana = (contas ?? []).filter((conta) => conta.semana).length;

  const tarefas: { icone: React.ReactNode; texto: string; quantos: number; vista: Vista }[] = [
    { icone: <Package size={16} />, texto: "Pedidos pagos para despachar", quantos: despachar, vista: "pedidos" },
    { icone: <Palette size={16} />, texto: "Estampas esperando validação", quantos: pendentesEstampa, vista: "estampas" },
    { icone: <RotateCcw size={16} />, texto: "Devoluções pedidas", quantos: devolucoes, vista: "pedidos" },
    { icone: <Clock size={16} />, texto: "Esperando pagamento", quantos: aguardando, vista: "pedidos" },
  ];

  return <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
    {/* The headline: what the pieces brought in, against the collection's target. */}
    <section className="adm-heroi p-6 md:p-7 lg:col-span-7">
      <div className="flex items-start justify-between gap-4">
        <p className="adm-rotulo adm-heroi-suave">Faturamento das peças</p>
        <button type="button" onClick={() => irPara("financeiro")} className="adm-heroi-botao">Financeiro <ArrowUpRight size={14} /></button>
      </div>
      <p className="adm-num mt-3 text-[clamp(2.6rem,6vw,4rem)] leading-none tracking-[-.03em]">{reais(resumo.receitaPecas)}</p>
      <div className="mt-6 grid grid-cols-3 gap-4 border-t border-current/10 pt-5">
        {([["Pedidos pagos", resumo.pedidosPagos], ["Camisetas", resumo.camisetas], ["Ticket médio", reais(resumo.ticketMedio)]] as const).map(([nome, valor]) => <div key={nome}>
          <p className="adm-heroi-suave text-[12px]">{nome}</p><p className="adm-num mt-1 text-[22px] leading-none">{valor}</p>
        </div>)}
      </div>
      <div className="mt-6">
        <div className="h-1.5 overflow-hidden rounded-full adm-heroi-trilho"><div className="h-full rounded-full adm-heroi-barra" style={{ width: `${Math.min(100, (resumo.camisetas / Math.max(1, meta)) * 100)}%` }} /></div>
        <p className="adm-heroi-suave mt-2 flex justify-between text-[12px]"><span>{resumo.camisetas} de {meta} camisetas da coleção</span><span>lucro {reais(resumo.lucro)}</span></p>
      </div>
    </section>

    <Cartao className="lg:col-span-5">
      <TituloCartao>Precisa de vocês</TituloCartao>
      <ul className="space-y-1">
        {tarefas.map((tarefa) => <li key={tarefa.texto}>
          <button type="button" onClick={() => irPara(tarefa.vista)} className="adm-linha-botao">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tarefa.quantos ? "bg-[var(--ink)] text-[var(--vidro-solido)]" : "bg-[var(--trilho)] text-[var(--muted)]"}`}>{tarefa.icone}</span>
            <span className="flex-1 text-left text-[14px]">{tarefa.texto}</span>
            <span className={`adm-num text-[20px] ${tarefa.quantos ? "" : "text-[var(--muted)]"}`}>{tarefa.quantos}</span>
          </button>
        </li>)}
      </ul>
    </Cartao>

    <Cartao className="lg:col-span-8">
      <TituloCartao acao={<div className="adm-segmento">{PERIODOS.map(([id, nome]) => <button key={id} type="button" aria-pressed={periodo === id} onClick={() => setPeriodo(id)}>{nome}</button>)}</div>}>Faturamento no período</TituloCartao>
      <p className="adm-num -mt-1 mb-8 text-[28px] leading-none">{reais(noPeriodo)}<span className="ml-2 text-[13px] text-[var(--muted)]">no período</span></p>
      {pedidos === null ? <p className="text-sm text-[var(--muted)]">Sem a chave secreta do Supabase o painel não lê os pedidos.</p> : <GraficoArea pontos={serie} formatar={reaisCurto} titulo="Faturamento acumulado no período, dia a dia" />}
    </Cartao>

    <Cartao className="flex flex-col lg:col-span-4">
      <TituloCartao>Meta da coleção</TituloCartao>
      <div className="flex flex-1 items-center gap-5">
        <Anel parte={resumo.camisetas / Math.max(1, meta)} centro={`${Math.round((resumo.camisetas / Math.max(1, meta)) * 100)}%`} legenda={`de ${meta} peças`} />
        <dl className="space-y-3 text-[13px]">
          <div><dt className="text-[var(--muted)]">Lucro</dt><dd className={`adm-num text-[20px] ${resumo.lucro < 0 ? "text-[var(--perda)]" : ""}`}>{reais(resumo.lucro)}</dd></div>
          <div><dt className="text-[var(--muted)]">Caixa estimado</dt><dd className="adm-num text-[20px]">{reais(resumo.caixa)}</dd></div>
          <div><dt className="text-[var(--muted)]">Margem</dt><dd className="adm-num text-[20px]">{Math.round(resumo.margem * 100)}%</dd></div>
        </dl>
      </div>
    </Cartao>

    <Cartao className="lg:col-span-4"><TituloCartao>Tamanhos vendidos</TituloCartao><GraficoColunas itens={tamanhos} titulo="Camisetas vendidas por tamanho" /></Cartao>
    <Cartao className="lg:col-span-4"><TituloCartao>Mais vendidas</TituloCartao>{maisVendidas.length ? <GraficoBarras itens={maisVendidas} formatar={(n) => `${n} ${n === 1 ? "peça" : "peças"}`} titulo="Peças mais vendidas" /> : <p className="text-sm text-[var(--muted)]">Nenhuma venda paga ainda.</p>}</Cartao>
    <Cartao className="lg:col-span-4"><TituloCartao>Como pagaram</TituloCartao>{pagamento.length ? <GraficoBarras itens={pagamento} formatar={(n) => `${n} ${n === 1 ? "pedido" : "pedidos"}`} titulo="Pedidos pagos por forma de pagamento" /> : <p className="text-sm text-[var(--muted)]">Nenhuma venda paga ainda.</p>}</Cartao>

    <Cartao className="lg:col-span-8">
      <TituloCartao acao={<button type="button" onClick={() => irPara("pedidos")} className="adm-link">Todos os pedidos <ArrowUpRight size={14} /></button>}>Últimos pedidos</TituloCartao>
      {todos.length === 0 ? <p className="text-sm text-[var(--muted)]">Nenhum pedido ainda.</p> : <div className="-mx-2 overflow-x-auto">
        <table className="adm-tabela w-full min-w-[520px]">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Peças</th><th>Situação</th><th className="text-right">Total</th></tr></thead>
          <tbody>{todos.slice(0, 6).map((pedido) => <tr key={pedido.id} onClick={() => irPara("pedidos")}>
            <td><span className="adm-num">{pedido.numero}</span><span className="block text-[12px] text-[var(--muted)]">{new Date(pedido.criado_em).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" })}</span></td>
            <td className="max-w-[180px] truncate">{pedido.cliente?.nome || pedido.email}</td>
            <td className="adm-num">{pecasDe(pedido)}</td>
            <td><span className={`adm-pilula ${pedido.status === "aguardando_pagamento" || pedido.status === "cancelado" ? "adm-pilula-suave" : ""}`}>{STATUS_PEDIDO[pedido.status]}</span></td>
            <td className="adm-num text-right">{reais(Number(pedido.total))}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </Cartao>

    <Cartao className="lg:col-span-4">
      <TituloCartao acao={<button type="button" onClick={() => irPara("limites")} className="adm-link">Limites <ArrowUpRight size={14} /></button>}>Hoje no site</TituloCartao>
      <dl className="space-y-4 text-[13px]">
        {([["Provador", limites.hoje.provador, limites.limites.provador_dia, "provas"], ["Personalizador", limites.hoje.personalizador, limites.limites.personalizador_dia, "imagens"]] as const).map(([nome, usado, limite, unidade]) => <div key={nome}>
          <div className="flex justify-between"><dt>{nome}</dt><dd className="adm-num">{usado}<span className="text-[var(--muted)]"> / {limite} {unidade}</span></dd></div>
          <div className="mt-1.5 h-1.5 rounded-full bg-[var(--trilho)]"><div className={`h-full rounded-full ${limite && usado / limite >= .8 ? "bg-[var(--perda)]" : "bg-[var(--graf)]"}`} style={{ width: `${limite ? Math.min(100, (usado / limite) * 100) : 0}%` }} /></div>
        </div>)}
        <div className="flex justify-between border-t border-[var(--line)] pt-4"><dt>Saldo do OpenRouter</dt><dd className={`adm-num ${saldo !== null && saldo < 5 ? "text-[var(--perda)]" : ""}`}>{saldo === null ? "—" : `US$ ${saldo.toFixed(2).replace(".", ",")}`}</dd></div>
        <div className="flex justify-between"><dt>Contas no site</dt><dd className="adm-num">{contas?.length ?? "—"}<span className="text-[var(--muted)]"> · {semana} na semana</span></dd></div>
        <div className="flex justify-between"><dt>E-mails do pop-up</dt><dd className="adm-num">{cadastros}</dd></div>
        <div className="flex justify-between"><dt>E-mails do site</dt><dd>{limites.emailLigado ? "Ligados" : <span className="text-[var(--perda)]">Desligados</span>}</dd></div>
      </dl>
    </Cartao>
  </div>;
}
