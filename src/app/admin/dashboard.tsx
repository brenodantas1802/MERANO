"use client";

import Link from "next/link";
import { RevisaoEstampa, StatusEstampa } from "./revisao-estampa";
import type { Revisao } from "@/lib/revisao-estampa";
import { useState, useSyncExternalStore } from "react";
import { Boxes, Gauge, KeyRound, LayoutDashboard, LayoutTemplate, Menu, Moon, Package, Palette, Store, Sun, Tag, Ticket, Users, Wallet, X, type LucideIcon } from "lucide-react";
import "./admin.css";
import { LogoNome, LogoSimbolo } from "@/components/logo-meranno";
import { VisaoGeral, type Vista } from "./visao-geral";
import { CofreAdmin, type EntradaCofre } from "./cofre-admin";
import { VisualSite } from "./visual-site";
import { SignOutButton } from "@/components/auth-buttons";
import type { ConfigFinanceira, Despesa, ResumoFinanceiro } from "@/lib/financeiro";
import { FinanceiroAdmin } from "./financeiro-admin";
import { PedidosAdmin, type ListaPreVenda } from "./pedidos-admin";
import { CuponsAdmin, type CupomAdmin } from "./cupons-admin";
import { ContasAdmin, type Admins, type Conta } from "./contas-admin";
import { PrecosAdmin, type PrecoAdmin } from "./precos-admin";
import { LimitesAdmin, type LimitesAdminDados } from "./limites-admin";
import { EstoqueAdmin, type EstoqueDados } from "./estoque-admin";
import { ContadoresPersonalizadas } from "./contadores-personalizadas";
import { UsoAdmin } from "./uso-admin";
import type { Uso } from "@/lib/contadores-uso";
import type { Contadores } from "@/lib/contadores-personalizadas";
import type { Pedido } from "@/lib/pedidos";
import { descreverMedidas, medidasNaCamiseta, type Corte } from "@/lib/personalizador/medidas-camiseta";

export type CriacaoAdmin = {
  id: string;
  criada_em: string;
  status: string;
  tamanho: string;
  painel: { fit?: string; modelagem?: string; paleta?: string[]; fonte?: string; fabric?: string; fabricName?: string; fitName?: string; marca?: boolean; marcaDescricao?: string; posicao?: string; colecao?: string };
  ficha: { revisao?: Revisao; ideia?: string; texto?: string; assinatura?: string; producao?: { areaTopoCm?: { back: number; front: number }; referenciaCostas?: "costura"; layouts?:Partial<Record<"front"|"back"|"brand",{widthCM:number;heightCM?:number;offsetXCM:number;offsetYCM:number}>>; id?: string; arteCm?: { largura: number; altura: number }; artePx?: { largura: number; altura: number }; arteOriginal?: boolean; marcaCm?: number | null; layout?: { offsetXCM?: number; offsetYCM?: number } | null } };
  prompt: string | null;
  arte_path: string;
  arte_url: string | null;
  arquivos_url: Record<string, string | null>;
  pedido: string | null;
  cliente: { nome?: string; email?: string; celular?: string; cidade?: string } | null;
  email: string | null;
};

// The customer is told the team answers within 24 to 48 hours of sending the print.
const PRAZO_VALIDACAO_HORAS = 48;
const POSICAO: Record<string, string> = { back: "costas", front: "frente", both: "frente e costas", none: "nenhuma (costas sem estampa, só a marca na frente)" };
const cm = (valor?: number) => (valor ?? 0).toLocaleString("pt-BR", { maximumFractionDigits: 1 });

