import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { donosFixos, ehAdmin } from "@/lib/admins";
import { createSecretClient } from "@/lib/supabase/publico";
import { aberturaAgendada, siteFechado } from "@/lib/site-fechado";
import { asaasConfigurado } from "@/lib/asaas";
import { conciliarCheckoutAsaas } from "@/lib/pagamento";
import { CONFIG_PADRAO, resumoFinanceiro, type ConfigFinanceira, type Despesa } from "@/lib/financeiro";
import { AdminDashboard, type CriacaoAdmin, type CadastroCupom } from "./dashboard";
import type { CupomAdmin } from "./cupons-admin";
import { carregarContas } from "./carregar-contas";
import type { Conta } from "./contas-admin";
import type { ListaPreVenda } from "./pedidos-admin";
import type { PrecoAdmin } from "./precos-admin";
import { usarPrecos } from "@/lib/precos-servidor";
import { cheioPersonalizada, getPrecoCheio, getProductPrice, precoPersonalizada, products } from "@/lib/products";
import type { Pedido, StatusPedido } from "@/lib/pedidos";
import type { LimitesAdminDados } from "./limites-admin";
import { LIMITES_PADRAO } from "@/lib/limites";
import { saldosOpenRouter } from "@/lib/avisos";
import { emailLigado } from "@/lib/email";
import { diaEmSaoPaulo } from "@/lib/entrega";
import type { Movimento } from "@/lib/estoque";
import { contarPersonalizadas } from "@/lib/contadores-personalizadas";
import { contarUso, type LinhaUso } from "@/lib/contadores-uso";
import { isOwner } from "@/lib/owners";
import type { EntradaCofre } from "./cofre-admin";

const PAGOS: StatusPedido[] = ["pago", "em_separacao", "enviado", "entregue"];

// Every order, newest first (a pre-sale fits easily). Needs SUPABASE_SECRET_KEY.
async function carregarPedidos(): Promise<Pedido[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data } = await supabase.from("pedidos").select("*").order("criado_em", { ascending: false }).limit(1000);
  const pedidos = await comDireitos(supabase, (data ?? []) as Pedido[]);
  // Paid through Asaas before 2026-11-26, the orders don't have the payment details yet (card, instalments, when the
  // money lands): read them from Asaas once, so the panel can say how each one was paid. Later payments bring them.
  const semDetalhes = pedidos.filter((pedido) => pedido.pagamento?.provedor === "asaas" && pedido.pagamento.checkout && !pedido.pagamento.detalhes && PAGOS.includes(pedido.status)).slice(0, 20);
  if (!semDetalhes.length || !asaasConfigurado()) return pedidos;
  await Promise.all(semDetalhes.map((pedido) => conciliarCheckoutAsaas(supabase, pedido, pedido.pagamento.checkout as string).catch(() => null)));
  const { data: atualizados } = await supabase.from("pedidos").select("id, pagamento").in("id", semDetalhes.map((pedido) => pedido.id));
  const novos = new Map((atualizados ?? []).map((linha) => [linha.id as string, linha.pagamento as Pedido["pagamento"]]));
  return pedidos.map((pedido) => novos.has(pedido.id) ? { ...pedido, pagamento: novos.get(pedido.id)! } : pedido);
}

// Personalized pieces that the automatic check marked as possibly using a character, logo, crest or real person
// (owners, 2026-12-22: "possível direitos autorais" next to the order; the team decides by hand).
async function comDireitos(supabase: NonNullable<ReturnType<typeof createSecretClient>>, pedidos: Pedido[]): Promise<Pedido[]> {
  const ids = [...new Set(pedidos.flatMap((pedido) => (pedido.itens ?? []).map((item) => item.criacaoId).filter((id): id is string => !!id)))];
  if (!ids.length) return pedidos;
  const { data } = await supabase.from("criacoes_estampa").select("id, direitos:ficha->revisao->direitosTerceiros").in("id", ids);
  const marcadas = new Set((data ?? []).filter((linha) => linha.direitos === true).map((linha) => linha.id as string));
  return pedidos.map((pedido) => {
    const direitos = (pedido.itens ?? []).map((item) => item.criacaoId).filter((id): id is string => !!id && marcadas.has(id));
    return direitos.length ? { ...pedido, direitos } : pedido;
  });
}

