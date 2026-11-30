import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Cadeado } from "@/components/cadeado";
import { GoogleButton, SignOutButton } from "@/components/auth-buttons";
import { createClient } from "@/lib/supabase/server";
import { ehAdmin } from "@/lib/admins";
import { COOKIE_ACESSO, acessoValido, preVendaAtiva } from "@/lib/pre-venda";
import { EntrarNoSite, Entrando } from "./formularios";

export const metadata: Metadata = { title: "MERANNO | Equipe", robots: { index: false, follow: false } };
// The phone's browser bars in the same wine as the page (.feltro).
export const viewport: Viewport = { themeColor: "#39000F" };

// The team's way into the closed site (since 2026-11-30): owners and administrators sign in with Google, the same
// rule as /admin, and "Entrar no site" gives this browser the access cookie. Anyone else sees that it's team only.
export default async function Equipe() {
  const [jar, supabase] = await Promise.all([cookies(), createClient()]);
  if (!preVendaAtiva()) redirect("/");
  const jaLiberado = await acessoValido(jar.get(COOKIE_ACESSO)?.value);
  const [{ data: { user } }, { data }] = await Promise.all([supabase.auth.getUser(), supabase.auth.getClaims()]);
  const daEquipe = !!user?.email && !!user.email_confirmed_at && (await ehAdmin(user.email, data?.claims.amr));
  const nome = String(user?.user_metadata.full_name ?? user?.user_metadata.name ?? "").split(" ")[0];

  return <main className="feltro fixed inset-0 z-[1000] overflow-y-auto text-[var(--creme)]">
    <style>{"html,body{overflow:hidden}"}</style>
    <div className="mx-auto flex min-h-full w-full max-w-md flex-col items-center px-6 pb-12 pt-10 text-center">
      <p className="label text-[13px] tracking-[.55em] text-[var(--latao)]">Meranno</p>
      <Cadeado id="cadeado-equipe" className="cadeado-balanco mt-10 w-[clamp(80px,18vw,108px)]" />
      <h1 className="display mt-8 text-[clamp(3rem,12vw,5.2rem)] leading-[.9]">Equipe.</h1>

      <div className="mt-8 w-full rounded-[2rem] bg-[var(--superficie)] p-6 text-left text-[var(--ink)] shadow-[0_30px_60px_-30px_rgba(12,2,6,.8)] md:p-8">
        {jaLiberado ? <Entrando /> : !user ? <>
          <p className="display text-3xl">Entre com o Google</p>
          <p className="sans mt-2 text-[14px] text-[var(--muted)]">Com o mesmo e-mail do painel.</p>
          <div className="mt-6"><GoogleButton next="/equipe" /></div>
        </> : daEquipe ? <>
          <p className="display text-3xl">Olá{nome ? `, ${nome}` : ""}.</p>
          <EntrarNoSite />
        </> : <>
          <p className="display text-3xl">Só para a equipe.</p>
          <p className="sans mt-2 text-[14px] text-[var(--muted)]">A conta <strong className="text-[var(--ink)]">{user.email}</strong> não é de um dono nem de um administrador. Administradores entram com o Google.</p>
          <div className="sans mt-5 flex justify-center text-[13px] text-[var(--muted)]"><SignOutButton className="underline underline-offset-4 hover:text-[var(--ink)]" /><span className="ml-1">e entrar com outra conta</span></div>
        </>}
      </div>
    </div>
  </main>;
}
