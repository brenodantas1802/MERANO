import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { acessoAtual } from "@/lib/personalizador-acesso-servidor";
import { acessoRestrito } from "@/lib/personalizador-acesso";
import { PersonalizadorAbertura } from "./personalizador-abertura";
import { PersonalizadorManutencao } from "./personalizador-manutencao";
import { createClient } from "@/lib/supabase/server";
import { isOwnerSession } from "@/lib/owners";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Personalizador | MERANNO",
  description: "Monte a sua camiseta MERANNO: escolha modelagem, cores e a escrita da frente, e crie a estampa das costas conversando com a nossa IA.",
};

// The Personalizador is the programmer's app (public/personalizador), kept as he wrote it, under the store's header,
// plus the store's "Enviar para validação" (public/personalizador/js/meranno-compra.js). Who sees it is decided here, on
// the server (lib/personalizador-acesso): the editor, "entre para criar", or "Coming soon".
// The countdown starts from the server clock (the page is rendered on every request).
const horaDoServidor = () => Date.now();

// Owners, 2026-12-12: PERSONALIZADOR_MANUTENCAO=1 pauses the Personalizador (only this page) while the new one goes in.
// Owners signed in through Google (OWNER_EMAILS) still see the editor, to test it before it reopens (2026-12-14).
const emManutencao = () => process.env.PERSONALIZADOR_MANUTENCAO === "1";
async function donoTestando() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return false;
  const { data } = await supabase.auth.getClaims();
  return isOwnerSession(user.email, data?.claims.amr);
}

export default async function PersonalizadorPage() {
  if (emManutencao() && !(await donoTestando())) return <main>
    <SiteHeader />
    <PersonalizadorManutencao />
  </main>;
  const acesso = await acessoAtual();
  return <main>
    <SiteHeader />
    <PersonalizadorAbertura agoraServidor={horaDoServidor()} acesso={acesso} restrito={acessoRestrito()} />
  </main>;
}
