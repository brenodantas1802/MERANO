import { unstable_cache } from "next/cache";
import { createSecretClient } from "@/lib/supabase/publico";

// The welcome popup (components/first-purchase-popup) only exists while one active coupon is marked "Mostrar como
// pop-up" in /admin → Cupons (column boas_vindas). With none marked, no popup at all (owners, 2026-12-06: it used to
// open for everyone even with no coupon). Server only.
export const TAG_CUPOM_POPUP = "cupom-popup";

// What the popup may show before the e-mail: the discount, not the code (the code comes from /api/cupom after the
// e-mail). "chave" (when the coupon was created) tells coupons apart, so a visitor who closed one popup still sees the
// next coupon the owners put there.
export type CupomPopup = { percentual: number; primeiraCompra: boolean; chave: string };

// Cached and tagged: every coupon action in admin/pedidos-acoes expires it, and it is read again every 5 minutes anyway.
// A failed read throws, so it isn't cached.
const lerCupom = unstable_cache(async (): Promise<CupomPopup | null> => {
  const db = createSecretClient();
  if (!db) return null;
  const { data, error } = await db.from("cupons").select("percentual, primeira_compra, criado_em").eq("boas_vindas", true).eq("ativo", true).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? { percentual: Number(data.percentual), primeiraCompra: Boolean(data.primeira_compra), chave: String(data.criado_em) } : null;
}, ["cupom-popup"], { tags: [TAG_CUPOM_POPUP], revalidate: 300 });

export async function cupomDoPopupAtual(): Promise<CupomPopup | null> {
  try {
    return await lerCupom();
  } catch (erro) {
    console.error("cupomDoPopupAtual failed:", erro instanceof Error ? erro.message : erro);
    return null;
  }
}
