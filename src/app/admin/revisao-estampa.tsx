"use client";
import { useState, useTransition } from "react";
import { BOTAO_DECISAO, DECISOES, STATUS_REVISAO, type Decisao, type Revisao } from "@/lib/revisao-estampa";
import { revisarEstampa } from "./revisao-estampa-acoes";

// The other statuses of a print, after the team's decision (lib/revisao-estampa has the four of the review).
const OUTROS: Record<string, string> = { no_carrinho: "No carrinho", pedida: "Pedida", em_producao: "Em produção", entregue: "Entregue", cancelada: "Cancelada" };
const TONS: Record<string, string> = {
  espera: "bg-[#F3E3B5] text-[#5A4300]",
  ok: "bg-[#D6EDDC] text-[#14532D]",
  nao: "bg-[#F4D5D2] text-[#7F1D1D]",
  ajuste: "bg-[#DCE6F6] text-[#1E3A6E]",
  neutro: "bg-[var(--line)] text-[var(--ink)]",
};

// The status, big enough to read at a glance (owners, 2026-12-14).
export function StatusEstampa({ status }: { status: string }) {
  const s = STATUS_REVISAO[status] ?? { rotulo: OUTROS[status] ?? status, tom: "neutro" as const };
  return <p><span className={`inline-block rounded-full px-3 py-1 text-[12px] font-semibold uppercase tracking-[.08em] ${TONS[s.tom]}`}>{s.rotulo}</span></p>;
}

const data = (iso?: string) => (iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");

// Approve, refuse or ask for a change. Refusing and asking for a change need a reason, which only the team sees, kept
// in the history. Prints waiting (and decided ones not yet ordered, to undo a mistake) change status; prints already
// in an order only get the review noted.
export function RevisaoEstampa({ id, status, revisao }: { id: string; status: string; revisao?: Revisao }) {
  const [escolha, setEscolha] = useState<Decisao | null>(null), [motivo, setMotivo] = useState(""), [conferi, setConferi] = useState(false), [pending, start] = useTransition(), [error, setError] = useState("");
  const decidivel = ["em_validacao", "aprovada", "recusada", "alteracao", "pedida"].includes(status);
  const opcoes = DECISOES.filter((d) => d !== status && !(status === "pedida" && d === "alteracao"));
  const precisaMotivo = escolha === "recusada" || escolha === "alteracao";
  const historico = revisao?.historico ?? [];
  const confirmar = () => start(async () => {
    if (!escolha) return;
    setError("");
    const result = await revisarEstampa(id, escolha, motivo);
    if (result.erro) setError(result.erro);
    else { setEscolha(null); setMotivo(""); setConferi(false); }
  });
  return <div className="my-3 space-y-2 border-t border-[var(--line)] pt-3">
    {revisao?.direitosTerceiros && <p role="note" className="border-l-2 border-[var(--ink)] pl-2"><strong>Conferir direitos:</strong> a verificação automática viu escudo, logo, marca, personagem ou pessoa real.</p>}
    {revisao?.motivoEquipe && <p className="border-l-2 border-[var(--vinho)] pl-2"><span className="text-[var(--muted)]">Motivo (só equipe): </span>{revisao.motivoEquipe}</p>}
    {decidivel && <>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((d) => <button type="button" key={d} aria-pressed={escolha === d} disabled={pending} onClick={() => { setEscolha(escolha === d ? null : d); setError(""); }}
          className={`rounded-full border px-3 py-1.5 text-[12px] ${escolha === d ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]" : "border-[var(--line)]"}`}>{BOTAO_DECISAO[d]}</button>)}
      </div>
      {escolha && <div className="space-y-2 rounded border border-[var(--line)] p-2">
        {precisaMotivo && <label className="block"><span className="text-[var(--muted)]">{escolha === "recusada" ? "Motivo da recusa" : "O que precisa mudar"} (obrigatório, só para a equipe)</span>
          <textarea value={motivo} maxLength={500} rows={3} onChange={(e) => setMotivo(e.target.value)} disabled={pending} className="mt-1 w-full border border-[var(--line)] bg-transparent p-2" /></label>}
        <label className="flex items-start gap-2"><input type="checkbox" checked={conferi} onChange={(e) => setConferi(e.target.checked)} disabled={pending} />Conferi a arte, a frente, as costas e os direitos de uso.</label>
        <button type="button" onClick={confirmar} disabled={pending || !conferi || (precisaMotivo && motivo.trim().length < 3)} className="rounded-full bg-[var(--ink)] px-4 py-1.5 text-[12px] text-[var(--paper)] disabled:opacity-40">{pending ? "Salvando…" : `Confirmar: ${BOTAO_DECISAO[escolha]}`}</button>
      </div>}
    </>}
    {error && <p role="alert" className="text-[var(--vinho)]">{error}</p>}
    {historico.length > 0 && <details>
      <summary className="cursor-pointer text-[var(--muted)]">Histórico ({historico.length})</summary>
      <ol className="mt-1 space-y-1">{historico.map((h, i) => <li key={i}><b>{STATUS_REVISAO[h.status]?.rotulo ?? h.status}</b> · {data(h.data)} · {h.responsavel}{h.motivo ? <span className="block text-[var(--muted)]">“{h.motivo}”</span> : null}</li>)}</ol>
    </details>}
    {!historico.length && revisao?.responsavel && status !== "em_validacao" && <p className="text-[var(--muted)]">Revisado por {revisao.responsavel}{revisao.data ? ` em ${data(revisao.data)}` : ""}.</p>}
  </div>;
}
