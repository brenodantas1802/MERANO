"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Google's own four-colour mark, as their sign-in guidelines ask.
function GoogleMark() {
  return <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>;
}

// Signs in with Google (the account is created on the first visit), then comes back to `next`.
//
// Two ways (owners, 2026-12-11: a customer saw "you're signing in to iupzejysivfrcqnzkhrt.supabase.co" on Google's
// screen and it must not show). The old one sends the customer to Google through Supabase's own address, which is what
// Google names on its screen. The new one uses Google's sign-in on this site (Google Identity Services): Google names
// merannoclothing.com.br, and the ID token it returns signs in to Supabase with signInWithIdToken. It needs this site's
// address in the Google client's "Authorized JavaScript origins" (Google Cloud → Google Auth Platform → Clients), so it
// stays off until that is done: GOOGLE_NO_SITE. If Google's script can't load, the old button shows instead.
const GOOGLE_CLIENT_ID = "1090839361160-fra34r5behkcjo0oc49uscggotohnubn.apps.googleusercontent.com";
export const GOOGLE_NO_SITE = false;

type Gis = {
  initialize(config: { client_id: string; callback: (resposta: { credential: string }) => void; nonce: string; ux_mode: "popup"; use_fedcm_for_button?: boolean }): void;
  renderButton(onde: HTMLElement, opcoes: Record<string, string | number>): void;
};
declare global { interface Window { google?: { accounts: { id: Gis } } } }

let scriptGoogle: Promise<Gis> | null = null;
function carregarGoogle() {
  scriptGoogle ??= new Promise<Gis>((ok, falha) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => (window.google?.accounts?.id ? ok(window.google.accounts.id) : falha(new Error("gsi")));
    script.onerror = () => { scriptGoogle = null; falha(new Error("gsi")); };
    document.head.appendChild(script);
  });
  return scriptGoogle;
}

// A random nonce for Supabase and its SHA-256 for Google, so a stolen ID token can't be replayed.
async function novoNonce() {
  const bruto = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bruto)));
  return { bruto, hash: Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("") };
}

function BotaoGoogleNoSite({ next, quandoFalhar }: { next: string; quandoFalhar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"carregando" | "pronto" | "entrando">("carregando");
  const [erro, setErro] = useState("");
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const [gis, nonce] = await Promise.all([carregarGoogle(), novoNonce()]);
        if (!vivo || !caixa.current) return;
        gis.initialize({
          client_id: GOOGLE_CLIENT_ID, nonce: nonce.hash, ux_mode: "popup", use_fedcm_for_button: true,
          callback: async ({ credential }) => {
            setEstado("entrando"); setErro("");
            const { error } = await createClient().auth.signInWithIdToken({ provider: "google", token: credential, nonce: nonce.bruto });
            if (error) { setEstado("pronto"); setErro("Não deu para entrar com o Google. Tente de novo."); return; }
            window.location.assign(next.startsWith("/") && !next.startsWith("//") ? next : "/conta");
          },
        });
        gis.renderButton(caixa.current, { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "center", locale: "pt-BR", width: Math.min(400, Math.max(200, Math.round(caixa.current.clientWidth))) });
        setEstado("pronto");
      } catch {
        if (vivo) quandoFalhar();
      }
    })();
    return () => { vivo = false; };
  }, [next, quandoFalhar]);
  return <div className="w-full">
    <div ref={caixa} className={`flex min-h-[44px] w-full justify-center ${estado === "entrando" ? "pointer-events-none opacity-60" : ""}`} aria-busy={estado !== "pronto"} />
    {estado === "entrando" && <p className="sans mt-2 text-center text-[13px] text-[var(--muted)]">Entrando…</p>}
    {erro && <p role="alert" className="sans mt-2 text-center text-[13px]">{erro}</p>}
  </div>;
}

function BotaoGoogleAntigo({ next }: { next: string }) {
  const [busy, setBusy] = useState(false);
  async function signIn() {
    setBusy(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) setBusy(false);
  }
  return <button type="button" onClick={signIn} disabled={busy} className="sans flex w-full items-center justify-center gap-3 rounded-full border border-[var(--ink)]/15 bg-white px-6 py-4 text-[15px] text-[#141110] shadow-[0_10px_30px_-18px_rgba(32,28,23,.45)] transition-all hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-18px_rgba(32,28,23,.55)] disabled:translate-y-0 disabled:opacity-60">
    <GoogleMark />
    {busy ? "Abrindo o Google…" : "Continuar com Google"}
  </button>;
}

export function GoogleButton({ next = "/conta" }: { next?: string }) {
  const [noSite, setNoSite] = useState(GOOGLE_NO_SITE);
  const voltarAoAntigo = useCallback(() => setNoSite(false), []);
  return noSite ? <BotaoGoogleNoSite next={next} quandoFalhar={voltarAoAntigo} /> : <BotaoGoogleAntigo next={next} />;
}

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  async function signOut() {
    await createClient().auth.signOut();
    router.push("/conta");
    router.refresh();
  }
  return <button type="button" onClick={signOut} className={className}>Sair</button>;
}

// Tells the client-only bits (like the first-purchase popup) that this visitor already has an account.
export function RememberAccount() {
  useEffect(() => {
    try {
      window.localStorage.setItem("merano-account-exists", "1");
    } catch {
      // Blocked storage: the popup may just show once more.
    }
  }, []);
  return null;
}
