import { dono } from "../../dono";
import { PAGINAS_ATELIER } from "../paginas";

// One Atelier page (the shop drawn as an app, from the design canvas), for the panel's "Visual do site" (owners,
// 2026-12-07: "adicione esses templates novos la no painel de admin pra eu ver"). Owners only, never indexed: a drawing
// to talk about, not the shop.
export async function GET(_request: Request, { params }: { params: Promise<{ pagina: string }> }) {
  if (!(await dono())) return new Response("Não encontrado.", { status: 404 });
  const { pagina } = await params;
  const achada = PAGINAS_ATELIER.find((item) => item.slug === pagina);
  if (!achada) return new Response("Não encontrado.", { status: 404 });
  return new Response(achada.html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
