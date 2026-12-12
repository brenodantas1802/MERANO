import Link from "next/link";

const INSTAGRAM = "https://www.instagram.com/merannoclothing/";

// Owners, 2026-12-12: shown in place of the Personalizador while the new version goes in
// (PERSONALIZADOR_MANUTENCAO=1 in Vercel, read in page.tsx). The rest of the store stays open.
export function PersonalizadorManutencao() {
  return <section className="flex min-h-[calc(100svh-64px)] items-center justify-center bg-[var(--gelo)] px-6 py-16 text-center">
    <div className="flex max-w-[560px] flex-col items-center">
      <p className="label text-[12px] text-[var(--muted)]">Personalizador · em ajustes</p>
      <h1 className="display mt-5 text-[clamp(2.6rem,8vw,4.5rem)] text-[var(--ink)]">Estamos deixando o Personalizador ainda melhor.</h1>
      <p className="mt-6 text-[17px] leading-relaxed text-[var(--muted)]">
        Ouvimos cada sugestão de quem já criou com a gente e estamos ajustando os detalhes.
        Em breve ele volta, mais simples e mais completo.
      </p>
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link href="/shop" className="inline-flex min-h-12 items-center rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--paper)]">Ver a loja</Link>
        <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center rounded-full border border-[var(--line)] bg-[var(--paper)] px-7 text-[15px] font-medium text-[var(--ink)]">Acompanhar no Instagram</a>
      </div>
    </div>
  </section>;
}
