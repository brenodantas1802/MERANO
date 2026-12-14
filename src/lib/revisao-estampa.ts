// The team's check of a Personalizador print (owners, 2026-12-05; 2026-12-14: "status bem visível (Em aprovação /
// Aprovada / Recusada / Pedir alteração), e motivo obrigatório ao Recusar e ao Pedir alteração (texto, só para a
// equipe, guardado e mostrado no histórico)"). The reason goes in `motivoEquipe`, which the customer's pages never read;
// every decision is kept in `historico`.

export const DECISOES = ["aprovada", "recusada", "alteracao"] as const;
export type Decisao = (typeof DECISOES)[number];
// A print the team may still decide on (once ordered it is only noted, as before).
export const DECIDIVEIS = ["em_validacao", "aprovada", "recusada", "alteracao"];

export const STATUS_REVISAO: Record<string, { rotulo: string; tom: "espera" | "ok" | "nao" | "ajuste" | "neutro" }> = {
  em_validacao: { rotulo: "Em aprovação", tom: "espera" },
  aprovada: { rotulo: "Aprovada", tom: "ok" },
  recusada: { rotulo: "Recusada", tom: "nao" },
  alteracao: { rotulo: "Pedir alteração", tom: "ajuste" },
};
export const BOTAO_DECISAO: Record<Decisao, string> = { aprovada: "Aprovar", recusada: "Recusar", alteracao: "Pedir alteração" };

export type Historico = { status: Decisao; motivo?: string; responsavel: string; data: string };
export type Revisao = { automatica?: string; humana?: string; responsavel?: string; data?: string; motivo?: string; motivoEquipe?: string; direitosTerceiros?: boolean; historico?: Historico[] };

export const MOTIVO_MAX = 500;

export function conferirDecisao(decisao: unknown, motivo: unknown): { erro: string } | { decisao: Decisao; motivo: string } {
  if (typeof decisao !== "string" || !(DECISOES as readonly string[]).includes(decisao)) return { erro: "Revisão inválida." };
  const texto = typeof motivo === "string" ? motivo.trim().slice(0, MOTIVO_MAX) : "";
  if (decisao !== "aprovada" && texto.length < 3) return { erro: decisao === "recusada" ? "Escreva o motivo da recusa (fica só para a equipe)." : "Escreva o que precisa ser alterado (fica só para a equipe)." };
  return { decisao: decisao as Decisao, motivo: decisao === "aprovada" ? "" : texto };
}

export function novaRevisao(anterior: Revisao | undefined, decisao: Decisao, motivo: string, responsavel: string, data: string): Revisao {
  const { motivo: _antigo, motivoEquipe: _antigoEquipe, ...resto } = anterior ?? {};
  void _antigo; void _antigoEquipe;
  const passo: Historico = { status: decisao, ...(motivo ? { motivo } : {}), responsavel, data };
  return { ...resto, humana: decisao, responsavel, data, ...(motivo ? { motivoEquipe: motivo } : {}), historico: [...(anterior?.historico ?? []), passo] };
}
