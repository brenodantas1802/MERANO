"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Pencil, Plus, Search, Trash2, ExternalLink } from "lucide-react";
import { apagarSenha, revelarSenha, salvarSenha, type RespostaCofre } from "./cofre-acoes";

// The company's passwords (cofre-acoes). The list carries no password: each one is fetched when an owner asks for it,
// shown for 30 seconds and forgotten. `null`: whoever is signed in is not a fixed owner, so the vault stays shut.
export type EntradaCofre = { id: string; nome: string; usuario: string; link: string; notas: string; temSenha: boolean; atualizado_em: string; atualizado_por: string | null; vista_em: string | null; vista_por: string | null };

const campo = "mt-1.5 block h-11 w-full rounded-[12px] border border-[var(--line)] bg-[var(--campo)] px-3 text-[15px] outline-none focus:border-[var(--ink)]/40";
const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");

function copiar(texto: string, avisar: () => void) {
  navigator.clipboard?.writeText(texto).then(avisar, () => undefined);
}

function Formulario({ entrada, fechar }: { entrada?: EntradaCofre; fechar: () => void }) {
  const [resposta, salvar, salvando] = useActionState<RespostaCofre, FormData>(salvarSenha, null);
  const [ver, setVer] = useState(false);
  useEffect(() => { if (resposta?.tipo === "ok") fechar(); }, [resposta, fechar]);
  return <form action={salvar} className="adm-vidro-interno mt-4 p-5">
    {entrada && <input type="hidden" name="id" value={entrada.id} />}
    <div className="grid gap-3 md:grid-cols-2">
      <label className="block text-[12px] text-[var(--muted)]">Nome (o que é)<input name="nome" required maxLength={80} defaultValue={entrada?.nome} placeholder="Ex.: Instagram" className={campo} /></label>
      <label className="block text-[12px] text-[var(--muted)]">Login ou e-mail<input name="usuario" maxLength={200} defaultValue={entrada?.usuario} autoComplete="off" className={campo} /></label>
      <label className="block text-[12px] text-[var(--muted)]">Senha {entrada?.temSenha ? "(em branco: fica a de agora)" : ""}
        <span className="relative block"><input name="senha" type={ver ? "text" : "password"} maxLength={500} autoComplete="new-password" className={`${campo} pr-11`} />
          <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Esconder a senha" : "Mostrar a senha"} className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]">{ver ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
      </label>
      <label className="block text-[12px] text-[var(--muted)]">Link (onde entra)<input name="link" type="url" maxLength={300} defaultValue={entrada?.link} placeholder="https://" className={campo} /></label>
      <label className="block text-[12px] text-[var(--muted)] md:col-span-2">Observações<input name="notas" maxLength={1000} defaultValue={entrada?.notas} className={campo} /></label>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button type="submit" disabled={salvando} className="adm-botao-escuro">{salvando ? "Salvando…" : "Salvar"}</button>
      <button type="button" onClick={fechar} className="adm-botao">Cancelar</button>
      {resposta?.tipo === "erro" && <p role="alert" className="text-sm text-[var(--perda)]">{resposta.texto}</p>}
    </div>
  </form>;
}

function Linha({ entrada }: { entrada: EntradaCofre }) {
  const [senha, setSenha] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [editando, setEditando] = useState(false);
  const [abrindo, startTransition] = useTransition();
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(relogio.current), []);
  const avisar = (texto: string) => { setAviso(texto); setTimeout(() => setAviso(""), 2000); };
  const buscar = (depois: (senha: string) => void) => startTransition(async () => {
    const resposta = await revelarSenha(entrada.id);
    if (!resposta.ok) { avisar(resposta.erro); return; }
    depois(resposta.senha);
  });
  const mostrar = () => {
    if (senha !== null) { setSenha(null); return; }
    buscar((valor) => { setSenha(valor); clearTimeout(relogio.current); relogio.current = setTimeout(() => setSenha(null), 30_000); });
  };
  const copiarSenha = () => senha !== null ? copiar(senha, () => avisar("Senha copiada")) : buscar((valor) => copiar(valor, () => avisar("Senha copiada")));
  const apagar = () => {
    if (!window.confirm(`Apagar "${entrada.nome}" do cofre? A senha some de vez.`)) return;
    startTransition(async () => { const resposta = await apagarSenha(entrada.id); if (!resposta.ok) avisar(resposta.erro ?? "Não consegui apagar."); });
  };
  return <li className="py-3.5">
    <div className="flex flex-wrap items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--trilho)]"><KeyRound size={16} /></span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate text-[15px] font-medium">{entrada.nome}</p>
        <p className="truncate text-[12px] text-[var(--muted)]">{entrada.usuario ? <button type="button" onClick={() => copiar(entrada.usuario, () => avisar("Login copiado"))} className="hover:text-[var(--ink)]" title="Copiar o login">{entrada.usuario}</button> : "sem login"}{entrada.notas ? ` · ${entrada.notas}` : ""}</p>
      </div>
      <div className="flex min-w-0 items-center gap-1">
        <span className={`adm-num mr-1 min-w-24 truncate text-[14px] ${senha !== null ? "" : "tracking-[.18em] text-[var(--muted)]"}`} aria-live="polite">{entrada.temSenha ? (senha ?? "••••••••") : <span className="adm-pilula adm-pilula-suave tracking-normal">Falta a senha</span>}</span>
        {entrada.temSenha && <>
          <button type="button" onClick={mostrar} disabled={abrindo} aria-label={senha !== null ? `Esconder a senha de ${entrada.nome}` : `Mostrar a senha de ${entrada.nome}`} className="adm-icone">{senha !== null ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          <button type="button" onClick={copiarSenha} disabled={abrindo} aria-label={`Copiar a senha de ${entrada.nome}`} className="adm-icone">{aviso === "Senha copiada" ? <Check size={16} /> : <Copy size={16} />}</button>
        </>}
        {entrada.link && <a href={entrada.link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${entrada.nome}`} className="adm-icone"><ExternalLink size={16} /></a>}
        <button type="button" onClick={() => setEditando((v) => !v)} aria-label={`Editar ${entrada.nome}`} className="adm-icone"><Pencil size={16} /></button>
        <button type="button" onClick={apagar} disabled={abrindo} aria-label={`Apagar ${entrada.nome}`} className="adm-icone"><Trash2 size={16} /></button>
      </div>
    </div>
    {aviso && <p role="status" className="mt-1 pl-[52px] text-[12px] text-[var(--muted)]">{aviso}</p>}
    {editando && <Formulario entrada={entrada} fechar={() => setEditando(false)} />}
    {(entrada.vista_em || entrada.atualizado_por) && <p className="mt-1 pl-[52px] text-[11px] text-[var(--muted)]">{entrada.atualizado_por && entrada.atualizado_por !== "claude" ? `Mudada por ${entrada.atualizado_por} em ${quando(entrada.atualizado_em)}` : ""}{entrada.vista_em ? `${entrada.atualizado_por && entrada.atualizado_por !== "claude" ? " · " : ""}vista por ${entrada.vista_por} em ${quando(entrada.vista_em)}` : ""}</p>}
  </li>;
}

export function CofreAdmin({ entradas }: { entradas: EntradaCofre[] | null }) {
  const [busca, setBusca] = useState("");
  const [nova, setNova] = useState(false);
  if (entradas === null) return <p className="text-sm text-[var(--muted)]">Só os donos (OWNER_EMAILS na Vercel), entrando com o Google, abrem o cofre de senhas.</p>;
  const termo = busca.trim().toLowerCase();
  const lista = entradas.filter((entrada) => !termo || `${entrada.nome} ${entrada.usuario} ${entrada.notas}`.toLowerCase().includes(termo));
  const faltam = entradas.filter((entrada) => !entrada.temSenha).length;
  return <div>
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--campo)] px-4">
        <Search size={15} className="shrink-0 text-[var(--muted)]" />
        <input type="search" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Buscar" aria-label="Buscar senha" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </div>
      <button type="button" onClick={() => setNova((v) => !v)} className="adm-botao-escuro"><Plus size={15} /> Nova senha</button>
    </div>
    {nova && <Formulario fechar={() => setNova(false)} />}
    <p className="mt-5 text-[12px] text-[var(--muted)]">{entradas.length} {entradas.length === 1 ? "conta" : "contas"}{faltam ? ` · ${faltam} sem senha ainda` : ""} · a senha aparece por 30 segundos e o painel anota quem viu.</p>
    {lista.length ? <ul className="mt-2 divide-y divide-[var(--line)]">{lista.map((entrada) => <Linha key={entrada.id} entrada={entrada} />)}</ul>
      : <p className="mt-6 text-sm text-[var(--muted)]">{termo ? "Nada com esse nome." : "Nenhuma senha guardada ainda."}</p>}
  </div>;
}
