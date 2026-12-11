"use client";

import { useEffect, useRef, useState } from "react";
import { precoPersonalizada, TAMANHOS_PERSONALIZADA } from "@/lib/products";
import { useCart } from "@/components/cart-provider";

// The programmer's Personalizador in an iframe. "Enviar para validação" in there (js/meranno-compra.js) saves the
// creation on the server for the team to check (owners, 2026-12-05); an approved one is bought from Minha conta. A house
// print as it came goes straight to the cart instead (below).
// Every "Personalizar estampa" and "Criar a minha" opens the editor itself (owners, 2026-12-06: "clicou, já vai"): the
// "Começar" screen that stood before it went.

const ALTURA = "h-[calc(100svh-var(--header-h,64px))]";

// A house print bought in the editor (js/meranno-compra.js, owners 2026-12-06) arrives here already approved by the
// server, to go in the cart. Only messages from this page's own frame count; the order checks the piece again.
const AMOSTRA = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="82" height="100"><rect width="82" height="100" fill="#EFEBE4"/></svg>')}`;
type ParaOCarrinho = { tipo: "meranno:carrinho"; criacaoId: string; tamanho: string; modelagem: string; cor: string; imagem: string };
function paraOCarrinho(dados: unknown): dados is ParaOCarrinho {
  const d = dados as Partial<ParaOCarrinho> | null;
  return !!d && d.tipo === "meranno:carrinho" && typeof d.criacaoId === "string" && /^[0-9a-f-]{36}$/.test(d.criacaoId)
    && (TAMANHOS_PERSONALIZADA as readonly string[]).includes(d.tamanho ?? "") && typeof d.modelagem === "string" && d.modelagem.length <= 30
    && typeof d.cor === "string" && d.cor.length <= 40 && typeof d.imagem === "string" && d.imagem.length <= 400_000;
}

export function PersonalizadorFrame() {
  const frame = useRef<HTMLIFrameElement>(null);
  const { addItem, openDrawer } = useCart();
  useEffect(() => {
    function receber(evento: MessageEvent) {
      if (evento.origin !== window.location.origin || evento.source !== frame.current?.contentWindow || !paraOCarrinho(evento.data)) return;
      const { criacaoId, tamanho, modelagem, cor, imagem } = evento.data;
      addItem({ id: `criacao-${criacaoId}`, criacaoId, name: `Personalizada · ${modelagem}`, price: precoPersonalizada(), size: tamanho, fit: modelagem, color: cor, image: imagem.startsWith("data:image/jpeg;base64,") ? imagem : AMOSTRA });
      openDrawer();
    }
    window.addEventListener("message", receber);
    return () => window.removeEventListener("message", receber);
  }, [addItem, openDrawer]);
  const [pronto, setPronto] = useState(false);
  // A frame that finished loading before React was ready never fires onLoad here (seen on phones, 2026-12-10): check it.
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.location.href.includes("/personalizador/")) setPronto(true);
  }, []);

  return <div className={`relative ${ALTURA}`}>
    {!pronto && <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-[var(--muted)]">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--latao)] border-t-transparent" aria-hidden />
      <span className="sans text-[12px] uppercase tracking-[.16em]">Abrindo o Personalizador…</span>
    </div>}
    <iframe ref={frame} src="/personalizador/index.html" onLoad={() => setPronto(true)} data-preco={precoPersonalizada()} title="Personalizador MERANNO" allow="fullscreen; clipboard-write" className={`block h-full w-full border-0 transition-opacity duration-300 ${pronto ? "opacity-100" : "opacity-0"}`} />
  </div>;
}
