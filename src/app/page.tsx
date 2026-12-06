import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { formatPrice, getProduct, precoPersonalizada, type Product } from "@/lib/products";
import { usarPrecos } from "@/lib/precos-servidor";
import { SiteHeader } from "@/components/site-header";
import { HeroTopo } from "@/components/hero-topo";
import { SeasonShirtTile } from "@/components/season-shirt-tile";
import { ProductShelf } from "@/components/product-shelf";
import { BeforeAfter, MODELO_VESTIDO } from "@/components/try-on-visuals";
import { FOTOS_VIDA, VidaReal } from "@/components/vida-real";
import { JsonLd } from "@/components/json-ld";
import { DADOS_DA_MARCA } from "@/lib/seo";

// The home is the one address for the brand: Google gets its names, logo and Instagram from here (lib/seo).
export const metadata: Metadata = { alternates: { canonical: "/" } };

// The home showcase (owners, 2026-12-05): every tee. The first row as before (Amore Black, Arancia, Riviera); under it
// Amore White and Why not, and in the last space the custom tee: the Personalizador's house prints on a 3D shirt.
const VITRINE = ["amore-black", "arancia", "riviera", "amore-white", "why-not"];

// The two halves at the end of the home, Provador then Personalizador (owners, 2026-12-06, after the Parla site): a
// full-height picture on one side and, on a beige half, the title, three small cards and a dark button. They replaced
// two black banners the owners found heavy; what they liked stays: the model changing tees and the big tennis tee.
const BOTAO = "label press inline-flex h-12 items-center justify-center bg-[var(--ink)] px-9 text-[12px] text-[var(--paper)] transition-opacity hover:opacity-85";
const CARTAO = "relative block aspect-[3/4] overflow-hidden bg-[var(--bege-fundo)]";

function BannerProvador() {
  const passos = [
    { titulo: "Escolha a estampa", visual: <Image src="/imagens/merano-assets/recortes/amore-black-600.webp" alt="" fill sizes="(min-width: 768px) 14vw, 30vw" className="object-contain p-2" /> },
    { titulo: "Envie sua foto", visual: <Image src="/imagens/merano-assets/provador/modelo.webp" alt="" fill sizes="(min-width: 768px) 14vw, 30vw" className="object-cover object-top" /> },
    { titulo: "Compare o antes e o depois", visual: <span className="absolute inset-0"><BeforeAfter className="h-full w-full" /></span> },
  ];
  return <section className="mt-12 grid md:mt-16 md:grid-cols-2">
    {/* The model as photographed on the left half and wearing our tees in turn on the right. */}
    <div className="relative aspect-[4/5] md:order-2 md:aspect-auto md:min-h-[760px]">
      <div className="absolute inset-0"><BeforeAfter vestidos={MODELO_VESTIDO} rotulo className="h-full w-full" /></div>
      <span className="label absolute left-4 top-4 bg-[rgba(255,255,255,.9)] px-2.5 py-1 text-[10px] text-[#141110]">Antes</span>
      <span className="label absolute right-4 top-4 bg-[rgba(255,255,255,.9)] px-2.5 py-1 text-[10px] text-[#141110]">Depois</span>
    </div>
    <div className="flex flex-col justify-center bg-[var(--bege)] px-6 py-12 md:order-1 md:px-14 md:py-16 lg:px-20">
      <p className="label text-[12px] text-[var(--muted)]">Provador virtual</p>
      <h2 className="display mt-2 text-[clamp(2.6rem,6vw,5rem)] leading-[.95]">Veja em você.</h2>
      <p className="sans mt-4 max-w-sm text-[15px] text-[var(--muted)]">A sua foto vestindo a nossa camiseta, antes de comprar.</p>
      <ol className="mt-8 grid grid-cols-3 gap-2 md:gap-3">
        {passos.map((passo, indice) => <li key={passo.titulo}>
          <span className={CARTAO} aria-hidden>{passo.visual}</span>
          <p className="sans mt-2 text-[12px] leading-snug md:text-[13px]"><span className="text-[var(--muted)]">{indice + 1}.</span> {passo.titulo}</p>
        </li>)}
      </ol>
      <Link href="/provador" className={`${BOTAO} mt-9 self-start`}>Experimentar</Link>
    </div>
  </section>;
}

