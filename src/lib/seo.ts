import { EMPRESA, SITE_URL } from "@/lib/empresa";
import type { Product } from "@/lib/products";

// How the site presents itself to search engines (owners, 2026-12-05: searching "Meranno" or "Meranno Clothing" on
// Google did not find the site, only the exact address did). The names people type are all listed for Google.
export const TITULO_SITE = "MERANNO Clothing | Camisetas exclusivas | Loja oficial";
export const DESCRICAO_SITE = "Loja oficial da MERANNO Clothing: camisetas brasileiras para quem entende de exclusividade. Veja a Summer Collection, prove no provador virtual e compre online.";
export const OG_BASE = { siteName: "MERANNO Clothing", locale: "pt_BR", type: "website" } as const;

const NOMES = ["Meranno", "Meranno Clothing", "MERANNO Clothing", "merannoclothing"];
const INSTAGRAM = "https://www.instagram.com/merannoclothing/";
const MARCA = { "@type": "Brand", name: "MERANNO" } as const;

// While the site is closed (PRE_VENDA=1) the home shows "Coming soon" and stays visible to Google with these words.
export const TITULO_FECHADO = "MERANNO Clothing | Loja oficial | Em breve";
export const DESCRICAO_FECHADO = "MERANNO Clothing: camisetas brasileiras para quem entende de exclusividade. A loja oficial abre em breve; acompanhe no Instagram @merannoclothing.";

// The /trocas page in data form, for Google Merchant Center: no exchanges, but 7 days to give up the purchase after
// receiving it (CDC art. 49), sent back by mail at the store's cost, with the amount paid refunded.
const DEVOLUCAO = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "BR",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  refundType: "https://schema.org/FullRefund",
  returnFees: "https://schema.org/FreeReturn",
  merchantReturnLink: `${SITE_URL}/trocas`,
};

// The home: the site's name (shown above the result) and the shop behind it, with its logo, Instagram and contacts.
export const DADOS_DA_MARCA = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: `${SITE_URL}/`, name: "MERANNO", alternateName: NOMES, inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#loja` } },
    {
      "@type": "OnlineStore",
      "@id": `${SITE_URL}/#loja`,
      name: "MERANNO",
      alternateName: NOMES,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/marca/meranno-icone-512.png`,
      image: `${SITE_URL}/opengraph-image.png`,
      description: DESCRICAO_SITE,
      sameAs: [INSTAGRAM],
      hasMerchantReturnPolicy: DEVOLUCAO,
      email: EMPRESA.email,
      telephone: "+55-11-94059-2179",
      taxID: EMPRESA.cnpj,
      address: { "@type": "PostalAddress", streetAddress: "Avenida Engenheiro Alberto de Zagottis, 897, Jardim Taquaral", addressLocality: "São Paulo", addressRegion: "SP", postalCode: "04675-085", addressCountry: "BR" },
    },
  ],
};

// A tee's page: name, photos and price, so Google can show it as a product.
export function dadosDoProduto(product: Product, preco: number) {
  const url = `${SITE_URL}/produto/${product.id}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Camiseta ${product.name} MERANNO`,
    description: product.description,
    image: product.gallery.map((foto) => `${SITE_URL}${foto}`),
    sku: product.id,
    brand: MARCA,
    category: "Camisetas",
    color: product.colors[0],
    material: "100% algodão",
    size: product.fits,
    audience: { "@type": "PeopleAudience", suggestedGender: "unisex" },
    url,
    offers: { "@type": "Offer", url, price: preco.toFixed(2), priceCurrency: "BRL", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", seller: { "@id": `${SITE_URL}/#loja` }, hasMerchantReturnPolicy: DEVOLUCAO },
  };
}
