"use client";

import { useActionState, useEffect } from "react";
import { entrarEquipe, type Resultado } from "./acoes";

// After access is granted: a full page load of "/" (not a client navigation), so the padlock animation runs.
function useEntrar(resultado: Resultado) {
  const ok = Boolean(resultado?.ok);
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load is the point: it runs SCRIPT_ENTRADA
  useEffect(() => { if (ok) window.location.assign("/"); }, [ok]);
}

// Shown when this browser already has access: a full load of "/" from here plays the padlock animation.
export function Entrando() {
  useEntrar({ ok: true });
  return <p className="display text-3xl">Abrindo o cadeado…</p>;
}

export function EntrarNoSite() {
  const [resultado, entrar, entrando] = useActionState(entrarEquipe, null);
  useEntrar(resultado);
  return <form action={entrar} className="mt-6">
    <button type="submit" disabled={entrando || resultado?.ok} className="btn-ouro press label flex h-[52px] w-full items-center justify-center rounded-full text-[13px] text-[var(--vinho)] disabled:opacity-70">{entrando || resultado?.ok ? "Abrindo…" : "Entrar no site"}</button>
    {resultado && "erro" in resultado && <p role="alert" className="sans mt-3 rounded-xl bg-[var(--vinho)]/10 px-4 py-3 text-[13px] text-[var(--vinho)]">{resultado.erro}</p>}
  </form>;
}
