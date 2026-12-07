"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { avisoDeCookiesPendente, EVENTO_CONSENTIMENTO } from "@/lib/consentimento";
import type { CupomPopup } from "@/lib/cupom-popup";

// Closed or followed once per coupon: when the owners put another coupon in the popup, the visitor sees it once more.
const SEEN_KEY = "meranno-popup-visto";
const ACCOUNT_KEY = "merano-account-exists";
// A coupon code kept for the payment page, which applies it when it opens (older popup; still read there).
export const CUPOM_KEY = "meranno-cupom";

// The welcome popup (owners, 2026-12-07): invites a new visitor to create an account for the coupon's discount. No code
// is shown here: the coupon comes applied on the payment page of the account's first purchase (pagamento/page.tsx).
// Only rendered (app/layout) while a coupon is marked "Mostrar como pop-up" in /admin → Cupons; never for someone who
// already signed in on this device.
export function FirstPurchasePopup({ percentual, primeiraCompra, chave }: CupomPopup) {
  const visto = `${SEEN_KEY}:${chave}`;
  const caminho = usePathname();
  // Never over the checkout or the account pages (where the visitor is already signing up or in).
  const foraDeHora = caminho.startsWith("/pagamento") || caminho.startsWith("/conta");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let seen: string | null = null;
    let hasAccount: string | null = null;
    try {
      seen = window.localStorage.getItem(visto);
      hasAccount = window.localStorage.getItem(ACCOUNT_KEY);
    } catch { /* private mode: shows each visit */ }
    if (seen || hasAccount) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Never over the pre-sale padlock animation (<html class="entrada">): after it, the visitor gets a few seconds
    // with the site before the coupon shows.
    const start = (espera = 1800) => {
      timer = setTimeout(() => (document.documentElement.classList.contains("entrada") ? start(6000) : setVisible(true)), espera);
    };
    // Waits for the cookie banner to be answered, so two notices never stack.
    const aoConsentir = () => start();
    if (!avisoDeCookiesPendente()) start();
    else window.addEventListener(EVENTO_CONSENTIMENTO, aoConsentir, { once: true });
    return () => { clearTimeout(timer); window.removeEventListener(EVENTO_CONSENTIMENTO, aoConsentir); };
  }, [visto]);

  function close() {
    setVisible(false);
    try { window.localStorage.setItem(visto, "1"); } catch { /* nothing to remember */ }
  }

  return (
    <AnimatePresence>
      {visible && !foraDeHora && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm md:items-center"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="popup-cupom-titulo"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[var(--superficie)] p-8 shadow-2xl md:p-10"
          >
            <button onClick={close} aria-label="Fechar" className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-[var(--muted)] transition-colors hover:text-[var(--ink)]"><X size={18} strokeWidth={1.5} /></button>
            <div className="mb-6 h-1 w-12" style={{ background: "linear-gradient(to right, #551E2B, #BA9654)" }} />
            <p className="sans mb-3 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Bem-vindo à Meranno</p>
            <h2 id="popup-cupom-titulo" className="display text-4xl leading-none md:text-5xl">{percentual}% {primeiraCompra ? <>na sua<br />primeira compra.</> : <>de<br />desconto.</>}</h2>
            <p className="mt-4 text-[var(--muted)]">Crie sua conta e o desconto já entra sozinho no pagamento{primeiraCompra ? " da sua primeira compra" : ""}. Sem precisar digitar código.</p>
            <Link href="/conta/criar" onClick={close} className="press sans mt-7 flex min-h-12 w-full items-center justify-center rounded-full bg-[var(--vinho)] text-[11px] uppercase tracking-[.15em] text-[var(--creme)] transition-opacity hover:opacity-85">Criar minha conta</Link>
            <p className="sans mt-4 text-center text-[13px] text-[var(--muted)]">Já tem conta? <Link href="/conta" onClick={close} className="font-medium text-[var(--ink)] underline underline-offset-4">Entrar</Link></p>
            <button onClick={close} className="sans mx-auto mt-1 block min-h-11 text-[11px] uppercase tracking-[.14em] text-[var(--muted)] underline underline-offset-4">Agora não</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
