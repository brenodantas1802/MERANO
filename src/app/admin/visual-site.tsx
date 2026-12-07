"use client";

import { useState } from "react";
import { Maximize2, Minimize2, Search, ShoppingBag } from "lucide-react";
import { LogoNome, LogoSimbolo } from "@/components/logo-meranno";
import { AtelierTelas } from "./atelier-telas";

// Ideas for the shop's look after the launch (owners, 2026-12-07: "várias opções novas de templates ... pra gente
// talvez conversar sobre mudar futuramente"). Drawings only: nothing here touches the shop. Each preview is a small
// home page built with the real tees and prices, sized in container units (admin.css, .tpl) so it scales with its card.

export type ProdutoVisual = { nome: string; imagem: string; preco: string };

const R = "/imagens/merano-assets/recortes";
export const PRODUTOS_VISUAL: Omit<ProdutoVisual, "preco">[] = [
  { nome: "Amore Black", imagem: `${R}/amore-black-600.webp` },
  { nome: "Amore White", imagem: `${R}/amore-white-600.webp` },
  { nome: "Riviera", imagem: `${R}/riviera-600.webp` },
  { nome: "Arancia", imagem: `${R}/arancia-certa-600.webp` },
];
const NAV = ["Shop", "Coleções", "Personalizar", "Sobre nós"];

/* eslint-disable @next/next/no-img-element -- small static previews, not the shop */
function Nav({ escuro }: { escuro?: boolean }) {
  return <header className={`tpl-nav ${escuro ? "tpl-nav-escura" : ""}`}>
    <LogoNome className="tpl-logo" />
    <nav>{NAV.map((item) => <span key={item}>{item}</span>)}</nav>
    <span className="tpl-sacola"><ShoppingBag /></span>
  </header>;
}

// A: light grey, frosted cards, one dark card for the highlight (the panel's own look, on the shop).
function VidroClaro({ produtos }: { produtos: ProdutoVisual[] }) {
  return <div className="tpl tpl-a">
    <Nav />
    <div className="ta-topo">
      <div className="ta-texto">
        <p className="tpl-sobre">Summer Collection 01</p>
        <h4>Camisetas Meranno</h4>
        <p className="tpl-fino">5 estampas · do P ao GG</p>
        <div className="tpl-botoes"><span className="tpl-botao-escuro">Ver a coleção</span><span className="tpl-botao">Personalizar</span></div>
      </div>
      <div className="ta-destaque"><img src={produtos[0].imagem} alt="" /><div><p>{produtos[0].nome}</p><p className="tpl-fino">{produtos[0].preco}</p></div></div>
    </div>
    <div className="ta-grade">{produtos.slice(1).map((p) => <div key={p.nome} className="ta-card"><img src={p.imagem} alt="" /><p>{p.nome}</p><p className="tpl-fino">{p.preco}</p></div>)}</div>
  </div>;
}

// B: the same idea at night: black, graphite tiles, the light tile as the highlight, in a bento grid.
function Grafite({ produtos }: { produtos: ProdutoVisual[] }) {
  return <div className="tpl tpl-b">
    <Nav escuro />
    <div className="tb-bento">
      <div className="tb-grande"><p className="tpl-sobre">Summer Collection 01</p><h4>{produtos[2].nome}</h4><p className="tpl-fino">{produtos[2].preco}</p><img src={produtos[2].imagem} alt="" /></div>
      <div className="tb-claro"><p className="tpl-sobre">Personalizar</p><h5>Sua estampa, do P ao GG</h5><span className="tpl-botao-escuro">Começar</span></div>
      <div className="tb-tile"><img src={produtos[0].imagem} alt="" /><p>{produtos[0].nome}</p><p className="tpl-fino">{produtos[0].preco}</p></div>
      <div className="tb-tile"><img src={produtos[3].imagem} alt="" /><p>{produtos[3].nome}</p><p className="tpl-fino">{produtos[3].preco}</p></div>
      <div className="tb-tile tb-provador"><p className="tpl-sobre">Provador</p><p>Veja a peça em você</p></div>
    </div>
  </div>;
}

