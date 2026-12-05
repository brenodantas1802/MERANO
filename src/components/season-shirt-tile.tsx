"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/products";
import { SHIRT_STORIES, thumbOf } from "@/lib/shirt-stories";
import { ShirtStage } from "@/components/shirt-stage";

// The 3D shirt in the space of one card, closing the home showcase (owners, 2026-12-05): it replaced the full-width
// section (SeasonShirt) and opens on the heart. The shirt leans toward the mouse and turns to the next piece from the
// row of thumbnails; underneath, the name and a link to the piece, where a card has its name and price.
export function SeasonShirtTile({ products }: { products: Product[] }) {
  const ref = useRef<HTMLElement>(null);
  const stories = products.flatMap((product) => SHIRT_STORIES.filter((story) => story.id === product.id));
  const [index, setIndex] = useState(0);
  const story = stories[index];
  const product = products.find((item) => item.id === story.id)!;

  // Warm the other shirts once the tile comes near, so a switch never waits for a download (as in SeasonShirt).
  useEffect(() => {
    const tile = ref.current;
    if (!tile) return;
    const warm = () => stories.slice(1).forEach((item) => { const image = new Image(); image.src = `${item.cutout.src}-${item.cutout.small}.webp`; image.decode().catch(() => undefined); });
    const observador = new IntersectionObserver(([entrada]) => {
      if (!entrada.isIntersecting) return;
      observador.disconnect();
      warm();
    }, { rootMargin: "100% 0px" });
    observador.observe(tile);
    return () => observador.disconnect();
  }, [stories]);

  return <article ref={ref} className="relative">
    <div className="season-wash relative flex aspect-[.82] flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 items-center justify-center px-[12%] pt-[8%]">
        <ShirtStage story={story} sizes="(min-width: 768px) 25vw, 40vw" alt={`Camiseta ${product.name}, verso`} className="w-full" />
      </div>
      {/* Every shirt in one still row (owners, 2026-11-22: no half circle at the edge, all five fit). */}
      <div className="flex justify-center gap-1.5 pb-3 md:gap-2 md:pb-4">
        {stories.map((item, itemIndex) => {
          const itemProduct = products.find((candidate) => candidate.id === item.id)!;
          const active = itemIndex === index;
          return <button key={item.id} type="button" onClick={() => setIndex(itemIndex)} aria-label={`Ver ${itemProduct.name} em 3D`} aria-pressed={active} title={itemProduct.name} className={`relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-[#EFE9DF] p-0.5 transition-[opacity,box-shadow] duration-300 md:h-10 md:w-10 md:p-1 ${active ? "ring-2 ring-[var(--latao)] ring-offset-1 ring-offset-[var(--paper)] md:ring-offset-2" : "opacity-70 hover:opacity-100"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- 200px thumbnails made for this row */}
            <img src={thumbOf(item)} alt="" width={200} height={200} loading="lazy" className="h-full w-full object-contain" />
          </button>;
        })}
      </div>
    </div>
    <div className="px-1 pb-6 pt-3.5">
      <h3 className="sans line-clamp-2 text-[11px] font-semibold uppercase leading-snug tracking-[.2em] text-[var(--ink)]">{product.name} <span className="font-normal text-[var(--muted)]">· em 3D</span></h3>
      <Link href={`/produto/${product.id}`} className="sans mt-1.5 inline-flex text-[11px] uppercase tracking-[.16em] text-[var(--ink)] underline underline-offset-4">Ver a peça</Link>
    </div>
  </article>;
}
