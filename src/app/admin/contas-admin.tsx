"use client";

import { useState, useTransition } from "react";
import { Check, Copy } from "lucide-react";
import { mudarAdmin, type RespostaEquipe } from "./equipe-acoes";

// Every account on the site (Supabase Auth), last access first. Read with the secret key in page.tsx.
export type Conta = { id: string; email: string | null; nome: string | null; google: boolean; senha: boolean; criado_em: string; ultimo_acesso: string | null; semana: boolean };
export type Admins = { fixos: string[]; painel: string[]; voce: string };

const MOSTRAR = 40;

function CopiarLink({ link }: { link: string }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // The link stays visible and selectable.
    }
  }
  return <div className="mt-6 flex min-w-0 items-center gap-2">
    <code className="sans min-w-0 flex-1 select-all truncate rounded-full bg-[var(--areia)] px-4 py-3 text-[14px]">{link}</code>
    <button type="button" onClick={copiar} className="sans press flex h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--vinho)] px-5 text-[12px] uppercase tracking-[.12em] text-[var(--creme)]">{copiado ? <><Check size={14} /> Copiado</> : <><Copy size={14} /> Copiar link</>}</button>
  </div>;
}

// Makes or unmakes an administrator: the person then sees "Painel da equipe" in the menu and gets into the closed site
// through /equipe (signed in with Google). Your own access can't be taken away from the panel.
function BotaoAdmin({ email, admins }: { email: string; admins: Admins }) {
  const [salvando, startTransition] = useTransition();
  const [resposta, setResposta] = useState<RespostaEquipe>(null);
  const alvo = email.toLowerCase();
  if (admins.fixos.includes(alvo)) return <span className="sans rounded-full bg-[var(--areia)] px-3 py-1.5 text-[11px] uppercase tracking-[.12em]">Dono</span>;
  if (alvo === admins.voce) return <span className="sans rounded-full bg-[var(--areia)] px-3 py-1.5 text-[11px] uppercase tracking-[.12em]">Admin · você</span>;
  const ehAdmin = admins.painel.includes(alvo);
  return <span className="flex flex-col items-end">
    <button type="button" disabled={salvando} onClick={() => startTransition(async () => setResposta(await mudarAdmin(alvo, !ehAdmin)))} aria-pressed={ehAdmin} className={`press sans h-9 rounded-full px-3.5 text-[11px] uppercase tracking-[.12em] ${ehAdmin ? "bg-[var(--vinho)] text-[var(--creme)]" : "border border-[var(--line)] hover:bg-[var(--realce)]"} ${salvando ? "opacity-50" : ""}`}>{ehAdmin ? "Admin ✓" : "Tornar admin"}</button>
    {resposta?.tipo === "erro" && <span role="alert" className="sans mt-1 text-[11px] text-[var(--perda)]">{resposta.texto}</span>}
  </span>;
}

const daEquipe = (conta: Conta, admins: Admins) => {
  const email = conta.email?.toLowerCase() ?? "";
  return admins.fixos.includes(email) || admins.painel.includes(email);
};

const SP = "America/Sao_Paulo";
const dia = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: SP });
const diaHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: SP });

function Linha({ conta, admins }: { conta: Conta; admins: Admins }) {
  const entra = [conta.google && "Google", conta.senha && "e-mail e senha"].filter(Boolean).join(" ou ") || "outro jeito";
  const ehAdmin = daEquipe(conta, admins);
  return <li className="flex flex-wrap items-center justify-between gap-3 py-3">
    <div className="min-w-0">
      <p className="truncate text-[16px]">{conta.nome || conta.email || "Sem e-mail"}</p>
      <p className="sans text-xs leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">{conta.nome && conta.email ? `${conta.email} · ` : ""}entra com {entra} · conta de {dia(conta.criado_em)} · {conta.ultimo_acesso ? `último acesso ${diaHora(conta.ultimo_acesso)}` : "nunca entrou"}</p>
      {ehAdmin && !conta.google && <p className="sans mt-0.5 text-xs text-[var(--vinho)]">Para abrir o painel e entrar no site fechado, essa pessoa precisa entrar com o Google.</p>}
    </div>
    {conta.email && <BotaoAdmin email={conta.email} admins={admins} />}
  </li>;
}