// The print's place on the tee the customer will get, in cm for the size ordered (owners, 2026-12-07). Only prints sent
// since the areas were measured in real cm (they carry areaTopoCm); the parts that are really printed.
function naCamiseta(c: CriacaoAdmin) {
  const p = c.ficha.producao, corte = c.painel.fit;
  if (!p?.areaTopoCm || !p.layouts || (corte !== "regular" && corte !== "oversized" && corte !== "boxy")) return null;
  const posicao = c.painel.posicao ?? "back", usadas = { back: posicao !== "front" && posicao !== "none", front: posicao !== "back" && posicao !== "none", brand: c.painel.marca !== false };
  const layouts = Object.fromEntries(Object.entries(p.layouts).filter(([parte, l]) => l && l.heightCM != null && usadas[parte as keyof typeof usadas]));
  return medidasNaCamiseta(corte as Corte, c.tamanho, layouts as Parameters<typeof medidasNaCamiseta>[2], p.areaTopoCm, p.referenciaCostas);
}

// Prints made in the Personalizador. `null` means the secret key isn't configured, so the list can't be read here.
// Since 2026-12-05 every print is sent for validation first ("Esperando validação", listed first, oldest on top): the
// team approves or refuses it by hand, and only approved ones can be bought, from the customer's Minha conta.
// "Pedida" ones are in an order. "No carrinho" is the old flow (a cart before validation existed).
function Criacoes({ criacoes, contadores }: { criacoes: CriacaoAdmin[] | null; contadores: Contadores }) {
  const pendentes = criacoes?.filter((c) => c.status === "em_validacao").length ?? 0;
  return <section>
    <div className="sans mb-6"><ContadoresPersonalizadas contadores={contadores} /></div>
    {pendentes > 0 && <p className="sans mb-4 inline-block rounded-full bg-[var(--vinho)] px-4 py-2 text-[13px] text-white">{pendentes === 1 ? "1 estampa esperando" : `${pendentes} estampas esperando`} a validação da equipe</p>}
    <p className="sans max-w-2xl text-sm text-[var(--muted)]">Cada estampa enviada pelo Personalizador espera a equipe conferir à mão (o cliente vê “em até 24 a 48 horas”). Aprovada, ela aparece em Minha conta do cliente, pronta para comprar; recusada ou com alteração pedida, o motivo fica só para a equipe, no histórico. Os arquivos para a confecção: arte em PNG a 300 DPI no tamanho da ficha, marca do peito e mockups só de referência. Envie os PNGs como documento no WhatsApp, nunca como foto.</p>
    {criacoes === null ? <p className="sans mt-8 max-w-2xl text-sm text-[var(--muted)]">Para ver as estampas aqui, cadastre a variável <code>SUPABASE_SECRET_KEY</code> (chave secreta do Supabase) na Vercel. Enquanto isso, elas ficam no Supabase: tabela <code>criacoes_estampa</code> e pasta <code>estampas</code> no Storage.</p>
      : criacoes.length === 0 ? <p className="sans mt-8 text-sm text-[var(--muted)]">Nenhuma estampa salva ainda.</p>
      : <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {criacoes.map((c) => {
          const producao = c.ficha.producao;
          const capa = c.painel.posicao === "front" || c.painel.posicao === "none" ? c.arquivos_url.mockupFrente : c.arquivos_url.mockupCostas;
          const foto = capa ?? c.arte_url ?? "";
          const medidas = naCamiseta(c);
          const links = ([["Arte 300 DPI", c.arte_url], ["Arte frente",c.arquivos_url.arteFrente],["Marca do peito", c.arquivos_url.marca], ["Mockup frente", c.arquivos_url.mockupFrente], ["Mockup costas", c.arquivos_url.mockupCostas]] as [string, string | null | undefined][]).filter((link): link is [string, string] => !!link[1]);
          const pronta = ["aprovada", "pedida", "em_producao", "entregue"].includes(c.status);
          const fotos = ([["Frente", c.arquivos_url.mockupFrente], ["Costas", c.arquivos_url.mockupCostas]] as [string, string | null | undefined][]).filter((f): f is [string, string] => !!f[1]);
          const remix = `/admin/estampas/${c.id}/remix`;
          // The approval card (owners, 2026-12-14: "mais limpa, só o essencial"): the tee front and back, who, what, when,
          // the status, the decision; the production details fold away.
          return <article key={c.id} className="border border-[var(--line)]">
            <div className="grid grid-cols-2 gap-px bg-[var(--line)]">
              {(fotos.length ? fotos : [["Arte", foto] as [string, string]]).map(([lado, url]) => <a key={lado} href={url} target="_blank" rel="noreferrer" className="relative block aspect-[3/4] bg-[var(--cartao)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase link */}
                {url && <img src={url} alt={`${lado} · ${c.ficha.ideia ?? "estampa"}`} className="h-full w-full object-contain" />}
                <span className="absolute left-2 top-2 rounded-full bg-[var(--paper)] px-2 py-0.5 text-[10px] uppercase tracking-[.1em]">{lado}</span>
              </a>)}
            </div>
            <div className="sans space-y-1 p-4 text-xs">
              <StatusEstampa status={c.status} />
              <p className="pt-2 text-sm font-semibold">{c.cliente?.nome ?? c.email ?? "Cliente sem conta"}</p>
              <p>{[c.painel.fitName ?? c.painel.modelagem, c.painel.fabricName, `tamanho ${c.tamanho}`].filter(Boolean).join(" · ")}{c.pedido ? ` · pedido ${c.pedido}` : ""}</p>
              <p className="text-[var(--muted)]">{new Date(c.criada_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
              {c.status === "em_validacao" && <p className="text-[var(--vinho)]">Responder até {new Date(new Date(c.criada_em).getTime() + PRAZO_VALIDACAO_HORAS * 36e5).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p>}
              <RevisaoEstampa id={c.id} status={c.status} revisao={c.ficha.revisao} />
              {pronta && <p className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[var(--line)] pt-2"><span className="font-semibold">Remix:</span><a href={`${remix}/orientacoes.pdf`} className="underline underline-offset-4">PDF de orientações</a>{c.painel.posicao !== "front" && c.painel.posicao !== "none" && <a href={`${remix}/costas.png`} className="underline underline-offset-4">PNG costas</a>}{(c.painel.posicao !== "back" || c.painel.marca !== false) && <a href={`${remix}/frente.png`} className="underline underline-offset-4">PNG frente</a>}</p>}
              <details className="border-t border-[var(--line)] pt-2">
                <summary className="cursor-pointer underline underline-offset-4">Detalhes de produção</summary>
                <div className="mt-2 space-y-1">
                  {c.email && !c.cliente && <p className="text-[var(--muted)]">Conta {c.email}</p>}
                  {c.painel.fabricName && <p>Malha {c.painel.fabricName.toLowerCase()} · estampa {POSICAO[c.painel.posicao ?? "back"]}{c.painel.marca === false ? " · sem marca no peito" : ""}</p>}
                  {c.painel.marcaDescricao && <p>Marca no peito: {c.painel.marcaDescricao}</p>}
                  {producao?.arteCm && <p>Arte {cm(producao.arteCm.largura)} × {cm(producao.arteCm.altura)} cm{producao.marcaCm ? ` · marca ${cm(producao.marcaCm)} cm` : ""}{producao.layout?.offsetYCM != null ? ` · ${cm(producao.layout.offsetYCM)} cm do topo da área` : ""}</p>}
                  {producao?.layouts&&Object.entries(producao.layouts).map(([side,layout])=>layout&&<p key={side}>{({front:"Frente",back:"Costas",brand:"Marca frontal"} as Record<string,string>)[side]}: {cm(layout.widthCM)} cm de largura · {cm(layout.offsetXCM)} cm do centro · {cm(layout.offsetYCM)} cm do topo.</p>)}
                  {medidas && <div className="mt-1 border-l-2 border-[var(--latao)] pl-2"><p className="font-semibold">Na camiseta · tamanho {medidas.tamanho}{medidas.estimado ? " (fora da tabela da Remix: medidas do M)" : ""}</p>{medidas.partes.map((m) => <p key={m.parte}>{descreverMedidas(m, producao?.referenciaCostas)}</p>)}</div>}
                  {producao?.arteOriginal && <p className="text-[var(--vinho)]">Arte na resolução original (grande demais a 300 DPI): ampliar na confecção para o tamanho acima.</p>}
                  {producao?.id && <p className="text-[var(--muted)]">Ficha {producao.id}</p>}
                  {c.ficha.ideia && <p className="text-sm">{c.ficha.ideia}</p>}
                  {c.prompt && c.prompt.length > (c.ficha.ideia?.length ?? 0) && <details className="pt-1"><summary className="cursor-pointer underline underline-offset-4">Prompt completo</summary><p className="mt-2 whitespace-pre-wrap text-[var(--muted)]">{c.prompt}</p></details>}
                  {c.ficha.texto && <p>Texto: “{c.ficha.texto}”</p>}
                  {c.ficha.assinatura && <p>Cartão “Criado por você”: {c.ficha.assinatura}</p>}
                  {!c.painel.fabricName && c.painel.fonte && <p>Frente: fonte {c.painel.fonte}</p>}
                  {c.cliente && <p className="text-[var(--muted)]">{[c.cliente.nome, c.cliente.email, c.cliente.celular, c.cliente.cidade].filter(Boolean).join(" · ")}</p>}
                  <p className="flex flex-wrap gap-x-3 gap-y-1 pt-2">{links.map(([nome, url]) => <a key={nome} href={url} target="_blank" rel="noreferrer" download className="underline underline-offset-4">{nome}</a>)}</p>
                </div>
              </details>
            </div>
          </article>;
        })}
      </div>}
  </section>;
}

export type CadastroCupom = { id: string; criado_em: string; email: string; cupom_enviado: boolean };

// E-mails left on the first-purchase popup. "Viu o cupom" when the popup showed a code to that person.
function Cupons({ cupons }: { cupons: CadastroCupom[] | null }) {
  return <section>
    {cupons === null ? <p className="sans mt-8 max-w-2xl text-sm text-[var(--muted)]">Para ver a lista aqui, cadastre <code>SUPABASE_SECRET_KEY</code> na Vercel. Enquanto isso, ela fica no Supabase, tabela <code>cadastros_cupom</code>.</p>
      : cupons.length === 0 ? <p className="sans text-sm text-[var(--muted)]">Nenhum e-mail ainda.</p>
      : <ul className="sans divide-y divide-[var(--line)] border-y border-[var(--line)] text-sm">
        {cupons.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span>{c.email}</span><span className="text-xs text-[var(--muted)]">{new Date(c.criado_em).toLocaleDateString("pt-BR")} · {c.cupom_enviado ? "viu o cupom" : "sem cupom"}</span></li>)}
      </ul>}
  </section>;
}

// Light by default, like the shop (owners, 2026-11-24); dark when an owner picks it with the button. The pick stays in
// this browser.
const TEMA_KEY = "meranno-admin-tema";
type Tema = "claro" | "escuro" | "";
const ouvintesTema = new Set<() => void>();
function lerTema(): Tema {
  try {
    const salvo = window.localStorage.getItem(TEMA_KEY);
    return salvo === "claro" || salvo === "escuro" ? salvo : "";
  } catch {
    return "";
  }
}
function useTema() {
  const tema = useSyncExternalStore((avisar) => { ouvintesTema.add(avisar); return () => { ouvintesTema.delete(avisar); }; }, lerTema, (): Tema => "");
  const trocar = () => {
    const escuroAgora = tema === "escuro";
    try { window.localStorage.setItem(TEMA_KEY, escuroAgora ? "claro" : "escuro"); } catch { /* the pick just won't be remembered */ }
    ouvintesTema.forEach((avisar) => avisar());
  };
  return { tema, trocar };
}


// The panel's views (owners, 2026-12-07: side menu, a big title per screen, frosted cards). The view lives in the
// address (#pedidos, #estampas...), so e-mail links like /admin#estampas still open the right screen; #contas and
// #emails, the old anchors, open Clientes.
const VISTAS: Vista[] = ["visao", "pedidos", "estoque", "financeiro", "estampas", "clientes", "cupons", "precos", "limites", "senhas", "visual"];
const ANTIGAS: Record<string, Vista> = { contas: "clientes", emails: "clientes" };
const ouvintesVista = new Set<() => void>();
function lerVista(): Vista {
  const pedida = window.location.hash.slice(1);
  const vista = ANTIGAS[pedida] ?? pedida;
  return (VISTAS as string[]).includes(vista) ? vista as Vista : "visao";
}
function useVista() {
  const vista = useSyncExternalStore((avisar) => {
    ouvintesVista.add(avisar);
    window.addEventListener("popstate", avisar);
    window.addEventListener("hashchange", avisar);
    return () => { ouvintesVista.delete(avisar); window.removeEventListener("popstate", avisar); window.removeEventListener("hashchange", avisar); };
  }, lerVista, (): Vista => "visao");
  const ir = (nova: Vista) => {
    window.history.pushState(null, "", nova === "visao" ? window.location.pathname : `#${nova}`);
    ouvintesVista.forEach((avisar) => avisar());
    window.scrollTo({ top: 0 });
  };
  return { vista, ir };
}

type ItemMenu = { id: Vista; nome: string; icone: LucideIcon };
const MENU: { grupo: string; itens: ItemMenu[] }[] = [
  { grupo: "Loja", itens: [{ id: "visao", nome: "Visão geral", icone: LayoutDashboard }, { id: "pedidos", nome: "Pedidos", icone: Package }, { id: "estoque", nome: "Estoque", icone: Boxes }, { id: "financeiro", nome: "Financeiro", icone: Wallet }, { id: "estampas", nome: "Estampas", icone: Palette }, { id: "clientes", nome: "Clientes e equipe", icone: Users }] },
  { grupo: "Ajustes", itens: [{ id: "cupons", nome: "Cupons", icone: Ticket }, { id: "precos", nome: "Preços", icone: Tag }, { id: "limites", nome: "Uso e limites", icone: Gauge }, { id: "senhas", nome: "Senhas", icone: KeyRound }] },
  { grupo: "Ideias", itens: [{ id: "visual", nome: "Visual do site", icone: LayoutTemplate }] },
];
const GRUPO_DE = Object.fromEntries(MENU.flatMap(({ grupo, itens }) => itens.map((item) => [item.id, { grupo, nome: item.nome }]))) as Record<Vista, { grupo: string; nome: string }>;
const TEXTOS: Partial<Record<Vista, string>> = {
  pedidos: "Do pagamento à entrega, com os dados de envio de cada um.",
  financeiro: "Só os pedidos pagos entram na conta.",
  estoque: "Quantas camisetas há de cada tamanho. Baixa sozinho quando um pedido é pago e volta quando é cancelado.",
  estampas: "O que chega do Personalizador para a equipe validar.",
  clientes: "Quem tem conta no site, quem entra no painel e os e-mails do pop-up.",
  cupons: "Códigos de desconto e quantas vezes cada um foi usado.",
  precos: "O preço de cada camiseta na loja.",
  limites: "O que o Provador e o Personalizador gastaram hoje, e os e-mails do site.",
  senhas: "As contas da empresa. Só os donos abrem; a senha fica guardada criptografada.",
  visual: "Ideias de visual para a loja, para conversar depois do lançamento.",
};

export type Financeiro = { resumo: ResumoFinanceiro; config: ConfigFinanceira; despesas: Despesa[]; disponivel: boolean };

export function AdminDashboard({ email, pedidos, listaPreVenda, descontos, criacoes, cupons, origem, siteFechado, abreEm, financeiro, contas, precos, limites, admins, cofre, agora, estoque, personalizadas, uso }: { estoque: Omit<EstoqueDados, "personalizadas">; personalizadas: Contadores; uso: Uso; email: string; pedidos: Pedido[] | null; listaPreVenda: ListaPreVenda; descontos: CupomAdmin[] | null; criacoes: CriacaoAdmin[] | null; cupons: CadastroCupom[] | null; origem: string; siteFechado: boolean; abreEm: string | null; financeiro: Financeiro; contas: Conta[] | null; precos: PrecoAdmin[]; limites: LimitesAdminDados; admins: Admins; cofre: EntradaCofre[] | null; agora: string }) {
  const { tema, trocar } = useTema();
  const { vista, ir } = useVista();
  const [menuAberto, setMenuAberto] = useState(false);
  const pendentes = criacoes?.filter((c) => c.status === "em_validacao").length ?? 0;
  const despachar = pedidos?.filter((p) => p.status === "pago" || p.status === "em_separacao").length ?? 0;
  const contadores: Partial<Record<Vista, number>> = { pedidos: despachar, estampas: pendentes };
  const saldo = limites.saldos?.length ? Math.min(...limites.saldos.map((s) => Math.min(s.credito, s.limiteChave ?? Infinity))) : null;
  const precoPorNome = Object.fromEntries(precos.map((p) => [p.nome, p.preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })]));
  const hoje = new Date(agora).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
  const textoVisao = `${hoje.charAt(0).toUpperCase()}${hoje.slice(1)} · site ${siteFechado ? "fechado" : "aberto"} · ${financeiro.resumo.pedidosPagos} pedidos pagos`;
  const escolher = (nova: Vista) => { setMenuAberto(false); ir(nova); };
  const { grupo, nome } = GRUPO_DE[vista];
  const temaBotao = <button type="button" onClick={trocar} aria-label={tema === "escuro" ? "Mudar para o modo claro" : "Mudar para o modo escuro"} className="adm-icone"><Moon size={17} className="tema-lua" /><Sun size={17} className="tema-sol" /></button>;

  return <div className="adm" data-tema={tema || undefined}>
    {menuAberto && <div className="adm-veu" onClick={() => setMenuAberto(false)} aria-hidden />}
    <aside className="adm-lateral" data-aberta={menuAberto} aria-label="Menu do painel">
      <div className="flex items-center justify-between px-2">
        <Link href="/" aria-label="Ir para a loja" className="flex items-center gap-2.5"><LogoSimbolo className="h-6 w-auto" /><LogoNome className="h-[13px] w-auto" /></Link>
        <button type="button" onClick={() => setMenuAberto(false)} aria-label="Fechar o menu" className="adm-icone lg:hidden"><X size={17} /></button>
      </div>
      <div className="mx-1 mt-4 flex items-center gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--vidro-solido)] px-3 py-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[var(--ink)] text-[13px] font-medium text-[var(--vidro-solido)]">M</span>
        <span className="min-w-0 flex-1"><span className="block text-[13px] font-medium">Equipe Meranno</span><span className="block text-[11px] text-[var(--muted)]">Site {siteFechado ? "fechado" : "aberto"}</span></span>
        <span className={`h-2 w-2 rounded-full ${siteFechado ? "bg-[var(--perda)]" : "bg-[var(--ganho)]"}`} aria-hidden />
      </div>
      <nav className="mt-1 flex-1">
        {MENU.map(({ grupo: titulo, itens }) => <div key={titulo}>
          <p className="adm-nav-grupo">{titulo}</p>
          {itens.map(({ id, nome: rotulo, icone: Icone }) => <button key={id} type="button" onClick={() => escolher(id)} aria-current={vista === id ? "page" : undefined} className="adm-nav-item">
            <Icone />{rotulo}{contadores[id] ? <span className="adm-contador">{contadores[id]}</span> : null}
          </button>)}
        </div>)}
      </nav>
      <button type="button" onClick={() => escolher("limites")} className="mx-1 mt-4 block rounded-[16px] border border-[var(--line)] bg-[var(--vidro-solido)] p-3.5 text-left">
        <span className="adm-rotulo block text-[10px]">Saldo do OpenRouter</span>
        <span className={`adm-num mt-1 block text-[22px] leading-none ${saldo !== null && saldo < 5 ? "text-[var(--perda)]" : ""}`}>{saldo === null ? "—" : `US$ ${saldo.toFixed(2).replace(".", ",")}`}</span>
        <span className="mt-1 block text-[11px] text-[var(--muted)]">Provador {limites.hoje.provador}/{limites.limites.provador_dia} · Personalizador {limites.hoje.personalizador}/{limites.limites.personalizador_dia}</span>
      </button>
      <div className="mx-1 mt-3 flex items-center gap-2.5 px-1">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--trilho)] text-[13px] font-medium uppercase">{email.charAt(0)}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-[var(--muted)]">{email}</span>
        <SignOutButton className="adm-link shrink-0" />
      </div>
    </aside>

    <div className="adm-principal">
      <div className="adm-conteudo-max">
        <div className="adm-topo-movel adm-vidro mb-4 flex items-center justify-between px-3 py-2">
          <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir o menu" className="adm-icone"><Menu size={18} /></button>
          <LogoNome className="h-[13px] w-auto" />
          {temaBotao}
        </div>
        <div className="flex items-center justify-between gap-3 pt-2 max-lg:hidden">
          <p className="text-[13px] text-[var(--muted)]">Painel <span className="mx-1.5 opacity-50">/</span> <span className="text-[var(--ink)]">{nome}</span></p>
          <div className="flex items-center gap-1">{temaBotao}<Link href="/" className="adm-link ml-2"><Store size={15} /> Ver a loja</Link></div>
        </div>
        <header className="mb-6 mt-6 lg:mt-10">
          <p className="adm-rotulo">{grupo}</p>
          <h1 className="adm-titulo mt-2">{nome}.</h1>
          <p className="mt-2 max-w-2xl text-[14px] text-[var(--muted)]">{vista === "visao" ? textoVisao : TEXTOS[vista]}</p>
        </header>

        {vista === "visao" && <UsoAdmin uso={uso} />}
        {vista === "visao" && <VisaoGeral pedidos={pedidos} resumo={financeiro.resumo} config={financeiro.config} pendentesEstampa={pendentes} limites={limites} contas={contas} cadastros={cupons?.length ?? 0} agora={agora} irPara={ir} />}
        {vista === "pedidos" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><PedidosAdmin pedidos={pedidos} listaPreVenda={listaPreVenda} /></div>}
        {vista === "estoque" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><EstoqueAdmin {...estoque} personalizadas={personalizadas} /></div>}
        {vista === "financeiro" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><FinanceiroAdmin {...financeiro} /></div>}
        {vista === "estampas" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><Criacoes criacoes={criacoes} contadores={personalizadas} /></div>}
        {vista === "clientes" && <div className="space-y-4">
          <div className="adm-vidro adm-conteudo p-5 md:p-8"><ContasAdmin contas={contas} admins={admins} origem={origem} siteFechado={siteFechado} abreEm={abreEm} /></div>
          <div className="adm-vidro adm-conteudo p-5 md:p-8"><h2 className="adm-rotulo mb-4">E-mails do pop-up de primeira compra</h2><Cupons cupons={cupons} /></div>
        </div>}
        {vista === "cupons" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><CuponsAdmin cupons={descontos} /></div>}
        {vista === "precos" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><PrecosAdmin precos={precos} /></div>}
        {vista === "limites" && <div className="adm-vidro adm-conteudo p-5 md:p-8"><LimitesAdmin dados={limites} /></div>}
        {vista === "senhas" && <div className="adm-vidro p-5 md:p-8"><CofreAdmin entradas={cofre} /></div>}
        {vista === "visual" && <VisualSite precos={precoPorNome} />}
      </div>
    </div>
  </div>;
}
