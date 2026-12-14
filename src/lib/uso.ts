"use client";
// Usage counting for Meranno Fit and the Personalizador (owners, 2026-12-14). An anonymous id kept on this device;
// the server keeps one row per person, tool, event and day and skips the owners. Never sends measurements.
const CHAVE = "meranno-visitante", USOU_FIT = "meranno-usou-fit";

export function visitante() {
  try {
    let id = localStorage.getItem(CHAVE);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(CHAVE, id); }
    return id;
  } catch { return null; }
}

export function registrarUso(ferramenta: "fit" | "personalizador" | "pedido", evento: string, origem?: string, dados?: Record<string, unknown>) {
  const id = visitante();
  if (!id) return;
  if (ferramenta === "fit" && evento === "preencheu") { try { localStorage.setItem(USOU_FIT, "1"); } catch { /* ignore */ } }
  fetch("/api/uso", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitante: id, ferramenta, evento, origem, dados }) }).catch(() => {});
}

export function usouFit() { try { return localStorage.getItem(USOU_FIT) === "1"; } catch { return false; } }
