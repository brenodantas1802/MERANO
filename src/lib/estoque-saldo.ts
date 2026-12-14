import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSecretClient } from "@/lib/supabase/publico";
import { somarSaldos, type Saldos } from "@/lib/estoque";

// The stock balances for the shop (lib/estoque), read with the secret key (the table has RLS and no policies). Server only.
// A failed read gives null: the shop then blocks nothing and only logs it.
export async function lerSaldos(db: SupabaseClient | null = createSecretClient()): Promise<Saldos | null> {
  if (!db) return null;
  try {
    const { data, error } = await db.from("estoque_movimentos").select("peca, tamanho, quantidade").limit(20000);
    if (error) { console.error("estoque: leitura dos saldos falhou", error.message); return null; }
    return somarSaldos(data ?? []);
  } catch (erro) {
    console.error("estoque:", erro instanceof Error ? erro.message : erro);
    return null;
  }
}

// For the pages (sizes, "Esgotado", the feed): at most 60 s old. Orders always read fresh (lib/pedidos).
const lerCache = unstable_cache(async () => {
  const saldos = await lerSaldos();
  if (!saldos) throw new Error("sem saldos");
  return saldos;
}, ["estoque-saldos"], { tags: ["estoque"], revalidate: 60 });
export async function lerSaldosCache(): Promise<Saldos | null> {
  try { return await lerCache(); } catch { return null; }
}
