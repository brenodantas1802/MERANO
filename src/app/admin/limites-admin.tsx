"use client";

import { useActionState } from "react";
import { mandarEmailTeste, salvarLimites, type RespostaLimites } from "./limites-acoes";

// The day's limits of what spends OpenRouter credit (owners, 2026-12-06), today's use, and the OpenRouter balance.
// Read in page.tsx. At 80% and at 100% of a day's limit, and with under US$ 5 of balance, the team gets an e-mail.
export type UsoHoje = { provador: number; personalizador: number };
export type LimitesAdminDados = {
  limites: { provador_dia: number; provador_pessoa: number; personalizador_dia: number; atualizado_em: string | null; atualizado_por: string | null };
  hoje: UsoHoje;
  saldos: { uso: string; credito: number; limiteChave: number | null }[] | null;
  emailLigado: boolean;
};

const campo = "mt-1.5 block h-11 w-full rounded-[12px] border border-[var(--line)] bg-[var(--campo)] px-3 text-[15px] tabular-nums outline-none focus:border-[var(--vinho)]/60";
const dolar = (valor: number) => `US$ ${valor.toFixed(2).replace(".", ",")}`;

function Barra({ titulo, usado, limite, unidade }: { titulo: string; usado: number; limite: number; unidade: string }) {
  const parte = limite > 0 ? Math.min(1, usado / limite) : 1;
  return <div className="rounded-[20px] border border-[var(--line)] p-5">
    <p className="sans text-xs uppercase tracking-[.14em] text-[var(--muted)]">{titulo} hoje</p>
    <p className="display mt-2 text-4xl tabular-nums">{usado}<span className="text-[var(--muted)]"> / {limite}</span></p>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--trilho)]"><div className={`h-full rounded-full ${parte >= 0.8 ? "bg-[var(--perda)]" : "bg-[var(--vinho)]"}`} style={{ width: `${parte * 100}%` }} /></div>
    <p className="sans mt-2 text-xs text-[var(--muted)]">{unidade} · {limite > 0 ? `${Math.round(parte * 100)}% do limite` : "desligado (limite 0)"}</p>
  </div>;
}

// Whether the site's e-mails are on, and a button that sends one to the brand's inbox to prove it.
function EmailDoSite({ ligado }: { ligado: boolean }) {
  const [resposta, testar, testando] = useActionState<RespostaLimites>(mandarEmailTeste, null);
  return <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--line)] p-5">
    <div>
      <p className="sans text-xs uppercase tracking-[.14em] text-[var(--muted)]">E-mails do site</p>
      <p className="sans mt-1 text-[15px]">{ligado ? "Ligados: saem pelo contato.meranno@gmail.com" : "Desligados: falta a senha de app do Gmail na Vercel"}</p>
      {resposta && <p role={resposta.tipo === "erro" ? "alert" : "status"} className={`sans mt-1 text-sm ${resposta.tipo === "erro" ? "text-[var(--perda)]" : "text-[var(--ganho)]"}`}>{resposta.texto}</p>}
    </div>
    <form action={testar}><button type="submit" disabled={testando || !ligado} className="press sans h-11 rounded-full border border-[var(--line)] px-5 text-[11px] uppercase tracking-[.12em] hover:bg-[var(--realce)] disabled:opacity-50">{testando ? "Enviando…" : "Mandar e-mail de teste"}</button></form>
  </div>;
}

