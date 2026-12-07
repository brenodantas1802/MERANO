"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { avisoDeCookiesPendente, EVENTO_CONSENTIMENTO } from "@/lib/consentimento";
import type { CupomPopup } from "@/lib/cupom-popup";

// Closed or answered once per coupon: when the owners put another coupon in the popup, the visitor sees it once more.
const SEEN_KEY = "meranno-popup-visto";
const ACCOUNT_KEY = "merano-account-exists";
// The code shown here comes back filled in on the payment page.
export const CUPOM_KEY = "meranno-cupom";

// Only rendered (app/layout) while a coupon is marked "Mostrar como pop-up" in /admin → Cupons.
export function FirstPurchasePopup({ percentual, primeiraCompra, chave }: CupomPopup) {
  const visto = `${SEEN_KEY}:${chave}`;
  // Never over the checkout: it waits for the next page.
  const naCompra = usePathname().startsWith("/pagamento");
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [codigo, setCodigo] = useState<{ codigo: string; percentual: number } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let seen: string | null = null;
    try { seen = window.localStorage.getItem(visto); } catch { /* private mode: shows each visit */ }
    const hasAccount = window.localStorage.getItem(ACCOUNT_KEY);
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

  // The e-mail goes to the team (Supabase, listed in /admin) only with the visitor's consent (LGPD).
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!consent) return setError("Marque a caixa para receber o cupom.");
    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/cupom", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consentimento: true }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não consegui guardar seu e-mail agora.");
      try { window.localStorage.setItem(visto, "1"); } catch { /* nothing to remember */ }
      setSent(true);
      if (data.codigo) {
        setCodigo({ codigo: data.codigo, percentual: data.percentual });
        try { window.localStorage.setItem(CUPOM_KEY, data.codigo); } catch { /* typed by hand at checkout then */ }
      } else setTimeout(() => setVisible(false), 2600);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Não consegui guardar seu e-mail agora.");
    } finally {
      setSending(false);
    }
  }

  return (
    <AnimatePresence>
      {visible && !naCompra && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm md:items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[var(--superficie)] p-8 shadow-2xl md:p-10"
          >
            <button onClick={close} aria-label="Fechar" className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-[var(--muted)] transition-colors hover:text-[var(--ink)]"><X size={18} strokeWidth={1.5} /></button>
            <div className="mb-6 h-1 w-12" style={{ background: "linear-gradient(to right, #551E2B, #BA9654)" }} />
            {sent ? (
              codigo ? <div>
                <p className="sans mb-3 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Seu cupom</p>
                <h2 className="display text-4xl leading-none md:text-5xl">{codigo.percentual}% {primeiraCompra ? "na primeira compra" : "de desconto"}.</h2>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(codigo.codigo).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); }).catch(() => {}); }} className="press mt-6 flex w-full items-center justify-between rounded-2xl border border-dashed border-[var(--vinho)]/50 bg-white/60 px-5 py-4" aria-label={`Copiar o cupom ${codigo.codigo}`}>
                  <span className="display text-3xl tracking-[.08em] text-[var(--vinho)]">{codigo.codigo}</span>
                  <span className="sans text-[11px] uppercase tracking-[.14em] text-[var(--muted)]">{copiado ? "Copiado" : "Copiar"}</span>
                </button>
                <p className="mt-4 text-[var(--muted)]">Ele já fica guardado no pagamento deste aparelho. Copie para usar em outro.</p>
                <button onClick={() => setVisible(false)} className="press sans mt-6 min-h-11 w-full rounded-full bg-[var(--vinho)] text-[11px] uppercase tracking-[.15em] text-[var(--creme)]">Ver a coleção</button>
              </div> : <div>
                <h2 className="display text-4xl">Combinado.</h2>
                <p className="mt-4 text-[var(--muted)]">Recebemos seu e-mail. A equipe Meranno envia o cupom para ele. Obrigado por chegar cedo.</p>
              </div>
            ) : (
              <>
                <p className="sans mb-3 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Só para quem está chegando agora</p>
                <h2 className="display text-4xl leading-none md:text-5xl">{percentual}% {primeiraCompra ? <>na sua<br />primeira compra.</> : <>de<br />desconto.</>}</h2>
                <p className="mt-4 text-[var(--muted)]">Deixe seu e-mail e receba o cupom na hora. Sem spam, só as novidades da coleção.</p>
                <form onSubmit={submit} className="sans mt-7 flex flex-col gap-3 sm:flex-row">
                  <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="seu@email.com" className="h-11 w-full border-b border-[var(--ink)] bg-transparent text-sm outline-none" />
                  <button type="submit" disabled={sending} className="min-h-11 shrink-0 rounded-full bg-[var(--vinho)] px-6 text-[11px] uppercase tracking-[.15em] text-[var(--creme)] transition-opacity hover:opacity-85 disabled:opacity-60">{sending ? "Enviando…" : "Quero o cupom"}</button>
                </form>
                <label className="sans mt-3 flex min-h-11 cursor-pointer items-start gap-3 text-[12px] leading-snug text-[var(--muted)]">
                  <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--vinho)]" />
                  <span>Aceito receber o cupom e novidades da Meranno por e-mail. Posso cancelar quando quiser. <a href="/privacidade" className="underline underline-offset-2">Privacidade</a></span>
                </label>
                {error && <p role="alert" className="sans mt-2 text-[12px] text-[#8a3a2c]">{error}</p>}
                <button onClick={close} className="sans mt-3 min-h-11 text-[11px] uppercase tracking-[.14em] text-[var(--muted)] underline underline-offset-4">Agora não</button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
