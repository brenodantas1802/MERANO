import { createClient } from "@/lib/supabase/server";
import { decidirAcesso, respostaSemAcesso, type AcessoPersonalizador } from "@/lib/personalizador-acesso";

// The same Personalizador access rule (lib/personalizador-acesso) for pages and route handlers, read from the
// signed-in session. The proxy already turns people away; this checks again where the money is spent.
export async function acessoAtual(): Promise<AcessoPersonalizador> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return decidirAcesso(data?.claims.email as string | undefined);
}

export async function bloqueioAcesso(): Promise<Response | null> {
  return respostaSemAcesso(await acessoAtual());
}
