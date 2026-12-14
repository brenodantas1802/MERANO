// The three plain counters of personalised tees (owners, 2026-12-14: "algo bestinha, só pra ter uma noção"), shown on
// the Estoque tab and above the Estampas list. Read on the server on every load of /admin (page.tsx).
// - Criadas: every print saved by the Personalizador (criacoes_estampa), any status.
// - Aprovadas: prints the team approved, now or before: status aprovada, or past it (pedida, em_producao, entregue),
//   or an "aprovada" step in the review history (e.g. approved, then asked to change).
// - Pagas: the quantity of personalised tees (items with a criacaoId) in orders paid, being prepared, shipped or delivered.
// A source that failed to load gives null, which the panel shows as "—".
export type Contadores = { criadas: number | null; aprovadas: number | null; pagas: number | null };

const DEPOIS_DA_APROVACAO = ["aprovada", "pedida", "em_producao", "entregue"];
const PEDIDOS_PAGOS = ["pago", "em_separacao", "enviado", "entregue"];

type CriacaoContada = { status: string; historico?: { status: string }[] | null };
type PedidoContado = { status: string; itens?: { criacaoId?: string | null; quantidade?: number }[] | null };

export function contarPersonalizadas(criacoes: CriacaoContada[] | null, pedidos: PedidoContado[] | null): Contadores {
  const aprovada = (c: CriacaoContada) => DEPOIS_DA_APROVACAO.includes(c.status) || (c.historico ?? []).some((h) => h?.status === "aprovada");
  return {
    criadas: criacoes ? criacoes.length : null,
    aprovadas: criacoes ? criacoes.filter(aprovada).length : null,
    pagas: pedidos ? pedidos.filter((p) => PEDIDOS_PAGOS.includes(p.status)).flatMap((p) => p.itens ?? []).filter((i) => i.criacaoId).reduce((soma, i) => soma + (Number(i.quantidade) || 0), 0) : null,
  };
}
