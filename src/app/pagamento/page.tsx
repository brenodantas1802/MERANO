import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dadosSalvos } from "@/lib/dados-salvos";
import { NOME_PROVEDOR, provedor } from "@/lib/pagamento";
import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/publico";
import { validarCupom } from "@/lib/pedidos";
import { Pagamento } from "./pagamento-cliente";

export const metadata: Metadata = { title: "Pagamento | MERANNO", robots: { index: false, follow: false } };

// Read on every request, so connecting Asaas (ASAAS_API_KEY + redeploy) switches the page over, and the signed-in
// customer's saved details (last order) come filled in.
export const dynamic = "force-dynamic";

// The coupon in the welcome popup (/admin → Cupons, "Mostrar como pop-up") comes applied for the signed-in account
// while it still holds for its e-mail: for a first-purchase coupon, until the account's first paid order (owners,
// 2026-12-07: "cria uma conta e ganha 5% na primeira compra"). The order route checks it again when the order is placed.
async function cupomDeBoasVindas(email: string | undefined) {
  const admin = email ? createSecretClient() : null;
  if (!admin || !email) return null;
  const { data } = await admin.from("cupons").select("codigo").eq("boas_vindas", true).eq("ativo", true).maybeSingle();
  if (!data) return null;
  const resultado = await validarCupom(admin, data.codigo, email);
  return "cupom" in resultado ? resultado.cupom : null;
}

export default async function PaymentPage() {
  const atual = provedor();
  const { data: { user } } = await (await createClient()).auth.getUser().catch(() => ({ data: { user: null } }));
  // Buying needs an account (owners, 2026-12-05): browsing is open to anyone, the payment page is not.
  if (!user) redirect("/conta?next=/pagamento");
  const [salvos, boasVindas] = await Promise.all([dadosSalvos(user).catch(() => null), cupomDeBoasVindas(user.email).catch(() => null)]);
  return <Pagamento online={atual !== null} provedor={atual ? NOME_PROVEDOR[atual] : ""} salvos={salvos} cupomBoasVindas={boasVindas} />;
}
