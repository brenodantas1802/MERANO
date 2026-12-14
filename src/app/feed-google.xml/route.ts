import { SITE_URL } from "@/lib/empresa";
import { getPrecoCheio, getProductPrice, products } from "@/lib/products";
import { usarPrecos } from "@/lib/precos-servidor";
import { semEstoque } from "@/lib/estoque";
import { lerSaldosCache } from "@/lib/estoque-saldo";

// The product feed for Google Merchant Center (owners, 2026-12-05): each tee in each size the shop sells, at the price
// set in /admin → "Preços". Merchant Center reads it from https://merannoclothing.com.br/feed-google.xml ("Adicionar
// produtos" → from a file, by URL, once a day). Shipping and the return policy are set in the Merchant Center account.
const escapar = (texto: string) => texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const reais = (valor: number) => `${valor.toFixed(2)} BRL`;
// Google's category 212: Vestuário e acessórios > Roupas > Camisas e blusas.
const CATEGORIA_GOOGLE = "212";

export async function GET() {
  await usarPrecos();
  // Each size at 0 in stock goes out_of_stock (lib/estoque); if the stock can't be read, all stay in_stock.
  const saldos = await lerSaldosCache();
  const itens = products.flatMap((product) => {
    const preco = getProductPrice(product);
    const cheio = getPrecoCheio(product);
    const fotos = product.gallery.map((foto) => `${SITE_URL}${foto}`);
    const campos = (tamanho: string): [string, string][] => [
      ["g:id", `${product.id}-${tamanho}`],
      ["g:item_group_id", product.id],
      ["g:title", `Camiseta ${product.name} MERANNO`],
      ["g:description", `${product.description} Camiseta unissex, 100% algodão.`],
      ["g:link", `${SITE_URL}/produto/${product.id}`],
      ["g:image_link", `${SITE_URL}${product.image}`],
      ...fotos.filter((foto) => foto !== `${SITE_URL}${product.image}`).slice(0, 10).map((foto): [string, string] => ["g:additional_image_link", foto]),
      ["g:availability", semEstoque(saldos, product.id, tamanho) ? "out_of_stock" : "in_stock"],
      ["g:price", reais(cheio ?? preco)],
      ...(cheio ? [["g:sale_price", reais(preco)] as [string, string]] : []),
      ["g:brand", "MERANNO"],
      ["g:condition", "new"],
      ["g:identifier_exists", "no"],
      ["g:google_product_category", CATEGORIA_GOOGLE],
      ["g:product_type", "Camisetas"],
      ["g:color", product.colors[0]],
      ["g:size", tamanho],
      ["g:size_system", "BR"],
      ["g:gender", "unisex"],
      ["g:age_group", "adult"],
      ["g:material", "Algodão"],
    ];
    return product.fits.map((tamanho) => `<item>\n${campos(tamanho).map(([nome, valor]) => `  <${nome}>${escapar(valor)}</${nome}>`).join("\n")}\n</item>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>MERANNO Clothing</title>
<link>${SITE_URL}</link>
<description>Camisetas MERANNO</description>
${itens.join("\n")}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" } });
}
