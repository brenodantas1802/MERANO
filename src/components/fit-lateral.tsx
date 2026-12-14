"use client";

import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useMedirFit } from "@/lib/medir-fit";
import { measure, RANGES, useBodyProfile, type ProfileField } from "@/lib/body-profile";
import { recommendSize } from "@/lib/size-recommendation";
import { SIZE_CHART } from "@/lib/products";

// Meranno Fit inside the side menu (owners, 2026-12-14): height and weight first; bust, waist and hip below, with a
// clear note that each extra measurement makes the size more precise. Same profile and calculation as /meu-fit.
const BASE: [ProfileField, string, string][] = [["altura", "Altura", "cm"], ["peso", "Peso", "kg"]];
const EXTRA: [ProfileField, string, string][] = [["busto", "Tórax (volta inteira)", "cm"], ["cintura", "Cintura", "cm"], ["quadril", "Quadril", "cm"]];
const NIVEIS = ["Estimativa básica", "Boa", "Muito boa", "Máxima"];

export function FitLateral({ voltar, fechar, origem = "menu" }: { voltar?: () => void; fechar: () => void; origem?: "menu" | "produto" }) {
  const { profile, update } = useBodyProfile();
  useMedirFit(profile, origem);
  const rec = recommendSize(profile, SIZE_CHART);
  const extras = EXTRA.filter(([f]) => measure(profile, f) !== null).length;
  const base = BASE.every(([f]) => measure(profile, f) !== null);

  const campo = ([f, nome, un]: [ProfileField, string, string]) => {
    const v = profile[f], ok = measure(profile, f) !== null, fora = v !== "" && !ok;
    return <label key={f} className={`block rounded-[18px] px-4 py-3 ring-1 transition-colors ${ok ? "bg-white/80 ring-transparent" : "bg-white/40 ring-[var(--ink)]/10"} focus-within:ring-2 focus-within:ring-[var(--ink)]`}>
      <span className="flex items-center justify-between text-[13px] text-[var(--muted)]">{nome}
        <span className={`flex h-5 w-5 items-center justify-center rounded-full ${ok ? "bg-[var(--sol-1)] text-white" : "bg-[var(--ink)]/10 text-transparent"}`}><Check size={11} strokeWidth={2.6} /></span></span>
      <span className="flex items-baseline gap-2">
        <input inputMode="decimal" value={v} onChange={(e) => update(f, e.target.value.replace(/[^\d.,]/g, "").slice(0, 5))} placeholder="—" aria-label={`${nome} em ${un}`} className="display min-h-10 w-full bg-transparent text-3xl outline-none placeholder:text-[var(--ink)]/20" />
        <span className="text-[13px] text-[var(--muted)]">{un}</span>
      </span>
      {fora && <span className="block text-[11px] text-[#8a3a2c]">Confere? Esperávamos entre {RANGES[f][0]} e {RANGES[f][1]} {un}.</span>}
    </label>;
  };

  return <div className="sans flex flex-col gap-4 px-6 pb-6 pt-2">
    {voltar && <button type="button" onClick={voltar} className="press flex min-h-11 w-fit items-center gap-2 text-[14px] text-[var(--muted)] hover:text-[var(--ink)]"><ArrowLeft size={16} strokeWidth={1.6} aria-hidden />Menu</button>}
    <div>
      <h2 className="display text-[40px] leading-none">Meranno Fit</h2>
      <p className="mt-1 text-[14px] text-[var(--muted)]">Seu tamanho em segundos. Fica salvo neste aparelho.</p>
    </div>

    <div className="grid grid-cols-2 gap-2">{BASE.map(campo)}</div>

    {/* The owners' ask: make it obvious that more measurements give a more precise size. */}
    <div className="rounded-[22px] border border-dashed border-[var(--latao)]/70 p-4">
      <p className="text-[15px] font-semibold text-[var(--ink)]">Quer mais precisão?</p>
      <p className="mt-0.5 text-[13px] leading-snug text-[var(--muted)]">Com altura e peso a gente estima. Cada medida abaixo deixa a recomendação mais certeira. O tórax é a que mais ajuda.</p>
      <div className="mt-3 flex items-center gap-2" aria-label={`Precisão: ${NIVEIS[extras]}`}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${base && i <= extras ? "bg-[var(--latao)]" : "bg-[var(--ink)]/10"}`} />)}
      </div>
      <p className="mt-1.5 text-[12px] text-[var(--muted)]">Precisão: <b className="text-[var(--ink)]">{base ? NIVEIS[extras] : "preencha altura e peso"}</b></p>
      <div className="mt-3 flex flex-col gap-2">{EXTRA.map(campo)}</div>
    </div>

    <div className="flex items-center gap-4 rounded-[22px] bg-[#1b2a41] p-4 text-white" aria-live="polite">
      <b className="display min-w-[1.6em] text-center text-[54px] leading-none text-[var(--latao)]">{rec?.size ?? "—"}</b>
      <p className="text-[13px] leading-snug text-white/80">{rec ? rec.reason : "Preencha altura e peso para ver o seu tamanho."}</p>
    </div>

    <Link href="/meu-fit" onClick={fechar} className="press text-[14px] underline underline-offset-4">Medidas completas, tabela e como medir →</Link>
  </div>;
}

// The panel on its own, from the product page's "Descubra seu tamanho" (owners, 2026-12-14): it slides in from the
// left on a computer and fills the screen on a phone. The main menu still leads to the full /meu-fit page.
export function FitGaveta({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const noNavegador = useSyncExternalStore(() => () => {}, () => true, () => false);
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", onKey); };
  }, [aberto, fechar]);
  if (!noNavegador) return null;
  return createPortal(<AnimatePresence>{aberto && <>
    <motion.div key="fit-fundo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={fechar} className="fixed inset-0 z-[95] bg-black/30" />
    <motion.aside key="fit" role="dialog" aria-modal="true" aria-label="Meranno Fit" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} className="fixed inset-y-0 left-0 z-[96] flex w-full flex-col overflow-y-auto overscroll-contain bg-[var(--paper)] text-[var(--ink)] shadow-2xl md:w-[420px] md:rounded-r-[28px]">
      <div className="flex justify-end px-4 pt-4"><button type="button" onClick={fechar} aria-label="Fechar" className="press flex h-11 w-11 items-center justify-center rounded-full border border-[var(--ink)]/15"><X size={17} strokeWidth={1.6} /></button></div>
      <FitLateral fechar={fechar} origem="produto" />
    </motion.aside>
  </>}</AnimatePresence>, document.body);
}