export function LimitesAdmin({ dados }: { dados: LimitesAdminDados }) {
  const { limites, hoje, saldos, emailLigado } = dados;
  const [resposta, salvar, salvando] = useActionState<RespostaLimites, FormData>(salvarLimites, null);
  return <section className="mb-24">
    <p className="sans mb-4 text-[11px] uppercase tracking-[.2em] text-[var(--muted)]">Provador e Personalizador</p>
    <h2 className="display text-6xl">Limites.</h2>
    <p className="sans mt-4 max-w-2xl text-sm text-[var(--muted)]">Cada prova do Provador e cada imagem do Personalizador gastam saldo do OpenRouter, por isso há um limite por dia (o dia vira à meia-noite de Brasília). {emailLigado ? "Quando um deles passa de 80% do dia, chega ao limite, ou o saldo cai abaixo de US$ 5, chega um e-mail no contato.meranno@gmail.com." : "Os avisos por e-mail (80% do dia, limite atingido, saldo abaixo de US$ 5) começam quando a senha de app do Gmail estiver na Vercel."} Para liberar mais, aumente aqui: vale em até 30 segundos.</p>

    <div className="mt-8 grid gap-3 md:grid-cols-3">
      <Barra titulo="Provador" usado={hoje.provador} limite={limites.provador_dia} unidade="provas" />
      <Barra titulo="Personalizador" usado={hoje.personalizador} limite={limites.personalizador_dia} unidade="imagens" />
      <div className="rounded-[20px] border border-[var(--line)] p-5">
        <p className="sans text-xs uppercase tracking-[.14em] text-[var(--muted)]">Saldo do OpenRouter</p>
        {saldos === null || saldos.length === 0 ? <p className="sans mt-3 text-sm text-[var(--muted)]">Não consegui ler o saldo agora.</p> : saldos.map((saldo) => {
          const disponivel = Math.min(saldo.credito, saldo.limiteChave ?? Infinity);
          return <div key={saldo.uso} className="mt-2">
            <p className={`display text-4xl tabular-nums ${disponivel < 5 ? "text-[var(--perda)]" : ""}`}>{dolar(disponivel)}</p>
            <p className="sans text-xs text-[var(--muted)]">{saldo.uso} · crédito {dolar(saldo.credito)}{saldo.limiteChave !== null ? ` · a chave ainda pode gastar ${dolar(saldo.limiteChave)} este mês` : ""}</p>
          </div>;
        })}
        <p className="sans mt-3 text-xs"><a href="https://openrouter.ai/settings/credits" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Créditos e recarga automática</a> · <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Limite das chaves</a></p>
      </div>
    </div>

    <form action={salvar} className="mt-6 rounded-[20px] border border-[var(--line)] p-5">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3 md:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="sans block text-[12px] text-[var(--muted)]">Provador: provas por dia (site todo)<input name="provador_dia" required type="number" min={0} max={10000} step={1} inputMode="numeric" defaultValue={limites.provador_dia} className={campo} /></label>
        <label className="sans block text-[12px] text-[var(--muted)]">Provador: provas por pessoa por dia<input name="provador_pessoa" required type="number" min={1} max={500} step={1} inputMode="numeric" defaultValue={limites.provador_pessoa} className={campo} /></label>
        <label className="sans block text-[12px] text-[var(--muted)]">Personalizador: imagens por dia (site todo)<input name="personalizador_dia" required type="number" min={0} max={10000} step={1} inputMode="numeric" defaultValue={limites.personalizador_dia} className={campo} /></label>
        <button type="submit" disabled={salvando} className="press sans h-11 rounded-full bg-[var(--vinho)] px-6 text-[11px] uppercase tracking-[.12em] text-[var(--creme)] disabled:opacity-60">{salvando ? "Salvando…" : "Salvar"}</button>
      </div>
      {resposta && <p role={resposta.tipo === "erro" ? "alert" : "status"} className={`sans mt-3 text-sm ${resposta.tipo === "erro" ? "text-[var(--vinho)]" : "text-[var(--ganho)]"}`}>{resposta.texto}</p>}
      {limites.atualizado_por && <p className="sans mt-3 text-xs text-[var(--muted)]">Mudado por {limites.atualizado_por}{limites.atualizado_em ? ` em ${new Date(limites.atualizado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}` : ""}.</p>}
    </form>
    <EmailDoSite ligado={emailLigado} />
  </section>;
}
