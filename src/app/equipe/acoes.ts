"use server";

import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { ehAdmin } from "@/lib/admins";
import { COOKIE_ACESSO, COOKIE_ENTRADA, assinarAcesso, opcoesCookieAcesso, opcoesCookieEntrada, preVendaAtiva } from "@/lib/pre-venda";

export type Resultado = { ok: true } | { ok: false; erro: string } | null;

// "Entrar no site": the signed-in account is checked again on the server (owner or administrator, through Google,
// the same rule as /admin) before this browser gets the signed access cookie and the one-shot cookie for the padlock
// animation. The page then does a full load of "/" so the animation plays.
export async function entrarEquipe(): Promise<Resultado> {
  if (!preVendaAtiva()) return { ok: true };
  const supabase = await createClient();
  const [{ data: { user } }, { data }] = await Promise.all([supabase.auth.getUser(), supabase.auth.getClaims()]);
  if (!user) return { ok: false, erro: "Entre com o Google primeiro." };
  if (!user.email || !user.email_confirmed_at || !(await ehAdmin(user.email, data?.claims.amr))) return { ok: false, erro: "Esta conta não é da equipe." };
  const secure = (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  const jar = await cookies();
  jar.set(COOKIE_ACESSO, await assinarAcesso(user.id), opcoesCookieAcesso(secure));
  jar.set(COOKIE_ENTRADA, "1", opcoesCookieEntrada(secure));
  return { ok: true };
}
