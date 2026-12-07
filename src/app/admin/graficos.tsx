"use client";

import { useState, type PointerEvent } from "react";

// The panel's charts (owners, 2026-12-07: "adicionar gráficos"), plain SVG and HTML with no chart library, so /admin
// stays light. One series each, in the panel's ink (--graf): magnitude needs no colour code, and the title names what
// is drawn. Line and bars show the value under the pointer; each chart also has a hidden table for screen readers.

export type Ponto = { rotulo: string; valor: number; detalhe?: string };

// A day-by-day area with a crosshair and a tooltip (faturamento por dia).
export function GraficoArea({ pontos, formatar, titulo, altura = 190 }: { pontos: Ponto[]; formatar: (valor: number) => string; titulo: string; altura?: number }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const n = pontos.length;
  const maximo = Math.max(1, ...pontos.map((ponto) => ponto.valor));
  // Leave headroom so the peak never touches the top line.
  const teto = maximo * 1.15;
  const x = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const y = (valor: number) => 100 - (valor / teto) * 100;
  const linha = pontos.map((ponto, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(ponto.valor).toFixed(2)}`).join(" ");
  const area = n ? `${linha} L100,100 L0,100 Z` : "";
  const mover = (evento: PointerEvent<HTMLDivElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    const parte = Math.min(1, Math.max(0, (evento.clientX - caixa.left) / caixa.width));
    setAtivo(Math.round(parte * (n - 1)));
  };
  const marcas = n > 1 ? [0, Math.floor((n - 1) / 2), n - 1] : [0];
  const ponto = ativo !== null ? pontos[ativo] : null;
  return <figure className="m-0">
    <div className="relative" style={{ height: altura }} onPointerMove={mover} onPointerLeave={() => setAtivo(null)}>
      {[0, 50, 100].map((nivel) => <div key={nivel} aria-hidden className="absolute inset-x-0 border-t border-[var(--grade)]" style={{ top: `${nivel}%` }} />)}
      {[0, 50].map((nivel) => <span key={nivel} aria-hidden className="adm-eixo absolute left-0 -translate-y-full pb-0.5" style={{ top: `${nivel}%` }}>{formatar(Math.round(teto * (1 - nivel / 100)))}</span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <defs><linearGradient id="adm-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--graf)" stopOpacity=".18" /><stop offset="100%" stopColor="var(--graf)" stopOpacity="0" /></linearGradient></defs>
        <path d={area} fill="url(#adm-area)" />
        <path d={linha} fill="none" stroke="var(--graf)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {ponto && ativo !== null && <>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-[var(--graf)]/40" style={{ left: `${x(ativo)}%` }} />
        <div aria-hidden className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--vidro-solido)] bg-[var(--graf)]" style={{ left: `${x(ativo)}%`, top: `${y(ponto.valor)}%` }} />
        <div role="status" className="adm-dica pointer-events-none absolute -top-2 z-10" style={{ left: `${Math.min(82, Math.max(18, x(ativo)))}%`, transform: "translate(-50%, -100%)" }}>
          <b>{formatar(ponto.valor)}</b><span>{ponto.rotulo}{ponto.detalhe ? ` · ${ponto.detalhe}` : ""}</span>
        </div>
      </>}
    </div>
    <div aria-hidden className="adm-eixo relative mt-2 h-4">{marcas.map((i) => <span key={i} className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0 last:-translate-x-full" style={{ left: `${x(i)}%` }}>{pontos[i]?.rotulo}</span>)}</div>
    <table className="sr-only"><caption>{titulo}</caption><tbody>{pontos.map((p) => <tr key={p.rotulo}><th scope="row">{p.rotulo}</th><td>{formatar(p.valor)}</td></tr>)}</tbody></table>
  </figure>;
}

// Upright bars from a shared baseline (tamanhos vendidos). Few bars, so each carries its value.
export function GraficoColunas({ itens, formatar = String, titulo, altura = 150 }: { itens: Ponto[]; formatar?: (valor: number) => string; titulo: string; altura?: number }) {
  const maximo = Math.max(1, ...itens.map((item) => item.valor));
  return <figure className="m-0">
    <div className="flex items-end gap-[6%] border-b border-[var(--grade)]" style={{ height: altura }} aria-hidden>
      {itens.map((item) => <div key={item.rotulo} className="group relative flex h-full flex-1 flex-col items-center justify-end" title={`${item.rotulo}: ${formatar(item.valor)}`}>
        <span className="adm-num mb-1.5 text-[13px]">{formatar(item.valor)}</span>
        <div className="w-full max-w-10 rounded-t-[4px] bg-[var(--graf)] transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(item.valor ? 2 : 0, (item.valor / maximo) * 78)}%` }} />
      </div>)}
    </div>
    <div className="mt-2 flex gap-[6%]" aria-hidden>{itens.map((item) => <span key={item.rotulo} className="adm-eixo flex-1 text-center">{item.rotulo}</span>)}</div>
    <table className="sr-only"><caption>{titulo}</caption><tbody>{itens.map((p) => <tr key={p.rotulo}><th scope="row">{p.rotulo}</th><td>{formatar(p.valor)}</td></tr>)}</tbody></table>
  </figure>;
}

// Bars lying down with the name over each (mais vendidas, pedidos por situação): reads like a short ranked list.
export function GraficoBarras({ itens, formatar = String, titulo }: { itens: Ponto[]; formatar?: (valor: number) => string; titulo: string }) {
  const maximo = Math.max(1, ...itens.map((item) => item.valor));
  return <figure className="m-0">
    <ul className="space-y-3" aria-hidden>
      {itens.map((item) => <li key={item.rotulo} title={`${item.rotulo}: ${formatar(item.valor)}`}>
        <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="truncate">{item.rotulo}</span><span className="adm-num shrink-0">{formatar(item.valor)}{item.detalhe ? <span className="text-[var(--muted)]"> · {item.detalhe}</span> : null}</span></div>
        <div className="mt-1.5 h-1.5 rounded-full bg-[var(--trilho)]"><div className="h-full rounded-full bg-[var(--graf)]" style={{ width: `${(item.valor / maximo) * 100}%` }} /></div>
      </li>)}
    </ul>
    <table className="sr-only"><caption>{titulo}</caption><tbody>{itens.map((p) => <tr key={p.rotulo}><th scope="row">{p.rotulo}</th><td>{formatar(p.valor)}</td></tr>)}</tbody></table>
  </figure>;
}

// A progress ring for one share (meta da coleção): one value against its whole, the number in the middle.
export function Anel({ parte, centro, legenda, tamanho = 132 }: { parte: number; centro: string; legenda: string; tamanho?: number }) {
  const raio = 44, volta = 2 * Math.PI * raio, cheio = Math.min(1, Math.max(0, parte));
  return <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }} role="img" aria-label={`${centro} ${legenda}`}>
    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
      <circle cx="50" cy="50" r={raio} fill="none" stroke="var(--trilho)" strokeWidth="7" />
      <circle cx="50" cy="50" r={raio} fill="none" stroke="var(--graf)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${cheio * volta} ${volta}`} />
    </svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><span className="adm-num text-[26px] leading-none">{centro}</span><span className="adm-eixo mt-1">{legenda}</span></div>
  </div>;
}