// The Personalizador as it looks: the tee with its print selected (the dashed frame and the corner handle of the editor),
// the Costas/Frente switch and some of the fabric colours. Light like the editor, in both themes.
const CORES_TECIDO = ["#F6F2E6", "#0A0A0A", "#31426B", "#4D5D55", "#5C3A29"];
function TelaPersonalizador() {
  return <div className="w-full max-w-[540px] overflow-hidden rounded-[12px] bg-white text-[#141110] shadow-[0_30px_60px_-30px_rgba(20,17,16,.35)]">
    <div className="flex items-center justify-between gap-3 border-b border-[#ECE8E1] px-3 py-2.5 md:px-4 md:py-3">
      <span className="sans flex rounded-full bg-[#F3F0EA] p-1 text-[10px] uppercase tracking-[.12em] md:text-[11px]">
        <span className="rounded-full bg-white px-3 py-1 shadow-sm">Costas</span>
        <span className="px-3 py-1 text-[#6B6560]">Frente</span>
      </span>
      <span className="sans text-[10px] uppercase tracking-[.12em] text-[#6B6560] md:text-[11px]">Oversized · Off White</span>
    </div>
    <div className="relative mx-auto aspect-[1000/1088] w-[94%]">
      <Image src="/imagens/merano-assets/recortes/casa-match-point-1000.webp" alt="Camiseta oversized off white com a estampa Match Point nas costas, aberta no Personalizador" fill sizes="(min-width: 768px) 40vw, 90vw" className="object-contain" />
      <span aria-hidden className="absolute border border-dashed border-[#BA9654]" style={{ left: "31%", top: "22.5%", width: "42%", height: "49.5%" }}>
        <span className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-[#551E2B] shadow" />
      </span>
    </div>
    <div className="flex items-center gap-2 border-t border-[#ECE8E1] px-3 py-2.5 md:px-4 md:py-3">
      {CORES_TECIDO.map((cor, indice) => <span key={cor} aria-hidden className={`h-5 w-5 rounded-full border border-black/15 ${indice === 0 ? "ring-2 ring-[#BA9654] ring-offset-2" : ""}`} style={{ background: cor }} />)}
      <span className="sans ml-auto text-[10px] text-[#6B6560] md:text-[11px]">Arraste para mover</span>
    </div>
  </div>;
}

// Three of the Personalizador's house prints, each opening it. Until the owners send the photos of the models wearing
// them, the tees are shown on their own.
const ESTAMPAS_DA_CASA = [
  { id: "already-late", nome: "Already Late" },
  { id: "verano", nome: "Verano" },
  { id: "lirio-azul", nome: "Lírio Azul" },
];

function BannerPersonalizador() {
  const preco = formatPrice(precoPersonalizada());
  return <section className="grid md:grid-cols-2">
    <div className="flex items-center justify-center bg-[var(--bege-fundo)] px-5 py-10 md:min-h-[760px] md:px-12 md:py-16">
      <TelaPersonalizador />
    </div>
    <div className="flex flex-col justify-center bg-[var(--bege)] px-6 py-12 md:px-14 md:py-16 lg:px-20">
      <p className="label text-[12px] text-[var(--muted)]">Personalizador</p>
      <h2 className="display mt-2 text-[clamp(2.6rem,6vw,5rem)] leading-[.95]">Crie a sua estampa.</h2>
      <p className="sans mt-4 max-w-sm text-[15px] text-[var(--muted)]">Descreva a ideia, envie uma imagem ou comece por uma estampa da casa.</p>
      <p className="label mt-8 text-[11px] text-[var(--muted)]">Estampas da casa</p>
      <ul className="mt-3 grid grid-cols-3 gap-2 md:gap-3">
        {ESTAMPAS_DA_CASA.map((estampa) => <li key={estampa.id}>
          <Link href="/personalizar-estampa" className="group block">
            <span className={CARTAO}>
              <Image src={`/imagens/merano-assets/recortes/casa-${estampa.id}-600.webp`} alt={`Camiseta com a estampa ${estampa.nome}`} fill sizes="(min-width: 768px) 14vw, 30vw" className="object-contain p-2 transition-transform duration-500 group-hover:scale-[1.04]" />
            </span>
            <p className="sans mt-2 text-[12px] leading-snug md:text-[13px]">{estampa.nome}</p>
            <p className="sans text-[12px] text-[var(--muted)] md:text-[13px]">{preco}</p>
          </Link>
        </li>)}
      </ul>
      <Link href="/personalizar-estampa" className={`${BOTAO} mt-9 self-start`}>Criar a minha</Link>
    </div>
  </section>;
}

export default async function Home() {
  await usarPrecos();
  const vitrine = VITRINE.map((id) => getProduct(id)).filter((product): product is Product => !!product);
  return <main>
    <JsonLd dados={DADOS_DA_MARCA} />
    <SiteHeader overlay />

    <HeroTopo />

    <ProductShelf id="lancamento" numero="01" titulo="Summer Collection" verTudo="/shop?colecao=colecao-01" products={vitrine} todas>
      <SeasonShirtTile />
    </ProductShelf>

    {/* The tees out in the world (owners' Instagram photos, 2026-12-05), between the showcase and the try-on. */}
    <VidaReal numero="02" titulo="Pelo mundo" fotos={[FOTOS_VIDA.praia, FOTOS_VIDA.paris, FOTOS_VIDA.rio]} />

    <BannerProvador />

    <BannerPersonalizador />
  </main>;
}
