"use client";

import { useState, useTransition } from "react";
import { desistirDaCompra } from "./acoes";

// "Desistir da compra" once the order ships, with a second tap to confirm (lib/pedido-status, clientePodeDesistir).
// The 7-day right of withdrawal (CDC, art. 49) asked through the site itself, as the law wants (Decreto 7.962/2013).
export function DesistirDaCompra({ id }: { id: string }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviando, startTransition] = useTransition();
  if (!confirmando) return <div className="w-full">
    <button type="button" onClick={() => setConfirmando(true)} className="sans text-[13px] text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]">Desistir da compra</button>
    <p className="sans mt-1 text-[12px] text-[var(--muted)]">Você pode devolver em até 7 dias depois de receber, sem dizer o motivo.</p>
  </div>;
  return <div className="w-full max-w-xl rounded-[22px] border border-[var(--vinho)]/40 bg-[var(--vinho)]/[.04] p-5">
    <p className="text-[17px]">Devolver este pedido?</p>
    <p className="sans mt-1 text-[13px] text-[var(--muted)]">Em até 2 dias úteis mandamos por e-mail o código para postar a peça nos Correios, sem custo. Assim que ela for postada, devolvemos tudo o que foi pago, frete incluído, pelo mesmo meio do pagamento.</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" disabled={enviando} onClick={() => setConfirmando(false)} className="press sans h-11 rounded-full border border-[var(--line)] px-5 text-[12px] uppercase tracking-[.12em]">Voltar</button>
      <button type="button" disabled={enviando} onClick={() => startTransition(async () => { const resultado = await desistirDaCompra(id); if (!resultado.ok) setErro(resultado.erro); })} className="press sans h-11 rounded-full bg-[var(--vinho)] px-5 text-[12px] uppercase tracking-[.12em] text-[var(--creme)] disabled:opacity-60">{enviando ? "Enviando…" : "Sim, quero devolver"}</button>
    </div>
    {erro && <p role="alert" className="sans mt-3 text-[13px] text-[var(--vinho)]">{erro}</p>}
  </div>;
}
