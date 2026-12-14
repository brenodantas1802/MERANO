import type { Contadores } from "@/lib/contadores-personalizadas";

// Three small cards with the personalised tees (lib/contadores-personalizadas), in the Estoque tab's card style.
// Made on demand, they have no balance; "—" when the count could not be read.
export function ContadoresPersonalizadas({ contadores }: { contadores: Contadores }) {
  const cartao = (titulo: string, valor: number | null, nota: string) => <div className="rounded-[20px] border border-[var(--line)] p-5"><p className="adm-rotulo">{titulo}</p><p className="adm-num mt-2 text-4xl">{valor ?? "—"}</p><p className="mt-1 text-[12px] text-[var(--muted)]">{nota}</p></div>;
  return <div className="grid gap-3 md:grid-cols-3">
    {cartao("Criadas", contadores.criadas, "estampas salvas no Personalizador")}
    {cartao("Aprovadas", contadores.aprovadas, "aprovadas pela equipe")}
    {cartao("Pagas", contadores.pagas, "camisetas em pedidos pagos")}
  </div>;
}
