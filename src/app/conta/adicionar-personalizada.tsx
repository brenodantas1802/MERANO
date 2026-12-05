"use client";

import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { precoCurto, precoPersonalizada } from "@/lib/products";

// The cart keeps a small copy of the mockup (the signed link expires in an hour): drawn on a canvas at 360 px. If the
// picture can't be read, a plain swatch of the tee's colour stands in.
async function miniatura(foto: string | null, fundo: string) {
  const amostra = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="82" height="100"><rect width="82" height="100" fill="${fundo.replace(/[^#0-9a-zA-Z(),. %]/g, "")}"/></svg>`)}`;
  if (!foto) return amostra;
  try {
    const imagem = new Image();
    imagem.crossOrigin = "anonymous";
    imagem.src = foto;
    await imagem.decode();
    const escala = Math.min(1, 360 / Math.max(imagem.naturalWidth, imagem.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imagem.naturalWidth * escala);
    canvas.height = Math.round(imagem.naturalHeight * escala);
    canvas.getContext("2d")!.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return amostra;
  }
}

export function AdicionarPersonalizada({ id, tamanho, modelagem, cor, foto, fundo }: { id: string; tamanho: string; modelagem: string; cor: string; foto: string | null; fundo: string }) {
  const { items, addItem, openDrawer } = useCart();
  const [ocupado, setOcupado] = useState(false);
  const linha = `criacao-${id}`;
  const noCarrinho = items.some((item) => item.id === linha);

  async function adicionar() {
    if (noCarrinho) return openDrawer();
    setOcupado(true);
    const image = await miniatura(foto, fundo);
    addItem({ id: linha, criacaoId: id, name: `Personalizada · ${modelagem}`, price: precoPersonalizada(), size: tamanho, fit: modelagem, color: cor, image });
    setOcupado(false);
    openDrawer();
  }

  return (
    <button type="button" onClick={adicionar} disabled={ocupado} className="label mt-2 flex h-11 w-full items-center justify-center bg-[var(--ink)] px-4 text-[12px] text-[var(--paper)] transition-opacity hover:opacity-85 disabled:opacity-50">
      {noCarrinho ? "Ver no carrinho" : ocupado ? "Adicionando…" : `Adicionar ao carrinho · ${precoCurto(precoPersonalizada())}`}
    </button>
  );
}
