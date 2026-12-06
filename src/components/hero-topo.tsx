import { PillLink } from "@/components/ui/pill-link";
import { CapaVideo } from "@/components/capa-video";

// Top of the home page (owners' meeting, 2026-11-22): a clean cover, only the background video (components/capa-video),
// darkened (dark bar, Art Deco mood), the white logo in the header above it and the two buttons. On computers it stops
// a little short of the screen's bottom (owners, 2026-12-06: visitors didn't see there was more below the video), so
// the "01 / Summer Collection" title and the top of the tees show under it; the video loses a strip of its top
// (globals.css, .capa-video), not its quality. On phones a 4:5 frame (less zoom on the video), with the showcase under it.
export function HeroTopo() {
  return <section className="capa relative flex items-end overflow-hidden bg-[#0b0808] text-white max-md:aspect-[4/5] md:min-h-[max(30rem,calc(100svh-10rem))]">
    <CapaVideo />
    {/* Darker at the top (under the white logo) and at the bottom (under the buttons). */}
    <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,5,5,.72)_0%,rgba(8,5,5,.18)_32%,rgba(8,5,5,.25)_60%,rgba(30,8,14,.88)_100%)]" />
    <h1 className="sr-only">MERANNO Clothing: camisetas feitas para quem entende de exclusividade.</h1>
    <div className="relative z-10 flex w-full flex-wrap justify-center gap-3 px-6 pb-7 md:pb-16">
      <PillLink href="#lancamento" variant="glass">Ver lançamento</PillLink>
      <PillLink href="/personalizar-estampa" variant="glass">Criar a minha</PillLink>
    </div>
  </section>;
}
