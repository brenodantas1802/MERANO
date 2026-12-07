import type { Metadata } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { PrecosDoSite } from "@/components/precos-do-site";
import { usarPrecos } from "@/lib/precos-servidor";
import { FirstPurchasePopupTardio } from "@/components/first-purchase-popup-tardio";
import { SiteFooter } from "@/components/site-footer";
import { InstagramButton } from "@/components/instagram-button";
import { ConsentimentoAnalise } from "@/components/consentimento-analise";
import { cupomDoPopupAtual } from "@/lib/cupom-popup";
import { EntradaEquipe } from "@/components/entrada-equipe";
import { SCRIPT_ENTRADA } from "@/lib/site-fechado";
import { SCRIPT_TEMA, TEMA_PADRAO } from "@/lib/tema";
import { SITE_URL } from "@/lib/empresa";
import { DESCRICAO_SITE, OG_BASE, TITULO_SITE } from "@/lib/seo";

// Barlow Condensed is the closest open font to the DIN Condensed look the owners picked; its regular-width sibling
// carries the running text so long lines stay easy to read.
// Only the weights the site uses (500 for titles and labels, 600 for the card indices): every weight is one more file.
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display", display: "swap" });
const sans = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans", display: "swap" });

// What Google shows for the home (lib/seo). Pages with their own title keep it; the share image is app/opengraph-image.png.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITULO_SITE,
  description: DESCRICAO_SITE,
  applicationName: "MERANNO",
  openGraph: { ...OG_BASE, title: TITULO_SITE, description: DESCRICAO_SITE },
  twitter: { card: "summary_large_image" },
  // Google Search Console, "Prefixo do URL" property, HTML tag method (owners, 2026-12-05). Keep it: removing it
  // un-verifies the site there.
  verification: { google: "cyUUzMzQZ-r0dsjEKUjfDk4q39LHLWk7sfAVKZsICfM" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // The owners' prices (/admin, "Preços"), cached; handed to the browser before the cart and the pages read them.
  // The welcome popup shows only while a coupon is marked "Mostrar como pop-up" in /admin → Cupons (lib/cupom-popup).
  const [precos, popup] = await Promise.all([usarPrecos(), cupomDoPopupAtual()]);
  return (
    // suppressHydrationWarning: SCRIPT_TEMA and SCRIPT_ENTRADA may change <html> before React hydrates.
    <html lang="pt-BR" data-tema={TEMA_PADRAO} data-scroll-behavior="smooth" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <body><script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA + SCRIPT_ENTRADA }} /><EntradaEquipe /><PrecosDoSite precos={precos}><CartProvider>{children}<SiteFooter /><InstagramButton />{popup && <FirstPurchasePopupTardio {...popup} />}<ConsentimentoAnalise /></CartProvider></PrecosDoSite></body>
    </html>
  );
}