// The discount coupons, with how many paid orders used each one.
function cuponsComUsos(pedidos: Pedido[] | null, cupons: Omit<CupomAdmin, "usos">[]): CupomAdmin[] {
  const usos = new Map<string, number>();
  for (const pedido of pedidos ?? []) if (pedido.cupom && PAGOS.includes(pedido.status)) usos.set(pedido.cupom, (usos.get(pedido.cupom) ?? 0) + 1);
  return cupons.map((cupom) => ({ ...cupom, usos: usos.get(cupom.codigo) ?? 0 }));
}

async function carregarCuponsDesconto(): Promise<Omit<CupomAdmin, "usos">[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data } = await supabase.from("cupons").select("codigo, percentual, descricao, ativo, primeira_compra, boas_vindas, criado_em").order("criado_em", { ascending: false });
  return data ?? [];
}

// The pre-sale list (closed on 2026-11-30: nobody gets in through it any more), kept only to tag the pre-sale orders
// with the buyer's name and group. Needs SUPABASE_SECRET_KEY.
type LinhaPreVenda = { nome: string | null; grupo: string | null; email: string | null; telefone: string | null; usuario_id: string | null };
async function carregarListaPreVenda(): Promise<LinhaPreVenda[]> {
  const supabase = createSecretClient();
  if (!supabase) return [];
  const { data } = await supabase.from("pre_venda_autorizados").select("nome, grupo, email, telefone, usuario_id").limit(2000);
  return (data ?? []) as LinhaPreVenda[];
}

// "Name · group" by the account e-mail that used each row, the e-mail written on the list and the WhatsApp (with 55).
function rotulosPreVenda(linhas: LinhaPreVenda[], contas: Conta[] | null): ListaPreVenda {
  const emailDaConta = new Map((contas ?? []).map((conta) => [conta.id, conta.email?.toLowerCase() ?? null]));
  const rotulos: ListaPreVenda = {};
  for (const pessoa of linhas) {
    const rotulo = [pessoa.nome, pessoa.grupo].filter(Boolean).join(" · ");
    if (!rotulo) continue;
    const daConta = pessoa.usuario_id ? emailDaConta.get(pessoa.usuario_id) : null;
    // An account tied to two rows (its e-mail and its number): the one with the number names it.
    if (daConta && (!rotulos[daConta] || pessoa.telefone)) rotulos[daConta] = rotulo;
    if (pessoa.email && !rotulos[pessoa.email]) rotulos[pessoa.email] = rotulo;
    if (pessoa.telefone) rotulos[pessoa.telefone] = rotulo;
  }
  return rotulos;
}

// The finance settings (one row) and the logged expenses, newest first. Numbers come back from Postgres as text.
async function carregarFinanceiro(): Promise<{ config: ConfigFinanceira; despesas: Despesa[] }> {
  const supabase = createSecretClient();
  if (!supabase) return { config: CONFIG_PADRAO, despesas: [] };
  const [{ data: linha }, { data: despesas }] = await Promise.all([
    supabase.from("financeiro_config").select("*").eq("id", 1).maybeSingle(),
    supabase.from("despesas").select("id, data, descricao, categoria, valor, criado_por").order("data", { ascending: false }).order("criado_em", { ascending: false }).limit(500),
  ]);
  const config = Object.fromEntries(Object.keys(CONFIG_PADRAO).map((chave) => [chave, linha?.[chave] != null ? Number(linha[chave]) : CONFIG_PADRAO[chave as keyof ConfigFinanceira]])) as ConfigFinanceira;
  return { config, despesas: (despesas ?? []).map((despesa) => ({ ...despesa, valor: Number(despesa.valor) })) as Despesa[] };
}

