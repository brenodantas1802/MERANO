import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STATUS_PEDIDO, type Pedido, type StatusPedido } from "@/lib/pedidos";
import { formatPrice, getProduct } from "@/lib/products";

export type Resumo = Pick<Pedido, "id" | "numero" | "criado_em" | "status" | "itens" | "total">;

const PAGO: StatusPedido[] = ["pago", "em_separacao", "enviado", "entregue"];
const data = (quando: string) => new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(quando));
// What each card's button says (owners, 2026-12-06: "tem que ter um negócio, tipo, acompanhar pedido"): it opens the
// order's page, /pedido/[id], with its steps and tracking code.
const ACAO: Partial<Record<StatusPedido, string>> = { aguardando_pagamento: "Ver e pagar", cancelado: "Ver o pedido" };

// The cards of Meus pedidos, one per order, newest first.
export function ListaPedidos({ pedidos }: { pedidos: Resumo[] }) {
  return <ul className="mt-10 space-y-3">
    {pedidos.map((pedido) => {
      const foto = pedido.itens.map((item) => item.productId ? getProduct(item.productId)?.image : undefined).find(Boolean);
      const selo = PAGO.includes(pedido.status) ? "bg-[var(--vinho)] text-[var(--creme)]" : pedido.status === "cancelado" ? "bg-[var(--line)] text-[var(--muted)]" : "border border-[var(--vinho)]/60 text-[var(--vinho)]";
      return <li key={pedido.id}>
        <Link href={`/pedido/${pedido.id}`} className="group flex items-start gap-4 rounded-2xl bg-[var(--superficie)] p-4 shadow-[0px_2px_16px_-6px_rgba(32,28,23,0.18)] transition-transform hover:-translate-y-0.5 md:gap-5 md:p-5">
          <div className="relative h-[4.5rem] w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--cream)]/50">
            {foto && <Image src={foto} alt="" fill sizes="56px" className="object-cover" />}
          </div>
          <div className="min-w-0 flex-1">
            <span className={`sans inline-block rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-[.12em] ${selo}`}>{STATUS_PEDIDO[pedido.status]}</span>
            <p className="mt-1.5 truncate text-lg leading-tight">{pedido.itens.map((item) => `${item.quantidade}× ${item.nome} ${item.tamanho}`).join(", ")}</p>
            <p className="sans mt-1 text-[12px] text-[var(--muted)]">{pedido.numero} · {data(pedido.criado_em)} · <span className="tabular-nums text-[var(--ink)]">{formatPrice(Number(pedido.total))}</span></p>
            <span className="sans mt-3 inline-flex min-h-9 items-center gap-2 rounded-full border border-[var(--ink)]/80 px-4 text-[11px] uppercase tracking-[.14em] transition-colors group-hover:bg-[var(--ink)] group-hover:text-[var(--creme)]">
              {ACAO[pedido.status] ?? "Acompanhar pedido"} <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </li>;
    })}
  </ul>;
}
