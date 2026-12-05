import Image from "next/image";
import Link from "next/link";

// Photos of the tees out in the world, from the owners' Instagram (2026-12-05): each one names its tee and leads to it.
export type FotoVida = { src: string; alt: string; produto: string; nome: string };

const pasta = "/imagens/vida";
export const FOTOS_VIDA = {
  praia: { src: `${pasta}/praia-riviera.jpg`, alt: "Modelo de costas caminhando na praia com a camiseta Riviera", produto: "riviera", nome: "Riviera" },
  paris: { src: `${pasta}/paris-why-not.jpg`, alt: "Modelo de costas em frente à Torre Eiffel com a camiseta Why not", produto: "why-not", nome: "Why not" },
  rio: { src: `${pasta}/rio-amore-black.jpg`, alt: "Modelo de costas num caminho de pedras à beira do rio, ao pôr do sol, com a camiseta Amore Black", produto: "amore-black", nome: "Amore Black" },
  noite: { src: `${pasta}/noite-why-not.jpg`, alt: "Modelo de costas na varanda à noite, com uma taça de vinho, usando a camiseta Why not", produto: "why-not", nome: "Why not" },
  rua: { src: `${pasta}/rua-riviera.jpg`, alt: "Modelo de costas caminhando numa rua arborizada com a camiseta Riviera", produto: "riviera", nome: "Riviera" },
} satisfies Record<string, FotoVida>;

export function FotoVidaCard({ foto, sizes, className = "" }: { foto: FotoVida; sizes: string; className?: string }) {
  return <Link href={`/produto/${foto.produto}`} className={`group relative block overflow-hidden ${className}`} aria-label={`Ver ${foto.nome}`}>
    <div className="relative aspect-[3/4]">
      <Image src={foto.src} alt={foto.alt} fill sizes={sizes} quality={85} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
    </div>
    <span className="glass absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-[11px] font-medium uppercase tracking-[.16em] shadow-none">{foto.nome}</span>
  </Link>;
}

// Home: three photos under the showcase. Phones get the first one wide and the other two side by side (no sideways
// carousel on phones, owners 2026-11-22).
export function VidaReal({ numero, titulo, fotos }: { numero?: string; titulo: string; fotos: FotoVida[] }) {
  return <section className="pt-10 md:pt-14">
    <div className="mb-1 px-6 md:px-12"><h2 className="secao">{numero && <b>{numero} /</b>}{titulo}</h2></div>
    <div className="rule-latao mx-6 mb-4 w-16 md:mx-12" />
    <div className="grid grid-cols-2 gap-1 px-1 md:grid-cols-3">
      {fotos.map((foto, indice) => <FotoVidaCard key={foto.src} foto={foto} sizes={indice === 0 ? "(min-width: 768px) 33vw, 100vw" : "(min-width: 768px) 33vw, 50vw"} className={indice === 0 ? "max-md:col-span-2" : ""} />)}
    </div>
  </section>;
}
