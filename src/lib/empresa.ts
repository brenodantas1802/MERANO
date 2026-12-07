// Who sells on the site, as the law asks every online shop to show (Decreto 7.962/2013, art. 2: name, CNPJ, physical and
// electronic address) and the LGPD asks of the data controller. From the MEI certificate (CCMEI) the owners sent on
// 2026-11-26. Used by the Terms, the Privacy page and the footer. The owner's CPF is on that certificate too and never
// goes on the site.
export const EMPRESA = {
  marca: "MERANNO",
  nome: "70.103.814 MATEUS FREITAS ZAVATINI",
  tipo: "microempreendedor individual",
  cnpj: "70.103.814/0001-37",
  endereco: "Avenida Engenheiro Alberto de Zagottis, 897, Jardim Taquaral, São Paulo/SP, CEP 04675-085",
  enderecoCurto: "Av. Eng. Alberto de Zagottis, 897, Jardim Taquaral, São Paulo/SP, CEP 04675-085",
  email: "contato.meranno@gmail.com",
  // The brand's own WhatsApp, official since 2026-12-07 (owners: "esse é o número da Merano, agora oficial"), shown
  // with the e-mail wherever the site says how to reach the brand, in the floating button and in the order e-mails.
  whatsapp: "+55 (11) 94059-2179",
  site: "merannoclothing.com.br",
};
const WHATSAPP_NUMERO = "5511940592179";

// A link that opens a WhatsApp chat with the brand, with the first message written (the customer can change it).
export const linkWhatsApp = (mensagem = "Olá, Meranno! Vim pelo site e queria tirar uma dúvida.") =>
  `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;

// A link that opens the customer's e-mail app addressed to the brand, with the subject (and text) filled in.
export const linkEmail = (assunto: string, mensagem?: string) =>
  `mailto:${EMPRESA.email}?subject=${encodeURIComponent(assunto)}${mensagem ? `&body=${encodeURIComponent(mensagem)}` : ""}`;

// The site's address, for search engines (sitemap, robots.txt, the brand and product data on the pages).
export const SITE_URL = "https://merannoclothing.com.br";

// The date the Terms and the Privacy page were last rewritten, shown at the end of both.
export const TERMOS_ATUALIZADOS_EM = "7 de dezembro de 2026";
