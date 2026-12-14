import type { SupabaseClient } from "@supabase/supabase-js";

// The shop's stock (owners, 2026-12-14: "estoque automático no /admin, que se atualiza sozinho"). Every change is a row
// in `estoque_movimentos` (supabase/migrations-pendentes), never an edited number: the balance is the sum of the rows.
//   - The starting point is the physical count of 13/12/2026 at 03:07 (CONTAGEM_INICIAL, 46 tees, custom ones apart).
//   - A paid order takes its tees out; a cancelled or returned one puts them back (sincronizarEstoque, called wherever an
//     order's status changes). Each order is reconciled, not counted: the rows of an order always add up to what its
//     status says, so calling it twice, or from two places at once, changes nothing (the `chave` is unique).
//   - Orders paid before the count are already in it and are left alone.
//   - The owners adjust by hand, with a reason: a physical count, a loss, a new production run.
// The first production order at the Remix (PRODUCAO_INICIAL, 83 tees) is kept as the reference, not as stock.

export const TAMANHOS_ESTOQUE = ["P", "M", "G", "GG"] as const;
export type TamanhoEstoque = (typeof TAMANHOS_ESTOQUE)[number];
export const PECAS_ESTOQUE = [
  { id: "arancia", nome: "Arancia", cor: "Azul-marinho" },
  { id: "riviera", nome: "Riviera", cor: "Branca" },
  { id: "why-not", nome: "Wine Not?", cor: "Preta" },
  { id: "amore-white", nome: "Amore White", cor: "Branca" },
  { id: "amore-black", nome: "Amore Black", cor: "Preta" },
  { id: "vodka-friends", nome: "Vodka & Friends", cor: "Preta" },
] as const;
export type PecaEstoque = (typeof PECAS_ESTOQUE)[number]["id"];
type Grade = Record<PecaEstoque, Record<TamanhoEstoque, number>>;

// A) The first production order at the Remix: 27 paid in pre-sale + a 56 extra batch = 83.
export const PRODUCAO_INICIAL: Grade = {
  arancia: { P: 6, M: 8, G: 6, GG: 2 },
  riviera: { P: 4, M: 5, G: 6, GG: 1 },
  "why-not": { P: 5, M: 5, G: 5, GG: 1 },
  "amore-white": { P: 5, M: 5, G: 3, GG: 0 },
  "amore-black": { P: 4, M: 4, G: 5, GG: 1 },
  "vodka-friends": { P: 1, M: 1, G: 0, GG: 0 },
};
// B) The physical count of 13/12/2026, 03:07 (São Paulo): 46 tees, no GG left.
export const CONTAGEM_EM = "2026-12-13T06:07:00Z";
export const CONTAGEM_INICIAL: Grade = {
  arancia: { P: 3, M: 2, G: 5, GG: 0 },
  riviera: { P: 3, M: 4, G: 4, GG: 0 },
  "why-not": { P: 3, M: 4, G: 2, GG: 0 },
  "amore-white": { P: 1, M: 3, G: 3, GG: 0 },
  "amore-black": { P: 3, M: 3, G: 3, GG: 0 },
  "vodka-friends": { P: 0, M: 0, G: 0, GG: 0 },
};
export const ESTOQUE_BAIXO = 1;

export const TIPOS_MOVIMENTO = { contagem: "Contagem física", venda: "Venda", cancelamento: "Cancelamento", devolucao: "Devolução", producao: "Nova produção", perda: "Perda", ajuste: "Ajuste" } as const;
export type TipoMovimento = keyof typeof TIPOS_MOVIMENTO;
export type Movimento = { chave: string; peca: string; tamanho: string; quantidade: number; tipo: TipoMovimento; motivo?: string | null; pedido_id?: string | null; pedido_numero?: string | null; responsavel?: string | null; criado_em?: string };

const ehPeca = (id: string | null | undefined): id is PecaEstoque => PECAS_ESTOQUE.some((p) => p.id === id);
const ehTamanho = (t: string): t is TamanhoEstoque => (TAMANHOS_ESTOQUE as readonly string[]).includes(t);
const COM_A_PECA = ["pago", "em_separacao", "enviado", "entregue"];

type PedidoEstoque = { id: string; numero: string; status: string; criado_em: string; itens: { productId: string | null; criacaoId?: string | null; tamanho: string; quantidade: number }[]; pagamento?: { pago_em?: string } | null; devolucao_pedida_em?: string | null };

