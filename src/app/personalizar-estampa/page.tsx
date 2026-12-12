import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { acessoAtual } from "@/lib/personalizador-acesso-servidor";
import { acessoRestrito } from "@/lib/personalizador-acesso";
import { PersonalizadorAbertura } from "./personalizador-abertura";
import { PersonalizadorManutencao } from "./personalizador-manutencao";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Personalizador | MERANNO",
  description: "Monte a sua camiseta MERANNO: escolha modelagem, cores e a escrita da frente, e crie a estampa das costas conversando com a nossa IA.",
};

// The Personalizador is the programmer's app (public/personalizador), kept as he wrote it, under the store's header,
// plus the store's "Enviar para validação" (public/personalizador/js/meranno-compra.js). Who sees it is decided here, on
// the server (lib/personalizador-acesso): the editor, "entre para criar", or "Coming soon".
// The countdown starts from the server clock (the page is rendered on every request).
const horaDoServidor = () => Date.now();

// Owners, 2026-12-12: PERSONALIZADOR_MANUTENCAO=1 pauses the Personalizador (only this page) while the new one goes in.
const emManutencao = () => process.env.PERSONALIZADOR_MANUTENCAO === "1";

export default async function PersonalizadorPage() {
  if (emManutencao()) return <main>
    <SiteHeader />
    <PersonalizadorManutencao />
  </main>;
  const acesso = await acessoAtual();
  return <main>
    <SiteHeader />
    <PersonalizadorAbertura agoraServidor={horaDoServidor()} acesso={acesso} restrito={acessoRestrito()} />
  </main>;
}
