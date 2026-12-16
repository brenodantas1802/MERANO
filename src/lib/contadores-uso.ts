// Usage panel (owners, 2026-12-14): distinct people per event, from uso_eventos (one row per person, tool, event, day),
// plus orders split by whether the buyer had used Meranno Fit, and how many of those orders were paid.
export type LinhaUso = { visitante: string; ferramenta: string; evento: string; origem: string | null; dados: { pedido?: string } | null };
export type Uso = {
  fit: { abriu: number; preencheu: number; completou: number; produto: number; pagina: number };
  personalizador: { abriu: number; criou: number; enviou: number };
  pedidos: { comFit: number; semFit: number; comFitPagos: number; semFitPagos: number };
  desde: string;
} | null;

const PAGOS = ["pago", "em_separacao", "enviado", "entregue"];

export function contarUso(linhas: LinhaUso[] | null, pedidos: { id: string; status: string }[] | null, desde: string): Uso {
  if (!linhas) return null;
  const pessoas = (f: string, e: string, o?: string) => new Set(linhas.filter((l) => l.ferramenta === f && l.evento === e && (!o || l.origem === o)).map((l) => l.visitante)).size;
  const pago = new Set((pedidos ?? []).filter((p) => PAGOS.includes(p.status)).map((p) => p.id));
  const ped = linhas.filter((l) => l.ferramenta === "pedido");
  const com = ped.filter((l) => l.origem === "com_fit"), sem = ped.filter((l) => l.origem !== "com_fit");
  const pagos = (ls: LinhaUso[]) => ls.filter((l) => l.dados?.pedido && pago.has(l.dados.pedido)).length;
  return {
    fit: { abriu: pessoas("fit", "abriu"), preencheu: pessoas("fit", "preencheu"), completou: pessoas("fit", "completou"), produto: pessoas("fit", "abriu", "produto"), pagina: pessoas("fit", "abriu", "pagina") },
    personalizador: { abriu: pessoas("personalizador", "abriu"), criou: pessoas("personalizador", "criou"), enviou: pessoas("personalizador", "enviou") },
    pedidos: { comFit: com.length, semFit: sem.length, comFitPagos: pagos(com), semFitPagos: pagos(sem) },
    desde,
  };
}
