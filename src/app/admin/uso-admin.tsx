import type { Uso } from "@/lib/contadores-uso";

// How many people use Meranno Fit and the Personalizador (lib/contadores-uso). Owners are never counted.
export function UsoAdmin({ uso }: { uso: Uso }) {
  if (!uso) return <p className="sans text-sm text-[var(--muted)]">Uso das ferramentas: não deu para ler agora.</p>;
  const pct = (a: number, b: number) => (b ? ` · ${Math.round((a / b) * 100)}%` : "");
  const cartao = (titulo: string, valor: number, nota: string) => <div className="rounded-[20px] border border-[var(--line)] p-5"><p className="adm-rotulo">{titulo}</p><p className="adm-num mt-2 text-4xl">{valor}</p><p className="mt-1 text-[12px] text-[var(--muted)]">{nota}</p></div>;
  const { fit, personalizador: p, pedidos } = uso;
  return <section className="sans adm-vidro space-y-5 p-5 md:p-8">
    <div><p className="adm-rotulo">Uso das ferramentas</p><p className="mt-1 text-[13px] text-[var(--muted)]">Pessoas diferentes desde {new Date(uso.desde).toLocaleDateString("pt-BR")}, sem contar vocês, donos. Começou a medir em 15/12/2026.</p></div>
    <div><p className="mb-2 text-[15px] font-semibold">Meranno Fit</p><div className="grid gap-3 md:grid-cols-3">
      {cartao("Abriram", fit.abriu, `pelo produto ${fit.produto} · pela página ${fit.pagina}`)}
      {cartao("Viram o tamanho", fit.preencheu, `preencheram altura e peso${pct(fit.preencheu, fit.abriu)}`)}
      {cartao("Completaram", fit.completou, `as 5 medidas${pct(fit.completou, fit.abriu)}`)}
    </div></div>
    <div><p className="mb-2 text-[15px] font-semibold">Personalizador</p><div className="grid gap-3 md:grid-cols-3">
      {cartao("Abriram", p.abriu, "entraram no Personalizador")}
      {cartao("Montaram estampa", p.criou, `colocaram uma estampa na camiseta${pct(p.criou, p.abriu)}`)}
      {cartao("Enviaram", p.enviou, `para validação ou carrinho${pct(p.enviou, p.abriu)}`)}
    </div></div>
    <div><p className="mb-2 text-[15px] font-semibold">Pedidos</p><div className="grid gap-3 md:grid-cols-2">
      {cartao("De quem usou o Fit", pedidos.comFit, `${pedidos.comFitPagos} pagos`)}
      {cartao("De quem não usou", pedidos.semFit, `${pedidos.semFitPagos} pagos`)}
    </div></div>
  </section>;
}
