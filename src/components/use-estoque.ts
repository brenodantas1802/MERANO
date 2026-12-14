"use client";
import { useEffect, useState } from "react";
import type { Saldos } from "@/lib/estoque";

// The stock balances in the browser (api/estoque), fetched once per page view and shared by every card. Until they
// arrive, or if they fail, nothing is blocked: the order is checked again on the server anyway.
let pedido: Promise<Saldos | null> | null = null;
const buscar = () => (pedido ??= fetch("/api/estoque").then((r) => (r.ok ? r.json() : null)).then((d) => d?.saldos ?? null).catch(() => null));
export function useEstoque(): Saldos | null {
  const [saldos, setSaldos] = useState<Saldos | null>(null);
  useEffect(() => { let vivo = true; buscar().then((s) => { if (vivo) setSaldos(s); }); return () => { vivo = false; }; }, []);
  return saldos;
}
