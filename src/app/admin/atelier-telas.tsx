"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { TELAS_ATELIER } from "./atelier/telas";

// The Atelier set (owners, 2026-12-07: "adicione esses templates novos la no painel de admin pra eu ver"): the shop
// drawn as an app, page by page, from the design canvas. Each card shows the top of the real page, served to owners
// only by /admin/atelier/<pagina>, shrunk to the card; "Abrir" shows it full size in a new tab. Nothing here is the shop.
type Tela = (typeof TELAS_ATELIER)[number];

function Miniatura({ tela }: { tela: Tela }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setEscala(el.clientWidth / tela.largura);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [tela.largura]);
  const celular = tela.largura < 600;
  return <div ref={caixa} className={`relative w-full overflow-hidden rounded-[16px] bg-[#EBEBE9] ring-1 ring-[var(--line)] ${celular ? "aspect-[390/600]" : "aspect-[16/11]"}`}>
    {escala > 0 && <iframe src={`/admin/atelier/${tela.slug}`} title={`Atelier · ${tela.titulo}`} loading="lazy" tabIndex={-1} aria-hidden
      className="pointer-events-none absolute left-0 top-0 origin-top-left border-0"
      style={{ width: tela.largura, height: tela.altura, transform: `scale(${escala})` }} />}
  </div>;
}

export function AtelierTelas() {
  return <section className="adm-vidro mt-4 p-4 md:p-5" aria-labelledby="atelier-titulo">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 id="atelier-titulo" className="text-[20px] font-medium tracking-[-.01em]">Atelier · a loja como app, tela por tela</h3>
        <p className="mt-1 max-w-2xl text-[13px] text-[var(--muted)]">As 12 telas do canvas no visual deste painel: menu lateral de vidro, cartões brancos e um cartão escuro por página. O que ainda não existe aparece entre colchetes. Clique em Abrir para ver a tela inteira.</p>
      </div>
      <span className="adm-pilula adm-pilula-suave">12 telas</span>
    </div>
    <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {TELAS_ATELIER.map((tela) => <li key={tela.slug} className="flex flex-col gap-2">
        <Miniatura tela={tela} />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] font-medium">{tela.titulo}</span>
          <a href={`/admin/atelier/${tela.slug}`} target="_blank" rel="noopener noreferrer" className="adm-botao inline-flex items-center gap-1.5 text-[13px]">Abrir <ExternalLink size={13} /></a>
        </div>
      </li>)}
    </ul>
  </section>;
}
