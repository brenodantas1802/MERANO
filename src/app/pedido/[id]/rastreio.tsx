"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

// The tracking code with a copy button and the carrier's own page (lib/rastreio): neither the Correios nor Jadlog page
// takes the code in the address, so the customer copies it and pastes it there.
export function Rastreio({ codigo, transportadora, link }: { codigo: string; transportadora: string; link: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => navigator.clipboard?.writeText(codigo).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); }).catch(() => {});
  return <div className="mt-6 max-w-2xl rounded-[18px] border border-[var(--line)] bg-white/50 px-5 py-4">
    <span className="sans block text-[11px] uppercase tracking-[.14em] text-[var(--muted)]">Código de rastreio · {transportadora}</span>
    <b className="mt-1 block select-all text-lg tracking-[.06em]">{codigo}</b>
    <div className="sans mt-3 flex flex-wrap gap-2 text-[12px] uppercase tracking-[.12em]">
      <button type="button" onClick={copiar} className="press min-h-11 rounded-full border border-[var(--line)] px-5 hover:border-[var(--ink)]">{copiado ? "Copiado" : "Copiar código"}</button>
      <a href={link} target="_blank" rel="noopener noreferrer" className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--ink)] px-5 text-[var(--paper)]">Ver onde está, {transportadora === "Correios" ? "nos Correios" : `na ${transportadora}`} <ArrowUpRight size={14} /></a>
    </div>
    <p className="sans mt-3 text-[12px] leading-relaxed text-[var(--muted)]">Copie o código e cole no site {transportadora === "Correios" ? "dos Correios" : `da ${transportadora}`} para ver cada passo: postado, em trânsito, saiu para entrega.</p>
  </div>;
}
