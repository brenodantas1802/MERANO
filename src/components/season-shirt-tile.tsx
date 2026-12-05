"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cheioPersonalizada, formatPrice, precoPersonalizada } from "@/lib/products";
import { CASA_STORIES, thumbOf } from "@/lib/shirt-stories";
import { ShirtStage } from "@/components/shirt-stage";

// Every 3.5 s the shirt turns to the next house print (owners, 2026-12-05).
const TROCA_MS = 3500;

// The custom tee in the space of one card, closing the home showcase (owners, 2026-12-05): the Personalizador's house
// prints on a 3D shirt that turns to the next one by itself, shown like a product, leading to the Personalizador. It
// replaced the full-width 3D section of the collection (SeasonShirt).
export function SeasonShirtTile() {
  const ref = useRef<HTMLElement>(null);
  const stories = CASA_STORIES;
  const [index, setIndex] = useState(0);
  const [visivel, setVisivel] = useState(false);
  const story = stories[index];
  const preco = precoPersonalizada();
  const cheio = cheioPersonalizada();

  // Only while on screen: warm the other prints once (so a turn never waits for a download), and keep turning.
  useEffect(() => {
    const tile = ref.current;
    if (!tile) return;
    let aquecido = false;
    const observador = new IntersectionObserver(([entrada]) => {
      setVisivel(entrada.isIntersecting);
      if (!entrada.isIntersecting || aquecido) return;
      aquecido = true;
      stories.slice(1).forEach((item) => { const image = new Image(); image.src = `${item.cutout.src}-${item.cutout.small}.webp`; image.decode().catch(() => undefined); });
    }, { rootMargin: "50% 0px" });
    observador.observe(tile);
    return () => observador.disconnect();
  }, [stories]);

  // A click on a thumbnail restarts the count (index changes, so the timer is set again).
  useEffect(() => {
    if (!visivel) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % stories.length), TROCA_MS);
    return () => window.clearTimeout(timer);
  }, [visivel, index, stories.length]);

  return <article ref={ref} className="relative">
    <div className="season-wash relative flex aspect-[.82] flex-col overflow-hidden">
      <Link href="/personalizar-estampa" aria-label="Criar a sua camiseta personalizada" className="flex min-h-0 flex-1 items-center justify-center px-[14%] pt-[9%]">
        <ShirtStage story={story} sizes="(min-width: 768px) 25vw, 40vw" alt={`Camiseta personalizada com a estampa ${story.print}`} className="w-full" />
      </Link>
      <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-full bg-[var(--vinho)] px-2.5 py-1 text-[11px] font-medium text-[var(--creme)]">Personalizada</span>
      {/* The house prints in one row: a click shows that one, and the 3.5 s count starts again from it. */}
      <div className="flex justify-center gap-1 pb-3 md:gap-1.5 md:pb-4">
        {stories.map((item, itemIndex) => {
          const active = itemIndex === index;
          return <button key={item.id} type="button" onClick={() => setIndex(itemIndex)} aria-label={`Ver a estampa ${item.print}`} aria-pressed={active} title={item.print} className={`relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-[#EFE9DF] p-0.5 transition-[opacity,box-shadow] duration-300 md:h-9 md:w-9 md:p-1 ${active ? "ring-2 ring-[var(--latao)] ring-offset-1 ring-offset-[var(--paper)]" : "opacity-70 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 200px thumbnails made for this row */}
            <img src={thumbOf(item)} alt="" width={200} height={200} loading="lazy" className="h-full w-full object-contain" />
          </button>;
        })}
      </div>
    </div>
    <div className="px-1 pb-6 pt-3.5">
      <h3 className="sans line-clamp-2 text-[11px] font-semibold uppercase leading-snug tracking-[.2em] text-[var(--ink)]">Camiseta personalizada</h3>
      <p className="sans mt-1.5 text-[11px] uppercase tracking-[.16em] text-[var(--ink)]">{cheio && <del className="mr-2 text-[var(--muted)]">{formatPrice(cheio)}</del>}{formatPrice(preco)}</p>
      <p className="sans mt-1 text-[12px] text-[var(--muted)]">{story.print} · <Link href="/personalizar-estampa" className="text-[var(--ink)] underline underline-offset-4">Crie a sua</Link></p>
    </div>
  </article>;
}
