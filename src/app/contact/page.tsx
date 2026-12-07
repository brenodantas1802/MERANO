import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { EMPRESA, linkEmail, linkWhatsApp } from "@/lib/empresa";

export const metadata: Metadata = { title: "Contato | MERANNO" };
export default function ContactPage() { return <ContentPage title="Contato" sections={[{ title: "WhatsApp", text: `Fale com a gente pelo ${EMPRESA.whatsapp}: é o jeito mais rápido de tirar dúvidas sobre peças, tamanhos e pedidos.`, link: { href: linkWhatsApp(), label: "Abrir o WhatsApp" } }, { title: "E-mail", text: `Escreva para ${EMPRESA.email}. Respondemos em até 2 dias úteis.`, link: { href: linkEmail("Dúvida"), label: "Escrever um e-mail" } }, { title: "Redes", text: "Acompanhe a Meranno no Instagram, @merannoclothing, para ver novidades, processos e próximos lançamentos." }]}/>; }
