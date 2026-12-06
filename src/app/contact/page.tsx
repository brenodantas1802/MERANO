import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";

export const metadata: Metadata = { title: "Contato | MERANNO" };
export default function ContactPage() { return <ContentPage title="Contato" sections={[{ title: "E-mail", text: "Escreva para contato.meranno@gmail.com para tirar dúvidas sobre peças, tamanhos e pedidos. Respondemos em até 2 dias úteis." }, { title: "Redes", text: "Acompanhe a Meranno no Instagram, @merannoclothing, para ver novidades, processos e próximos lançamentos." }]}/>; }
