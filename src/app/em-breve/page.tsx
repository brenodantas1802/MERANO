import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Cadeado } from "@/components/cadeado";
import Link from "next/link";
import { COOKIE_ACESSO, acessoValido, preVendaAtiva } from "@/lib/pre-venda";

export const metadata: Metadata = { title: "MERANNO | Coming soon", robots: { index: false, follow: false } };
// The phone's browser bars in the same wine as the page (.feltro).
export const viewport: Viewport = { themeColor: "#39000F" };

const INSTAGRAM = "https://www.instagram.com/merannoclothing/";

// What every page shows while the site is closed to anyone outside the team (the proxy swaps the content for this).
// It covers the whole screen, above the footer and the floating buttons of the root layout.
// Reading the cookies and the address first keeps this page rendered per visit: prerendered at build time (with the
// lock off) it would become a fixed redirect to "/", and a locked visitor would bounce between the two forever.
export default async function EmBreve({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [, jar] = await Promise.all([searchParams, cookies()]);
  if (!preVendaAtiva() || (await acessoValido(jar.get(COOKIE_ACESSO)?.value))) redirect("/");

  return <main className="feltro fixed inset-0 z-[1000] flex flex-col items-center justify-between overflow-y-auto px-6 pb-8 pt-10 text-center text-[var(--creme)]">
    <style>{"html,body{overflow:hidden}"}</style>
    <p className="label text-[13px] tracking-[.55em] text-[var(--latao)]">Meranno</p>

    <div className="flex flex-col items-center py-10">
      <Cadeado id="cadeado-tela" className="cadeado-balanco w-[clamp(104px,20vw,150px)]" />
      <h1 className="display mt-10 text-[clamp(3.4rem,12vw,8.5rem)] leading-[.88]">Coming soon.</h1>
      <div className="mt-7 h-px w-24 bg-[linear-gradient(90deg,transparent,var(--latao),transparent)]" />
    </div>

    <div className="flex items-center gap-8">
      <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="label inline-flex min-h-11 items-center text-[12px] text-[var(--creme)]/85 transition-colors hover:text-[var(--latao)]">Instagram</a>
      <Link href="/equipe" className="label inline-flex min-h-11 items-center text-[12px] text-[var(--creme)]/45 transition-colors hover:text-[var(--latao)]">Equipe</Link>
    </div>
  </main>;
}