// The team and the accounts: whether the site is closed (PRE_VENDA=1 on Vercel) and when it opens on its own
// (SITE_ABRE_EM), the team's way in, who is an administrator, and every account created on the site.
export function ContasAdmin({ contas, admins, origem, siteFechado, abreEm }: { contas: Conta[] | null; admins: Admins; origem: string; siteFechado: boolean; abreEm: string | null }) {
  const [busca, setBusca] = useState("");
  const [todas, setTodas] = useState(false);
  const termo = busca.trim().toLowerCase();
  const achadas = (contas ?? []).filter((conta) => !termo || `${conta.nome ?? ""} ${conta.email ?? ""}`.toLowerCase().includes(termo));
  const visiveis = todas || termo ? achadas : achadas.slice(0, MOSTRAR);
  const semana = (contas ?? []).filter((conta) => conta.semana).length;
  return <section className="mb-24">
    <p className="sans mb-4 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Equipe e contas</p>
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h2 className="display text-6xl">Quem já entrou.</h2>
      <span className={`sans rounded-full px-4 py-2 text-[11px] uppercase tracking-[.14em] ${siteFechado ? "bg-[var(--vinho)] text-[var(--creme)]" : "bg-[var(--areia)] text-[var(--ink)]"}`}>{siteFechado ? "Site fechado" : "Site aberto"}</span>
    </div>
    <p className="sans mt-4 max-w-2xl text-sm text-[var(--muted)]">{siteFechado ? `O site está fechado: quem é de fora vê “Coming soon”.${abreEm ? ` Ele abre sozinho para todo mundo em ${new Date(abreEm).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(", ", " às ")}.` : ""} A equipe (donos e administradores) entra por este link, com o Google.` : "O site está aberto para todo mundo. Para fechar, ligue PRE_VENDA=1 na Vercel; aí a equipe entra por este link."}</p>
    <CopiarLink link={`${origem}/equipe`} />
    <p className="sans mt-4 text-[13px] text-[var(--muted)]"><b className="font-medium text-[var(--ink)]">Administradores:</b> {[...admins.fixos.map((email) => `${email} (dono)`), ...admins.painel].join(" · ") || "nenhum"}. “Tornar admin”, ao lado da pessoa abaixo, libera o Painel da equipe e o site fechado; “Admin ✓” tira. Ela precisa entrar com o Google, com esse mesmo e-mail. Os donos fixos só mudam na Vercel (<code>OWNER_EMAILS</code>).</p>
    {contas === null ? <p className="sans mt-8 max-w-2xl text-sm text-[var(--muted)]">Para ver as contas, cadastre <code>SUPABASE_SECRET_KEY</code> na Vercel.</p> : <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="sans text-xs uppercase tracking-[.14em] text-[var(--muted)]">{contas.length} {contas.length === 1 ? "conta" : "contas"} · {semana} {semana === 1 ? "entrou" : "entraram"} nos últimos 7 dias · {admins.fixos.length + admins.painel.length} com acesso ao painel</p>
        <input type="search" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Buscar nome ou e-mail" aria-label="Buscar conta por nome ou e-mail" className="sans h-11 w-full rounded-full border border-[var(--line)] bg-[var(--campo)] px-4 text-[14px] outline-none focus:border-[var(--vinho)]/60 sm:w-72" />
      </div>
      {visiveis.length ? <ul className="mt-2 divide-y divide-[var(--line)] border-y border-[var(--line)]">{visiveis.map((conta) => <Linha key={conta.id} conta={conta} admins={admins} />)}</ul>
        : <p className="sans mt-4 text-sm text-[var(--muted)]">{termo ? "Ninguém com esse nome ou e-mail." : "Ninguém criou conta ainda."}</p>}
      {!todas && !termo && achadas.length > MOSTRAR && <button type="button" onClick={() => setTodas(true)} className="press sans mt-4 h-11 rounded-full border border-[var(--line)] px-5 text-[12px] uppercase tracking-[.12em] hover:bg-[var(--realce)]">Ver todas as {achadas.length}</button>}
    </>}
  </section>;
}
