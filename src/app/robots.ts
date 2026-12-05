import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/empresa";

// Search engines may read the whole shop (owners, 2026-12-05: "Meranno" and "Meranno Clothing" should find the site);
// the private corners (team, admin, account, payment, orders), the APIs and the raw Personalizador editor stay out.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/conta", "/equipe", "/meus-pedidos", "/pagamento", "/pedido/", "/carrinho", "/em-breve", "/personalizador/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