// C: the shop as an app, like the panel: a side menu, a big title, filters and the tees as a list.
function Catalogo({ produtos }: { produtos: ProdutoVisual[] }) {
  return <div className="tpl tpl-c"><div className="tc-grade">
    <aside className="tc-lado">
      <LogoSimbolo className="tc-simbolo" />
      <p className="tc-grupo">Loja</p>
      {["Início", "Coleção 01", "Estampas da casa", "Personalizar", "Provador"].map((item, i) => <span key={item} className={`tc-item ${i === 1 ? "tc-ativo" : ""}`}>{item}</span>)}
      <p className="tc-grupo">Meranno</p>
      {["Sobre nós", "Trocas", "Minha conta"].map((item) => <span key={item} className="tc-item">{item}</span>)}
      <div className="tc-carrinho"><p className="tpl-fino">Carrinho</p><p>2 peças</p><p className="tpl-fino">{produtos[0].preco} cada</p></div>
    </aside>
    <main className="tc-meio">
      <p className="tpl-fino">Loja / Coleção 01</p>
      <h4>Coleção 01</h4>
      <div className="tc-filtros"><span className="tc-chip-ativo">Todas · 5</span><span>Pretas</span><span>Brancas</span><span>Personalizada</span><span className="tc-busca"><Search /> Buscar</span></div>
      <div className="tc-lista">{produtos.map((p) => <div key={p.nome} className="tc-linha"><img src={p.imagem} alt="" /><p>{p.nome}</p><p className="tpl-fino">Regular</p><span className="tc-tamanhos">{["P", "M", "G", "GG"].map((t) => <i key={t}>{t}</i>)}</span><p>{p.preco}</p><span className="tpl-botao-escuro">Adicionar</span></div>)}</div>
    </main>
  </div></div>;
}

// D: today's quiet catalogue, with the panel's rounded corners and frosted price tags over real photos.
function Editorial({ produtos }: { produtos: ProdutoVisual[] }) {
  return <div className="tpl tpl-d">
    <Nav />
    <div className="td-foto"><img src="/imagens/vida/praia-riviera.jpg" alt="" /><div className="td-etiqueta"><p className="tpl-sobre">Summer Collection 01</p><p>Riviera · {produtos[2].preco}</p></div></div>
    <div className="td-grade">{[produtos[0], produtos[1], produtos[3]].map((p) => <div key={p.nome} className="td-card"><img src={p.imagem} alt="" /><span className="td-preco">{p.nome} · {p.preco}</span></div>)}</div>
  </div>;
}
/* eslint-enable @next/next/no-img-element */

const OPCOES = [
  { id: "a", nome: "Vidro claro", Desenho: VidroClaro, texto: "Fundo cinza bem claro, cartões brancos meio transparentes e um cartão escuro para a peça em destaque. É o visual deste painel levado para a loja.", muda: ["Menu em uma barra arredondada", "Peças em cartões, não soltas na página", "Um destaque escuro por página"] },
  { id: "b", nome: "Grafite", Desenho: Grafite, texto: "A mesma ideia no escuro: preto, blocos grafite e um bloco claro chamando para o Personalizador. As camisetas aparecem em blocos de tamanhos diferentes.", muda: ["Site escuro por padrão", "Página inicial em blocos (bento)", "Personalizador e Provador como blocos da home"] },
  { id: "c", nome: "Loja como app", Desenho: Catalogo, texto: "A loja vira um app, como o painel: menu do lado, título grande, filtros em pílulas e as camisetas em lista, com os tamanhos já à mostra.", muda: ["Menu lateral no computador", "Comprar sem abrir a página da peça", "Carrinho sempre à vista"] },
  { id: "d", nome: "Editorial", Desenho: Editorial, texto: "O mais perto do site de hoje: fotos grandes e pouco texto, só que com cantos arredondados e etiquetas de preço de vidro por cima das fotos.", muda: ["Foto de verdade no topo", "Preço flutuando sobre a peça", "Mantém o jeito atual da marca"] },
] as const;

export function VisualSite({ precos }: { precos: Record<string, string> }) {
  const [grande, setGrande] = useState<string | null>(null);
  const produtos = PRODUTOS_VISUAL.map((p) => ({ ...p, preco: precos[p.nome] ?? "R$ 180" }));
  return <div>
    <p className="max-w-2xl text-[14px] text-[var(--muted)]">Quatro caminhos para depois do lançamento, desenhados com as camisetas e os preços de agora, e embaixo o Atelier, a loja inteira no visual deste painel. Nada aqui muda a loja: é só para vocês compararem e escolherem com calma.</p>
    <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-2">
      {OPCOES.map(({ id, nome, Desenho, texto, muda }) => <section key={id} className={`adm-vidro p-4 md:p-5 ${grande === id ? "xl:col-span-2" : ""}`}>
        <div className="tpl-moldura"><div className="tpl-barra" aria-hidden><i /><i /><i /><span>merannoclothing.com.br</span></div><Desenho produtos={produtos} /></div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div><h3 className="text-[20px] font-medium tracking-[-.01em]">{nome}</h3><p className="mt-1 max-w-xl text-[13px] text-[var(--muted)]">{texto}</p></div>
          <button type="button" onClick={() => setGrande(grande === id ? null : id)} aria-label={grande === id ? `Diminuir ${nome}` : `Ver ${nome} maior`} className="adm-icone max-xl:hidden">{grande === id ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
        </div>
        <ul className="mt-3 flex flex-wrap gap-1.5">{muda.map((item) => <li key={item} className="adm-pilula adm-pilula-suave">{item}</li>)}</ul>
      </section>)}
    </div>
    <AtelierTelas />
  </div>;
}
