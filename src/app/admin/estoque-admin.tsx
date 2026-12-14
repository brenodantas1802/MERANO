"use client";

import { useActionState, useMemo } from "react";
import { PECAS_ESTOQUE, TAMANHOS_ESTOQUE, TIPOS_MOVIMENTO, resumoEstoque, type LinhaEstoque, type Movimento } from "@/lib/estoque";
import type { Contadores } from "@/lib/contadores-personalizadas";
import { ContadoresPersonalizadas } from "./contadores-personalizadas";
import { ajustarEstoque, type RespostaEstoque } from "./estoque-acoes";

// The Estoque tab (owners, 2026-12-14): the balance of each tee per size, from the 13/12 count, the sales and returns the
// site writes by itself (lib/estoque), and the owners' adjustments. Read in page.tsx.
export type EstoqueDados = { personalizadas: Contadores; movimentos: Movimento[] | null; reservas: { productId: string | null; tamanho: string; quantidade: number }[] };

const campo = "mt-1.5 block h-10 w-full rounded-[12px] border border-[var(--line)] bg-[var(--campo)] px-3 text-[14px] outline-none focus:border-[var(--vinho)]/60";
const cor = (l: LinhaEstoque) => l.alerta === "zerado" ? "text-[var(--perda)]" : l.alerta === "baixo" ? "text-[#B7791F]" : "";
const quando = (iso?: string) => iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "";

function Ajuste() {
  const [resposta, enviar, pendente] = useActionState<RespostaEstoque, FormData>(ajustarEstoque, null);
  return <form action={enviar} className="grid gap-3 rounded-[20px] border border-[var(--line)] p-5 md:grid-cols-6">
    <p className="adm-rotulo md:col-span-6">Ajuste manual · só donos</p>
    <label className="text-[12px] md:col-span-2">Camiseta<select name="peca" className={campo} required>{PECAS_ESTOQUE.map((p) => <option key={p.id} value={p.id}>{p.nome} ({p.cor.toLowerCase()})</option>)}</select></label>
    <label className="text-[12px]">Tamanho<select name="tamanho" className={campo}>{TAMANHOS_ESTOQUE.map((t) => <option key={t}>{t}</option>)}</select></label>
    <label className="text-[12px]">Tipo<select name="tipo" className={campo}><option value="contagem">Contagem física (quantas há)</option><option value="producao">Nova produção (+)</option><option value="perda">Perda (−)</option><option value="ajuste">Ajuste (+ ou −)</option></select></label>
    <label className="text-[12px] md:col-span-2">Quantidade<input name="quantidade" type="number" step={1} required className={campo} /></label>
    <label className="text-[12px] md:col-span-5">Motivo (obrigatório)<input name="motivo" required minLength={3} maxLength={300} placeholder="Ex.: contagem de sábado; 1 manchada na entrega da Remix" className={campo} /></label>
    <div className="flex items-end"><button disabled={pendente} className="h-10 w-full rounded-full bg-[var(--ink)] px-4 text-[13px] text-[var(--paper)] disabled:opacity-50">{pendente ? "Salvando…" : "Salvar ajuste"}</button></div>
    {resposta && <p role={resposta.tipo === "erro" ? "alert" : "status"} className={`text-[13px] md:col-span-6 ${resposta.tipo === "erro" ? "text-[var(--perda)]" : "text-[var(--ganho)]"}`}>{resposta.texto}</p>}
  </form>;
}

