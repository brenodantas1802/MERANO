import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { ScrollReveal } from "@/components/scroll-reveal";
import { FaqAccordion } from "@/components/faq-accordion";
import { PillLink } from "@/components/ui/pill-link";
import { FOTOS_VIDA, FotoVidaCard } from "@/components/vida-real";

export const metadata: Metadata = { title: "Sobre nós | MERANNO" };

const steps = [
  { n: "01", title: "Você escolhe", text: "Você escolhe a estampa e o tamanho na página do produto. O Meranno Fit ajuda a acertar o tamanho." },
  { n: "02", title: "Nós preparamos", text: "Assim que o pagamento é confirmado, a sua peça é conferida e embalada com cuidado." },
  { n: "03", title: "A peça chega até você", text: "O pedido segue para envio, e você acompanha cada etapa por e-mail, com o código de rastreio." },
];

const faqs = [
  { question: "Quanto tempo leva a entrega?", answer: "O prazo de entrega aparece no pagamento, calculado pelo seu CEP, junto com o valor do frete." },
  { question: "Posso acompanhar o andamento do meu pedido?", answer: "Sim. Você recebe um e-mail a cada etapa do pedido, e o código de rastreio é enviado assim que ele é despachado." },
  { question: "E se o tamanho não servir?", answer: "Não realizamos trocas, mas você pode devolver a peça em até 7 dias após o recebimento, com o valor devolvido integralmente. Para acertar de primeira, consulte a tabela de medidas e o Meranno Fit, disponíveis em cada peça." },
];

// The owners' text (2026-11-23), word for word. The rest of the page in the same formal register (owners, 2026-12-06:
// "quem nós somos", not "quem a gente é"). The shirts that turned with the scroll (ShirtChapters) left this page
// on 2026-11-22: heavy on phones, and the owners prefer the page short.
const ABERTURA = "A Meranno nasceu da ideia de que vestir-se é mais do que escolher uma roupa: é uma forma de expressar quem somos.";
const HISTORIA = [
  "Acreditamos em uma moda que valoriza a autenticidade, a criatividade e a individualidade. Por isso, desenvolvemos coleções que combinam identidade, estilo e originalidade, com estampas que contam histórias e traduzem diferentes formas de enxergar o mundo.",
  "Mas queremos ir além das nossas próprias criações.",
  "Com nosso provador virtual e sistema de personalização, oferecemos a liberdade de transformar ideias em peças únicas. Cada pessoa pode criar sua própria estampa, explorando possibilidades e desenvolvendo algo que realmente represente seu estilo.",
  "Mais do que uma marca de roupas, a Meranno é um espaço para a expressão individual, onde a criatividade não se limita às nossas coleções.",
];

export default function BrandPage() {
  return <main><SiteHeader />
    <article className="mx-auto max-w-360 px-6 pb-16 max-md:pt-8 md:px-12 md:pb-20">
      {/* On phones the header's own "Voltar para o início" sits just above, so this one is for wider screens. */}
      <Link href="/" className="sans mb-16 flex items-center gap-2 pt-8 text-[11px] uppercase tracking-[.15em] text-[var(--muted)] max-md:hidden"><ArrowLeft size={14} /> Voltar para o início</Link>

      <ScrollReveal><p className="serif-note text-2xl text-[var(--sol-1)] md:text-3xl">quem nós somos</p><h1 className="display mt-3 max-w-4xl text-7xl md:text-9xl">Sobre <i>nós.</i></h1></ScrollReveal>

      {/* The owners' Instagram photos (2026-12-05): one beside the text on computers (under it on phones), two more after. */}
      <div className="mt-12 grid gap-12 md:mt-16 md:grid-cols-[minmax(0,42rem)_minmax(0,1fr)] md:gap-16 lg:gap-24">
        <div>
          <p className="text-2xl leading-snug md:text-3xl">{ABERTURA}</p>
          {HISTORIA.map((paragrafo) => <p key={paragrafo} className="mt-6 text-lg leading-relaxed text-[var(--muted)] md:text-xl">{paragrafo}</p>)}
          <p className="display mt-12 text-4xl leading-tight md:text-5xl">Meranno. <i>Vista suas ideias.</i></p>
        </div>
        <FotoVidaCard foto={FOTOS_VIDA.rua} sizes="(min-width: 768px) 40vw, 100vw" className="w-full max-w-md md:self-start md:justify-self-end" />
      </div>

      <div className="mt-16 grid grid-cols-2 gap-1 md:mt-24">
        <FotoVidaCard foto={FOTOS_VIDA.noite} sizes="50vw" />
        <FotoVidaCard foto={FOTOS_VIDA.rio} sizes="50vw" />
      </div>
    </article>

    {/* 2026-11-17: the sea banner, the beach photo ("Um Brasil sem filtro"), the old linen label and the 7-day lead
        time were taken out at the owners' request (the beach no longer fits; new label and lead time to come). The
        "Feito sob demanda" block went too: the owners stopped making to order (pieces now come from stock). */}
    <article className="mx-auto max-w-360 px-6 pb-28 pt-10 md:px-12">
      <div id="como-funciona">
        <div className="border-t border-[var(--line)] pt-14">
          <ScrollReveal><p className="sans mb-10 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Como funciona</p></ScrollReveal>
          <div className="grid gap-10 md:grid-cols-3">
            {steps.map((step, index) => <ScrollReveal key={step.n} delay={index * 0.1}><span className="display text-5xl text-[var(--muted)]">{step.n}</span><h3 className="mt-4 text-2xl">{step.title}</h3><p className="mt-3 text-lg leading-relaxed text-[var(--muted)]">{step.text}</p></ScrollReveal>)}
          </div>
        </div>

        <div className="mt-24 border-t border-[var(--line)] pt-14">
          <ScrollReveal><p className="sans mb-10 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Perguntas frequentes</p></ScrollReveal>
          <ScrollReveal delay={0.05}><FaqAccordion items={faqs} /></ScrollReveal>
        </div>
      </div>

      <ScrollReveal delay={0.1} className="mt-24 flex flex-col items-start gap-6 border-t border-[var(--line)] pt-14 md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl text-2xl leading-snug">Escolha a sua peça ou crie a sua estampa.</p>
        <div className="flex flex-wrap gap-3"><PillLink href="/shop">Ver coleção</PillLink><PillLink href="/personalizar-estampa">Criar a minha</PillLink></div>
      </ScrollReveal>
    </article>
  </main>;
}
