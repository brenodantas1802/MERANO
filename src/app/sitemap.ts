import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/empresa";
import { products } from "@/lib/products";
import { siteFechado } from "@/lib/site-fechado";

// Every public page, for search engines: the home, the shop, each tee (with its photos) and the help pages.
const PAGINAS: [string, number][] = [
  ["", 1],
  ["/shop", 0.9],
  ["/colecoes", 0.7],
  ["/personalizar-estampa", 0.7],
  ["/provador", 0.6],
  ["/meu-fit", 0.5],
  ["/sobre-nos", 0.6],
  ["/faq", 0.4],
  ["/entrega", 0.3],
  ["/trocas", 0.3],
  ["/contact", 0.3],
  ["/termos", 0.2],
  ["/privacidade", 0.2],
];

// While the site is closed (PRE_VENDA=1, until SITE_ABRE_EM) only the home is listed: every other page shows
// "Coming soon" with a noindex header. Made again every 5 minutes, so the full list is back soon after it opens.
export const revalidate = 300;

export default function sitemap(): MetadataRoute.Sitemap {
  if (siteFechado()) return [{ url: SITE_URL, priority: 1 }];
  return [
    ...PAGINAS.map(([caminho, priority]) => ({ url: `${SITE_URL}${caminho}`, priority })),
    ...products.map((product) => ({ url: `${SITE_URL}/produto/${product.id}`, priority: 0.9, images: product.gallery.map((foto) => `${SITE_URL}${foto}`) })),
  ];
}