// Administrators made in the panel (besides the fixed owners).
async function carregarAdmins(): Promise<string[]> {
  const supabase = createSecretClient();
  if (!supabase) return [];
  const { data } = await supabase.from("administradores").select("email").order("criado_em");
  return (data ?? []).map((linha) => linha.email as string);
}

// E-mails left on the 10% coupon popup, newest first. Needs SUPABASE_SECRET_KEY, like the prints.
async function carregarCupons(): Promise<CadastroCupom[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data } = await supabase.from("cadastros_cupom").select("id, criado_em, email, cupom_enviado").order("criado_em", { ascending: false }).limit(200);
  return data ?? [];
}

// Every print waiting for the team's validation (oldest first: the 48-hour promise runs from when it was sent), then
// the latest others, with short-lived links to their files (the bucket is private). Needs SUPABASE_SECRET_KEY.
async function carregarCriacoes(): Promise<CriacaoAdmin[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const campos = "id, criada_em, status, tamanho, painel, ficha, prompt, arte_path, pedido, cliente, email";
  const [pendentes, recentes] = await Promise.all([
    supabase.from("criacoes_estampa").select(campos).eq("status", "em_validacao").order("criada_em", { ascending: true }).limit(100),
    supabase.from("criacoes_estampa").select(campos).neq("status", "em_validacao").order("criada_em", { ascending: false }).limit(60),
  ]);
  if (pendentes.error || recentes.error) return [];
  const data = [...(pendentes.data ?? []), ...(recentes.data ?? [])];
  const caminhos = data.flatMap((row) => [row.arte_path, ...Object.values((row.ficha?.arquivos ?? {}) as Record<string, string>)]);
  const links = await supabase.storage.from("estampas").createSignedUrls(caminhos, 60 * 60);
  const porCaminho = new Map((links.data ?? []).map((link) => [link.path, link.signedUrl]));
  return data.map((row) => ({
    ...row,
    arte_url: porCaminho.get(row.arte_path) ?? null,
    arquivos_url: Object.fromEntries(Object.entries((row.ficha?.arquivos ?? {}) as Record<string, string>).map(([nome, caminho]) => [nome, porCaminho.get(caminho) ?? null])),
  }));
}

// The stock rows (lib/estoque), or null while the table does not exist yet (migration pending). Owners only.
async function carregarEstoque(): Promise<Movimento[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("estoque_movimentos").select("chave, peca, tamanho, quantidade, tipo, motivo, pedido_numero, responsavel, criado_em").order("criado_em").limit(5000);
  return error ? null : (data as Movimento[]);
}

// Every print's status and review history, only for the counters (lib/contadores-personalizadas); null if it fails.
const usoDesde = () => new Date(Date.now() - 30 * 86400000).toISOString();
async function carregarUso(): Promise<LinhaUso[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("uso_eventos").select("visitante, ferramenta, evento, origem, dados").gte("criado_em", usoDesde()).limit(50000);
  return error ? null : (data as LinhaUso[]);
}

async function carregarStatusCriacoes(): Promise<{ status: string; historico: { status: string }[] | null }[] | null> {
  const supabase = createSecretClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("criacoes_estampa").select("status, historico:ficha->revisao->historico").limit(10000);
  return error ? null : (data as { status: string; historico: { status: string }[] | null }[]);
}

// The day's limits (lib/limites), today's use of the Provador and the Personalizador, and the OpenRouter balance.
async function carregarLimites(): Promise<LimitesAdminDados> {
  const supabase = createSecretClient();
  const dia = diaEmSaoPaulo(new Date());
  const [linha, provador, personalizador, saldos] = await Promise.all([
    supabase?.from("limites_site").select("provador_dia, provador_pessoa, personalizador_dia, atualizado_em, atualizado_por").eq("id", 1).maybeSingle(),
    supabase?.from("provador_uso").select("total").eq("dia", dia).eq("chave", "site").maybeSingle(),
    supabase?.from("personalizador_uso").select("imagens").eq("dia", dia).eq("chave", "total").maybeSingle(),
    saldosOpenRouter().catch(() => null),
  ]);
  return {
    limites: linha?.data ?? { ...LIMITES_PADRAO, atualizado_em: null, atualizado_por: null },
    hoje: { provador: Number(provador?.data?.total ?? 0), personalizador: Number(personalizador?.data?.imagens ?? 0) },
    saldos,
    emailLigado: emailLigado(),
  };
}

