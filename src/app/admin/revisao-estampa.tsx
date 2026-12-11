"use client";
import { useState, useTransition } from "react";
import { revisarEstampa } from "./revisao-estampa-acoes";

type Revisao = { automatica?: string; humana?: string; responsavel?: string; data?: string; motivo?: string; direitosTerceiros?: boolean };

// Approve or refuse a print by hand. Prints waiting for validation (and decided ones not yet ordered, to undo a
// mistake) change status; prints already in an order only get the review noted.
export function RevisaoEstampa({ id, status, revisao }: { id: string; status: string; revisao?: Revisao }) {
  const [checked, setChecked] = useState(false), [motivo, setMotivo] = useState(""), [pending, start] = useTransition(), [error, setError] = useState("");
  const decidivel = ["em_validacao", "aprovada", "recusada", "pedida"].includes(status);
  const aguardando = status === "em_validacao";
  const decidir = (decisao: "aprovada" | "recusada") => start(async () => {
    setError("");
    const result = await revisarEstampa(id, decisao, motivo);
    if (result.erro) setError(result.erro);
    else { setChecked(false); setMotivo(""); }
  });
  return <div className="my-3 space-y-2 border-t border-[var(--line)] pt-3">
    <p><strong>Revisão humana: {aguardando ? "pendente" : revisao?.humana ?? "pendente"}</strong></p>
    {revisao?.direitosTerceiros && <p role="note" className="border-l-2 border-[var(--ink)] pl-2"><strong>Conferir direitos:</strong> a verificação automática viu escudo, logo, marca, personagem ou pessoa real. Aprove, peça um ajuste por e-mail (como o “MERANNO com 2 Ns”) ou recuse.</p>}
    {aguardando && <p className="text-[var(--muted)]">A verificação automática não basta. Confira arte, marca, texto, direitos de uso, conteúdo e os dois mockups antes de liberar para a compra.</p>}
    {revisao?.responsavel && !aguardando && <p>Revisado por {revisao.responsavel}{revisao.data ? " em " + new Date(revisao.data).toLocaleString("pt-BR") : ""}.</p>}
    {revisao?.motivo && status === "recusada" && <p>Motivo para o cliente: “{revisao.motivo}”</p>}
    {decidivel && <>
      <label className="flex items-start gap-2"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} disabled={pending} />Conferi manualmente os arquivos e a prévia final.</label>
      {status !== "pedida" && <label className="block"><span className="text-[var(--muted)]">Motivo, se recusar (o cliente vê)</span><input type="text" value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} disabled={pending} placeholder="Ex.: a arte usa uma marca registrada." className="mt-1 h-9 w-full border border-[var(--line)] bg-[var(--campo)] px-2" /></label>}
      <div className="flex flex-wrap gap-3">
        {(["aprovada", "recusada"] as const).filter((decisao) => decisao !== status).map((decisao) => <button type="button" key={decisao} className="underline underline-offset-4 disabled:opacity-40" disabled={!checked || pending} onClick={() => decidir(decisao)}>{decisao === "aprovada" ? "Aprovar estampa" : "Recusar estampa"}</button>)}
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
