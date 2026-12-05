"use client";

import { Check } from "lucide-react";
import { useState } from "react";

// The share icon the owners picked (2026-12-05): an arrow rising out of a rounded box, like the phone's own share
// button. The arrow lifts a little on hover.
function IconeCompartilhar({ size }: { size: number }) {
  return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.5 8.5h-1A2.5 2.5 0 0 0 5 11v8a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 19v-8a2.5 2.5 0 0 0-2.5-2.5h-1" />
    <g className="transition-transform duration-200 ease-out group-hover:-translate-y-[1.5px]">
      <path d="M12 15.5V2.75" />
      <path d="M8 6.5l4-4 4 4" />
    </g>
  </svg>;
}

export function ShareButton({ title, className, iconOnly = false, size = 22 }: { title: string; className?: string; iconOnly?: boolean; size?: number }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // usuário cancelou o compartilhamento
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // navegador negou acesso à área de transferência
    }
  }

  return (
    <button type="button" onClick={share} aria-label={copied ? "Link copiado" : "Compartilhar"} title={copied ? "Link copiado" : "Compartilhar"} className={`group sans flex items-center gap-2 text-[11px] uppercase tracking-[.12em] text-[var(--muted)] transition-colors hover:text-[var(--ink)] ${className ?? ""}`}>
      {copied ? <Check aria-hidden size={size} strokeWidth={1.75} /> : <IconeCompartilhar size={size} />}
      {!iconOnly && (copied ? "Link copiado" : "Compartilhar")}
      {iconOnly && <span role="status" className="sr-only">{copied ? "Link copiado" : ""}</span>}
    </button>
  );
}