// The company's passwords, without the passwords (cofre-acoes): name, login, link and notes. Fixed owners only.
async function carregarCofre(): Promise<EntradaCofre[]> {
  const supabase = createSecretClient();
  if (!supabase) return [];
  const { data } = await supabase.from("cofre_senhas").select("id, nome, usuario, link, notas, segredo, atualizado_em, atualizado_por, vista_em, vista_por").order("nome");
  return (data ?? []).map(({ segredo, ...linha }) => ({ ...linha, temSenha: !!segredo }) as EntradaCofre);
}

export const metadata: Metadata = { title: "Equipe · MERANNO", robots: { index: false, follow: false } };

// Owners only. The proxy already turns everyone else away; this checks again against Supabase itself, since the
// proxy is only a first gate.
export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/conta?next=/admin");
  const { data } = await supabase.auth.getClaims();
  if (!user.email || !user.email_confirmed_at || !(await ehAdmin(user.email, data?.claims.amr))) redirect("/conta");
  // The team's link (/equipe) is shown with this site's own address (production, preview or local).
  const cabecalhos = await headers();
  const host = cabecalhos.get("x-forwarded-host") ?? cabecalhos.get("host") ?? "";
  const origem = `${cabecalhos.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  // The owners' prices first: the finance plan and the "Preços" list read them.
  await usarPrecos();
  const precos: PrecoAdmin[] = [
    ...products.map((product) => ({ id: product.id, nome: product.name, imagem: product.image, preco: getProductPrice(product), cheio: getPrecoCheio(product) })),
    { id: "personalizada", nome: "Personalizada (Personalizador)", imagem: null, preco: precoPersonalizada(), cheio: cheioPersonalizada() },
  ];
  const dono = isOwner(user.email);
  const [pedidos, descontos, criacoes, cadastros, { config, despesas }, admins, contas, linhasPreVenda, limites, cofre, estoque, statusCriacoes, linhasUso] = await Promise.all([carregarPedidos(), carregarCuponsDesconto(), carregarCriacoes(), carregarCupons(), carregarFinanceiro(), carregarAdmins(), carregarContas(), carregarListaPreVenda(), carregarLimites(), dono ? carregarCofre() : null, carregarEstoque(), carregarStatusCriacoes(), carregarUso()]);
  const financeiro = { resumo: resumoFinanceiro(pedidos ?? [], config, despesas), config, despesas, disponivel: pedidos !== null };
  return <AdminDashboard email={user.email} pedidos={pedidos} listaPreVenda={rotulosPreVenda(linhasPreVenda, contas)} descontos={descontos && cuponsComUsos(pedidos, descontos)} criacoes={criacoes} cupons={cadastros} origem={origem} siteFechado={siteFechado()} abreEm={siteFechado() ? aberturaAgendada()?.toISOString() ?? null : null} financeiro={financeiro} contas={contas} precos={precos} limites={limites} admins={{ fixos: donosFixos(), painel: admins, voce: user.email.toLowerCase() }} cofre={cofre} agora={new Date().toISOString()} personalizadas={contarPersonalizadas(statusCriacoes, pedidos)} uso={contarUso(linhasUso, pedidos, usoDesde())} estoque={{ movimentos: estoque, reservas: (pedidos ?? []).filter((p) => p.status === "aguardando_pagamento").flatMap((p) => p.itens.filter((i) => !i.criacaoId).map((i) => ({ productId: i.productId, tamanho: i.tamanho, quantidade: i.quantidade, numero: p.numero, cliente: p.cliente?.nome, criado_em: p.criado_em }))) }} />;
}