// The rows an order still needs so that its rows add up to its status: −quantity while paid (or further), 0 otherwise.
// `existentes` are the rows already written for this order.
export function movimentosDoPedido(pedido: PedidoEstoque, existentes: Movimento[]): Movimento[] {
  const quando = Date.parse(pedido.pagamento?.pago_em ?? pedido.criado_em);
  if (!(quando >= Date.parse(CONTAGEM_EM))) return [];
  const comPeca = COM_A_PECA.includes(pedido.status);
  const desejado = new Map<string, number>();
  for (const item of pedido.itens ?? []) {
    if (item.criacaoId || !ehPeca(item.productId) || !ehTamanho(item.tamanho)) continue;
    const k = `${item.productId}|${item.tamanho}`;
    desejado.set(k, (desejado.get(k) ?? 0) + (comPeca ? -item.quantidade : 0));
  }
  const atual = new Map<string, number>();
  for (const m of existentes) atual.set(`${m.peca}|${m.tamanho}`, (atual.get(`${m.peca}|${m.tamanho}`) ?? 0) + m.quantidade);
  for (const k of atual.keys()) if (!desejado.has(k)) desejado.set(k, 0);
  const novos: Movimento[] = [];
  let seq = existentes.length;
  for (const [k, quer] of desejado) {
    const falta = quer - (atual.get(k) ?? 0);
    if (!falta) continue;
    const [peca, tamanho] = k.split("|");
    seq += 1;
    novos.push({ chave: `pedido:${pedido.id}:${seq}`, peca, tamanho, quantidade: falta, tipo: falta < 0 ? "venda" : pedido.devolucao_pedida_em ? "devolucao" : "cancelamento", pedido_id: pedido.id, pedido_numero: pedido.numero, motivo: `Pedido ${pedido.numero}`, responsavel: "site" });
  }
  return novos;
}

// The 13/12 count as rows (the migration writes the same ones).
export const movimentosDaContagem = (): Movimento[] => PECAS_ESTOQUE.flatMap((p) => TAMANHOS_ESTOQUE.filter((t) => CONTAGEM_INICIAL[p.id][t] > 0).map((t) => ({
  chave: `contagem:2026-12-13:${p.id}:${t}`, peca: p.id, tamanho: t, quantidade: CONTAGEM_INICIAL[p.id][t], tipo: "contagem" as const, motivo: "Contagem física de 13/12/2026, 03:07", responsavel: "Breno", criado_em: CONTAGEM_EM,
})));

export type LinhaEstoque = { peca: PecaEstoque; nome: string; cor: string; tamanho: TamanhoEstoque; producao: number; inicial: number; vendidas: number; devolvidas: number; ajustes: number; reservadas: number; saldo: number; alerta: "zerado" | "baixo" | null };
export function resumoEstoque(movimentos: Movimento[], reservas: { productId: string | null; tamanho: string; quantidade: number }[] = []) {
  const linhas: LinhaEstoque[] = PECAS_ESTOQUE.flatMap((p) => TAMANHOS_ESTOQUE.map((t) => ({ peca: p.id, nome: p.nome, cor: p.cor, tamanho: t, producao: PRODUCAO_INICIAL[p.id][t], inicial: 0, vendidas: 0, devolvidas: 0, ajustes: 0, reservadas: 0, saldo: 0, alerta: null })));
  const achar = (peca: string, tamanho: string) => linhas.find((l) => l.peca === peca && l.tamanho === tamanho);
  for (const m of movimentos) {
    const l = achar(m.peca, m.tamanho);
    if (!l) continue;
    l.saldo += m.quantidade;
    if (m.tipo === "contagem" && m.chave.startsWith("contagem:2026-12-13:")) l.inicial += m.quantidade;
    else if (m.tipo === "venda") l.vendidas -= m.quantidade;
    else if (m.tipo === "cancelamento" || m.tipo === "devolucao") l.devolvidas += m.quantidade;
    else l.ajustes += m.quantidade;
  }
  for (const r of reservas) { const l = achar(r.productId ?? "", r.tamanho); if (l) l.reservadas += r.quantidade; }
  for (const l of linhas) l.alerta = l.saldo <= 0 ? "zerado" : l.saldo <= ESTOQUE_BAIXO ? "baixo" : null;
  const soma = (campo: keyof Pick<LinhaEstoque, "producao" | "inicial" | "vendidas" | "devolvidas" | "ajustes" | "reservadas" | "saldo">, filtro: (l: LinhaEstoque) => boolean = () => true) => linhas.filter(filtro).reduce((s, l) => s + l[campo], 0);
  return { linhas, soma };
}

