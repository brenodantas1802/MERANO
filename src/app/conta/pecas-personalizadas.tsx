import Link from "next/link";
import { createSecretClient } from "@/lib/supabase/publico";
import { AdicionarPersonalizada } from "./adicionar-personalizada";

// "Peças personalizadas" in Minha conta (owners, 2026-12-05): a print sent from the Personalizador waits for the
// MERANNO team to check it by hand (/admin → Estampas), up to 48 hours. Here the customer follows it and, once it is
// approved, puts it in the cart. Only the account that made it sees it (usuario_id, read with the secret key).
export type Peca = {
  id: string;
  criada_em: string;
  status: string;
  tamanho: string;
  pedido: string | null;
  painel: { fitName?: string; fabricName?: string; posicao?: string; paleta?: string[] };
  ficha: { arquivos?: Record<string, string>; revisao?: { motivo?: string } };
};

const PRAZO_HORAS = 48;
const dataHora = (data: Date) => data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às");

function Situacao({ peca }: { peca: Peca }) {
  if (peca.status === "em_validacao") return <p className="text-[13px] text-[var(--muted)]">Em validação pela equipe de supervisão da MERANNO · resposta até {dataHora(new Date(new Date(peca.criada_em).getTime() + PRAZO_HORAS * 36e5))}</p>;
  if (peca.status === "recusada") return <div className="text-[13px]"><p className="text-[#8a3a2c]">Não aprovada pela equipe.</p>{peca.ficha.revisao?.motivo && <p className="mt-1 text-[var(--muted)]">{peca.ficha.revisao.motivo}</p>}<Link href="/personalizar-estampa" className="mt-2 inline-block underline underline-offset-4">Criar outra</Link></div>;
  if (["pedida", "em_producao", "entregue"].includes(peca.status)) return <p className="text-[13px] text-[var(--muted)]">No pedido {peca.pedido ? <Link href="/meus-pedidos" className="underline underline-offset-4">{peca.pedido}</Link> : ""}</p>;
  // The team asked for a change (2026-12-14): it talks to the customer; the reason stays with the team.
  if (peca.status === "alteracao") return <p className="text-[13px] text-[var(--muted)]">A equipe vai falar com você sobre um ajuste nesta estampa.</p>;
  if (peca.status === "cancelada") return <p className="text-[13px] text-[var(--muted)]">Cancelada.</p>;
  return null;
}

export async function PecasPersonalizadas({ usuarioId }: { usuarioId: string }) {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data } = await supabase.from("criacoes_estampa").select("id, criada_em, status, tamanho, pedido, painel, ficha").eq("usuario_id", usuarioId).neq("status", "no_carrinho").order("criada_em", { ascending: false }).limit(20);
  const pecas = (data ?? []) as Peca[];
  if (!pecas.length) return null;
  // The tee as the customer saw it: the mockup of the side that carries the print, by a link valid for an hour.
  const mockup = (peca: Peca) => (peca.painel.posicao === "front" || peca.painel.posicao === "none" ? peca.ficha.arquivos?.mockupFrente : peca.ficha.arquivos?.mockupCostas) ?? peca.ficha.arquivos?.mockupCostas ?? peca.ficha.arquivos?.mockupFrente;
  const caminhos = pecas.map(mockup).filter((caminho): caminho is string => !!caminho);
  const links = caminhos.length ? await supabase.storage.from("estampas").createSignedUrls(caminhos, 60 * 60) : { data: [] };
  const porCaminho = new Map((links.data ?? []).map((link) => [link.path, link.signedUrl]));
  return <ListaPecas pecas={pecas} fotos={Object.fromEntries(pecas.map((peca) => [peca.id, porCaminho.get(mockup(peca) ?? "") ?? undefined]))} />;
}

export function ListaPecas({ pecas, fotos }: { pecas: Peca[]; fotos: Record<string, string | undefined> }) {
  return (
    <section id="pecas" aria-labelledby="pecas-titulo" className="mt-12 scroll-mt-28">
      <h2 id="pecas-titulo" className="display text-3xl">Peças personalizadas</h2>
      <ul className="mt-5 space-y-3">
        {pecas.map((peca) => {
          const foto = fotos[peca.id];
          const modelagem = peca.painel.fitName ?? "Camiseta";
          return (
            <li key={peca.id} className="flex gap-4 rounded-2xl bg-[var(--superficie)] p-4 shadow-[0px_2px_16px_-6px_rgba(32,28,23,0.18)]">
              <div className="foto-gelo relative aspect-[.82] w-20 shrink-0 overflow-hidden rounded-xl" style={foto ? undefined : { background: peca.painel.paleta?.[0] ?? "var(--areia-clara)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase link, valid for an hour */}
                {foto && <a href={foto} target="_blank" rel="noreferrer"><img src={foto} alt={`Personalizada · ${modelagem}`} className="h-full w-full object-cover" /></a>}
              </div>
              <div className="sans min-w-0 flex-1 space-y-1">
                <p className="text-[15px]">Personalizada · {modelagem}</p>
                <p className="text-[13px] text-[var(--muted)]">Tamanho {peca.tamanho}{peca.painel.fabricName ? ` · ${peca.painel.fabricName}` : ""}</p>
                {peca.status === "aprovada"
                  ? <><p className="text-[13px]">Aprovada pela equipe.</p><AdicionarPersonalizada id={peca.id} tamanho={peca.tamanho} modelagem={modelagem} cor={peca.painel.fabricName ?? ""} foto={foto ?? null} fundo={peca.painel.paleta?.[0] ?? "#e9e4dc"} /></>
                  : <Situacao peca={peca} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