export function EstoqueAdmin({ movimentos, reservas, personalizadas }: EstoqueDados) {
  const resumo = useMemo(() => resumoEstoque(movimentos ?? [], reservas), [movimentos, reservas]);
  // Personalised tees are made on demand: no balance, just the counters, apart from the ready ones.
  const secaoPersonalizadas = <section className="space-y-3"><p className="adm-rotulo">Personalizadas · sob demanda, sem saldo</p><ContadoresPersonalizadas contadores={personalizadas} /></section>;
  if (movimentos === null) return <div className="space-y-6">{secaoPersonalizadas}<p className="text-sm text-[var(--muted)]">O estoque ainda não está ligado: falta aplicar a migração <code>20261214_estoque_movimentos.sql</code> no Supabase.</p></div>;
  const zerados = resumo.linhas.filter((l) => l.alerta === "zerado" && l.tamanho !== "GG" && l.peca !== "vodka-friends");
  const baixos = resumo.linhas.filter((l) => l.alerta === "baixo");
  const historico = [...movimentos].sort((a, b) => Date.parse(b.criado_em ?? "") - Date.parse(a.criado_em ?? "")).slice(0, 60);
  const cartao = (titulo: string, valor: number | string, nota: string, tom = "") => <div className="rounded-[20px] border border-[var(--line)] p-5"><p className="adm-rotulo">{titulo}</p><p className={`adm-num mt-2 text-4xl ${tom}`}>{valor}</p><p className="mt-1 text-[12px] text-[var(--muted)]">{nota}</p></div>;
  return <div className="space-y-6">
    <div className="grid gap-3 md:grid-cols-4">
      {cartao("Em estoque", resumo.soma("saldo"), `de ${resumo.soma("inicial")} na contagem de 13/12`)}
      {cartao("Vendidas", resumo.soma("vendidas"), "desde a contagem, pelo site")}
      {cartao("Voltaram", resumo.soma("devolvidas"), "cancelamentos e devoluções")}
      {cartao("Reservadas", resumo.soma("reservadas"), "em pedidos aguardando pagamento")}
    </div>
    {(zerados.length > 0 || baixos.length > 0) && <div role="note" className="rounded-[16px] border border-[var(--perda)]/40 p-4 text-[13px]">
      {zerados.length > 0 && <p><b className="text-[var(--perda)]">Zerado:</b> {zerados.map((l) => `${l.nome} ${l.tamanho}`).join(" · ")}</p>}
      {baixos.length > 0 && <p className="mt-1"><b className="text-[#B7791F]">Última peça:</b> {baixos.map((l) => `${l.nome} ${l.tamanho}`).join(" · ")}</p>}
    </div>}

    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-[13px] tabular-nums">
        <thead><tr className="text-left text-[11px] uppercase tracking-[.1em] text-[var(--muted)]"><th className="py-2">Camiseta</th>{TAMANHOS_ESTOQUE.map((t) => <th key={t} className="py-2 text-right">{t}</th>)}<th className="py-2 text-right">Total</th></tr></thead>
        <tbody>{PECAS_ESTOQUE.map((p) => { const linhas = resumo.linhas.filter((l) => l.peca === p.id); return <tr key={p.id} className="border-t border-[var(--line)]">
          <td className="py-2.5"><b>{p.nome}</b> <span className="text-[var(--muted)]">{p.cor.toLowerCase()}</span></td>
          {linhas.map((l) => <td key={l.tamanho} className={`py-2.5 text-right text-[16px] ${cor(l)}`} title={`Produção ${l.producao} · contagem ${l.inicial} · vendidas ${l.vendidas} · voltaram ${l.devolvidas} · ajustes ${l.ajustes} · reservadas ${l.reservadas}`}>{l.saldo}{l.reservadas ? <span className="ml-1 text-[11px] text-[var(--muted)]">({l.reservadas} res.)</span> : null}</td>)}
          <td className="py-2.5 text-right text-[16px] font-semibold">{resumo.soma("saldo", (l) => l.peca === p.id)}</td>
        </tr>; })}</tbody>
        <tfoot><tr className="border-t-2 border-[var(--ink)] font-semibold"><td className="py-2.5">Total</td>{TAMANHOS_ESTOQUE.map((t) => <td key={t} className="py-2.5 text-right">{resumo.soma("saldo", (l) => l.tamanho === t)}</td>)}<td className="py-2.5 text-right">{resumo.soma("saldo")}</td></tr></tfoot>
      </table>
    </div>

    {secaoPersonalizadas}

    <details className="rounded-[20px] border border-[var(--line)] p-5">
      <summary className="cursor-pointer text-[13px] font-medium">Conta completa por tamanho (produção, contagem, vendidas, voltaram, ajustes, saldo)</summary>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[720px] text-[12px] tabular-nums">
        <thead><tr className="text-left text-[11px] uppercase tracking-[.08em] text-[var(--muted)]">{["Camiseta", "Tam.", "Produção", "Contagem 13/12", "Vendidas", "Reservadas", "Voltaram", "Ajustes", "Saldo"].map((h, i) => <th key={h} className={`py-1.5 ${i > 1 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{resumo.linhas.map((l) => <tr key={l.peca + l.tamanho} className="border-t border-[var(--line)]"><td className="py-1.5">{l.nome}</td><td>{l.tamanho}</td>{[l.producao, l.inicial, l.vendidas, l.reservadas, l.devolvidas, l.ajustes].map((v, i) => <td key={i} className="text-right">{v}</td>)}<td className={`text-right font-semibold ${cor(l)}`}>{l.saldo}</td></tr>)}</tbody>
        <tfoot><tr className="border-t-2 border-[var(--ink)] font-semibold"><td colSpan={2} className="py-1.5">Total</td>{(["producao", "inicial", "vendidas", "reservadas", "devolvidas", "ajustes", "saldo"] as const).map((c) => <td key={c} className="text-right">{resumo.soma(c)}</td>)}</tr></tfoot>
      </table></div>
      <p className="mt-2 text-[11px] text-[var(--muted)]">Produção = pedido inicial na Remix (83 peças: pré-venda 27 + lote 56), só referência. O saldo parte da contagem física de 13/12, 03:07.</p>
    </details>

    <Ajuste />

    <div>
      <p className="adm-rotulo mb-2">Histórico de movimentos</p>
      <ol className="divide-y divide-[var(--line)] text-[13px]">{historico.map((m) => <li key={m.chave} className="flex flex-wrap items-baseline gap-x-3 py-2">
        <span className="w-24 text-[var(--muted)]">{quando(m.criado_em)}</span>
        <span className={`w-10 text-right font-semibold tabular-nums ${m.quantidade < 0 ? "text-[var(--perda)]" : "text-[var(--ganho)]"}`}>{m.quantidade > 0 ? `+${m.quantidade}` : m.quantidade}</span>
        <span>{PECAS_ESTOQUE.find((p) => p.id === m.peca)?.nome ?? m.peca} {m.tamanho}</span>
        <span className="text-[var(--muted)]">{TIPOS_MOVIMENTO[m.tipo] ?? m.tipo}{m.motivo ? ` · ${m.motivo}` : ""}{m.responsavel ? ` · ${m.responsavel}` : ""}</span>
      </li>)}</ol>
    </div>
  </div>;
}