// Brings an order's stock rows in line with its status. Never throws: stock must not stop an order from moving.
export async function sincronizarEstoque(admin: SupabaseClient, pedidoId: string) {
  try {
    const { data: pedido } = await admin.from("pedidos").select("id, numero, status, criado_em, itens, pagamento, devolucao_pedida_em").eq("id", pedidoId).maybeSingle();
    if (!pedido) return;
    const { data: existentes, error } = await admin.from("estoque_movimentos").select("chave, peca, tamanho, quantidade, tipo").eq("pedido_id", pedidoId);
    if (error) { console.error("estoque: leitura falhou", error.message); return; }
    const novos = movimentosDoPedido(pedido as PedidoEstoque, (existentes ?? []) as Movimento[]);
    if (!novos.length) return;
    // A duplicate `chave` means another call already wrote this step: ignored.
    const { error: erro } = await admin.from("estoque_movimentos").upsert(novos, { onConflict: "chave", ignoreDuplicates: true });
    if (erro) console.error("estoque: gravação falhou", erro.message);
  } catch (erro) {
    console.error("estoque:", erro instanceof Error ? erro.message : erro);
  }
}

// ---- The shop reading the stock (owners, 2026-12-14: "bloquear o tamanho quando o saldo for 0") ----
// Ready-made tees only: the Personalizador is made on demand and never checks the stock. `saldos` maps "peca|tamanho" to
// the balance; null means it couldn't be read, and then nothing is blocked (a sale is never lost to a failed read).
export type Saldos = Record<string, number>;
export const chaveSaldo = (peca: string, tamanho: string) => `${peca}|${tamanho}`;
export function somarSaldos(linhas: { peca: string; tamanho: string; quantidade: number }[]): Saldos {
  const saldos: Saldos = {};
  for (const l of linhas) saldos[chaveSaldo(l.peca, l.tamanho)] = (saldos[chaveSaldo(l.peca, l.tamanho)] ?? 0) + Number(l.quantidade);
  return saldos;
}
const controlada = (peca: string | null | undefined) => PECAS_ESTOQUE.some((p) => p.id === peca);
export const saldoDe = (saldos: Saldos | null, peca: string, tamanho: string): number | null => (!saldos || !controlada(peca) ? null : saldos[chaveSaldo(peca, tamanho)] ?? 0);
export const semEstoque = (saldos: Saldos | null, peca: string, tamanho: string) => { const s = saldoDe(saldos, peca, tamanho); return s !== null && s <= 0; };
export const esgotado = (saldos: Saldos | null, produto: { id: string; fits: string[] }) => produto.fits.length > 0 && produto.fits.every((t) => semEstoque(saldos, produto.id, t));

// An order or cart: the quantities of each ready-made tee and size, summed, against the balance. Custom tees pass.
export function conferirEstoque(itens: { productId?: string | null; criacaoId?: string | null; tamanho: string; quantidade: number; nome?: string }[], saldos: Saldos | null): string | null {
  const pedido = new Map<string, { peca: string; tamanho: string; quantidade: number; nome?: string }>();
  for (const i of itens) {
    if (i.criacaoId || !i.productId) continue;
    const k = chaveSaldo(i.productId, i.tamanho), atual = pedido.get(k);
    pedido.set(k, { peca: i.productId, tamanho: i.tamanho, quantidade: (atual?.quantidade ?? 0) + i.quantidade, nome: i.nome ?? atual?.nome });
  }
  for (const { peca, tamanho, quantidade, nome } of pedido.values()) {
    const saldo = saldoDe(saldos, peca, tamanho);
    if (saldo === null || quantidade <= saldo) continue;
    const quem = `${nome ?? PECAS_ESTOQUE.find((p) => p.id === peca)?.nome ?? peca} ${tamanho}`;
    return saldo <= 0 ? `A ${quem} esgotou. Tire do carrinho para continuar.` : `Só ${saldo === 1 ? "resta 1 peça" : `restam ${saldo} peças`} da ${quem}. Diminua a quantidade no carrinho.`;
  }
  return null;
}
