import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { AVISO_CEP_RECUSADO, CepRecusado, cotarFrete, freteConfigurado, freteExemplo, type OpcaoFrete } from "@/lib/frete";
import { formatPrice, getProduct, getProductPrice, precoPersonalizada } from "@/lib/products";
import type { EmailEnviado, StatusPedido } from "@/lib/pedido-status";
import { depois } from "@/lib/avisos";
import { avisarClientePedido } from "@/lib/email-pedido";
import { conferirEstoque, sincronizarEstoque } from "@/lib/estoque";
import { lerSaldos } from "@/lib/estoque-saldo";
import { AVISO_COMPLEMENTO } from "@/lib/moradia";

// Orders from the payment page (table `pedidos`, server only through the secret key). Everything that costs money is
// worked out here from the catalogue, the coupon table and a fresh shipping quote: nothing the browser sends about
// prices is trusted.

// No Pix discount (owners, 2026-11-22): Pix and card cost the same. Kept as a number so it can come back.
export const PIX_DESCONTO = 0;

// The Personalizador still sells GG; the shop no longer does (owners, 2026-12-05).
export { TAMANHOS_PERSONALIZADA } from "@/lib/products";
export { STATUS_PEDIDO, type StatusPedido } from "@/lib/pedido-status";
export type Metodo = "pix" | "cartao" | "whatsapp";

const centavos = (valor: number) => Math.round(valor * 100) / 100;
const digitos = (texto: string) => texto.replace(/\D/g, "");

export const normalizarCupom = (codigo: string) => codigo.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9_-]/g, "");

// A valid CPF (check digits), so typos are caught before the payment provider refuses them.
export function cpfValido(cpf: string) {
  const n = digitos(cpf);
  if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false;
  const dv = (base: string, peso: number) => { const soma = [...base].reduce((total, d, i) => total + Number(d) * (peso - i), 0); const resto = (soma * 10) % 11; return resto === 10 ? 0 : resto; };
  return dv(n.slice(0, 9), 10) === Number(n[9]) && dv(n.slice(0, 10), 11) === Number(n[10]);
}

const texto = (max: number, mensagem: string) => z.string().trim().min(1, mensagem).max(max);

export const pedidoSchema = z.object({
  cliente: z.object({
    nome: texto(120, "Escreva o seu nome completo.").refine((nome) => nome.split(/\s+/).length >= 2, "Escreva nome e sobrenome."),
    email: z.email("Confira o e-mail.").max(160),
    celular: z.string().transform(digitos).pipe(z.string().min(10, "Confira o celular, com DDD.").max(11, "Confira o celular, com DDD.")),
    cpf: z.string().refine(cpfValido, "Confira o CPF.").transform(digitos),
  }),
  endereco: z.object({
    cep: z.string().transform(digitos).pipe(z.string().length(8, "Confira o CEP.")),
    rua: texto(160, "Escreva a rua."),
    numero: texto(20, "Escreva o número."),
    // "Casa" or the apartment: never empty (lib/moradia).
    complemento: z.string({ error: AVISO_COMPLEMENTO }).trim().min(1, AVISO_COMPLEMENTO).max(80, "Escreva um complemento mais curto."),
    bairro: texto(80, "Escreva o bairro."),
    cidade: texto(80, "Escreva a cidade."),
    uf: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Confira o estado (UF)."),
  }),
  itens: z.array(z.object({
    productId: z.string().max(80).optional(),
    criacaoId: z.uuid().optional(),
    tamanho: z.string().max(4),
    cor: z.string().max(40).optional(),
    quantidade: z.number().int().min(1).max(10),
  })).min(1, "O carrinho está vazio.").max(20),
  freteId: z.number().int(),
  cupom: z.string().max(40).optional(),
  metodo: z.enum(["pix", "cartao"]),
});
export type PedidoEntrada = z.infer<typeof pedidoSchema>;

export type ItemPedido = { productId: string | null; criacaoId: string | null; nome: string; tamanho: string; cor: string; preco: number; quantidade: number };
export type CupomAplicado = { codigo: string; percentual: number };
// What the order keeps about its online payment. `checkouts` are all the Asaas checkouts opened for it.
export type PagamentoRegistro = { forma?: string; provedor?: string; id?: string; mp_id?: string; status?: string; metodo?: string; atualizado?: string; link?: string; preferencia?: string; checkout?: string; checkouts?: string[];
  // When the order became paid: the delivery estimate (lib/entrega) counts from here.
  pago_em?: string;
  // Set when the order is cancelled (lib/cancelamento): who did it, when, and the money given back through Asaas.
  estorno?: { valor: number; em: string; por: string }; cancelado_em?: string; cancelado_por?: string;
  // How it was paid, from Asaas (lib/asaas resumoDoCheckout): instalments, net value, when the money is credited
  // (credito; credito_final for the last instalment), whether it already was, and the card.
  detalhes?: DetalhesPagamento };
export type DetalhesPagamento = { parcelas: number; liquido: number; credito: string | null; credito_final: string | null; recebido: boolean; bandeira: string | null; final: string | null };

export type Pedido = {
  id: string; numero: string; criado_em: string; status: StatusPedido; metodo: Metodo; email: string;
  cliente: { nome: string; email: string; celular: string; cpf: string };
  endereco: { cep: string; rua: string; numero: string; complemento: string; bairro: string; cidade: string; uf: string };
  itens: ItemPedido[]; subtotal: number; desconto_cupom: number; desconto_pix: number; frete: OpcaoFrete; total: number;
  cupom: string | null; pagamento: PagamentoRegistro; rastreio: string | null;
  // the last change, and when the customer asked to give the purchase back on the order's page (lib/pedido-status)
  atualizado_em?: string; devolucao_pedida_em?: string | null;
  // the e-mails the customer was sent, step by step (lib/pedido-status, situacaoEmails)
  emails?: EmailEnviado[] | null;
  // admin only (app/admin/page.tsx): the personalized pieces the automatic check flagged as possibly third-party rights
  direitos?: string[];
};

// Orders that count as a purchase (for first-purchase coupons).
const COMPRAS = ["pago", "em_separacao", "enviado", "entregue"];

// Checks a coupon for this e-mail. Returns the coupon, or a message for the customer.
export async function validarCupom(admin: SupabaseClient, codigoDigitado: string, email?: string): Promise<{ cupom: CupomAplicado } | { erro: string }> {
  const codigo = normalizarCupom(codigoDigitado);
  if (codigo.length < 3) return { erro: "Digite o código do cupom." };
  const { data } = await admin.from("cupons").select("codigo, percentual, ativo, primeira_compra").eq("codigo", codigo).maybeSingle();
  if (!data || !data.ativo) return { erro: "Esse cupom não existe ou não vale mais." };
  if (data.primeira_compra && email) {
    // First purchase: no paid order with this e-mail yet, with or without a coupon.
    const { count } = await admin.from("pedidos").select("id", { count: "exact", head: true }).eq("email", email.trim().toLowerCase()).in("status", COMPRAS);
    if (count) return { erro: "Esse cupom vale só na primeira compra, e esse e-mail já tem uma compra." };
  }
  return { cupom: { codigo: data.codigo, percentual: data.percentual } };
}

// Turns the cart into priced order lines. Catalogue tees take the catalogue price; Personalizador pieces must exist
// in criacoes_estampa, be approved by the team (owners, 2026-12-05) and belong to the account placing the order.
export async function precificarItens(admin: SupabaseClient, itens: PedidoEntrada["itens"], usuarioId: string): Promise<{ itens: ItemPedido[] } | { erro: string }> {
  const linhas: ItemPedido[] = [];
  const criacoes = itens.flatMap((item) => (item.criacaoId ? [item.criacaoId] : []));
  const encontradas = new Map<string, { tamanho: string; status: string; usuario_id: string | null; painel: { fabricName?: string; fitName?: string } }>();
  if (criacoes.length) {
    const { data } = await admin.from("criacoes_estampa").select("id, tamanho, painel, status, usuario_id").in("id", criacoes);
    for (const linha of data ?? []) encontradas.set(linha.id, linha);
  }
  for (const item of itens) {
    if (item.criacaoId) {
      const criacao = encontradas.get(item.criacaoId);
      if (!criacao || criacao.usuario_id !== usuarioId || ["recusada", "pedida", "em_producao", "entregue", "cancelada", "no_carrinho"].includes(criacao.status)) return { erro: "Uma peça personalizada do carrinho não está mais disponível. Tire do carrinho para continuar." };
      if (criacao.status !== "aprovada") return { erro: "Uma peça personalizada do carrinho ainda está na validação da equipe. Tire do carrinho para continuar." };
      linhas.push({ productId: null, criacaoId: item.criacaoId, nome: `Personalizada${criacao.painel.fitName ? ` · ${criacao.painel.fitName}` : ""}`, tamanho: criacao.tamanho, cor: criacao.painel.fabricName ?? "", preco: precoPersonalizada(), quantidade: item.quantidade });
      continue;
    }
    const produto = item.productId ? getProduct(item.productId) : undefined;
    if (!produto) return { erro: "Uma peça do carrinho saiu da loja. Tire do carrinho para continuar." };
    if (!produto.fits.includes(item.tamanho)) return { erro: `Escolha de novo o tamanho da ${produto.name}.` };
    const cor = item.cor && produto.colors.includes(item.cor) ? item.cor : produto.colors[0];
    linhas.push({ productId: produto.id, criacaoId: null, nome: produto.name, tamanho: item.tamanho, cor, preco: getProductPrice(produto), quantidade: item.quantidade });
  }
  // Ready-made tees only as many as there are (owners, 2026-12-14), read fresh; a failed read blocks nothing (lib/estoque).
  if (linhas.some((linha) => linha.productId)) {
    const semSaldo = conferirEstoque(linhas, await lerSaldos(admin));
    if (semSaldo) return { erro: semSaldo };
  }
  return { itens: linhas };
}

// The same quote the customer saw (SuperFrete, or the marked example values while it isn't connected).
export async function escolherFrete(cep: string, pecas: number, freteId: number): Promise<{ frete: OpcaoFrete } | { erro: string }> {
  let opcoes: OpcaoFrete[];
  try {
    opcoes = freteConfigurado() ? await cotarFrete(cep, pecas) : freteExemplo(pecas);
  } catch (error) {
    if (error instanceof CepRecusado) return { erro: AVISO_CEP_RECUSADO };
    return { erro: "Não deu para calcular o frete agora. Tente de novo em instantes." };
  }
  const frete = opcoes.find((opcao) => opcao.id === freteId);
  return frete ? { frete } : { erro: "Essa opção de frete não está mais disponível. Escolha de novo." };
}

export function totais(itens: ItemPedido[], frete: OpcaoFrete, cupom: CupomAplicado | null, metodo: Metodo) {
  const subtotal = centavos(itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0));
  const desconto_cupom = cupom ? centavos(subtotal * cupom.percentual / 100) : 0;
  const desconto_pix = metodo === "pix" ? centavos((subtotal - desconto_cupom) * PIX_DESCONTO) : 0;
  const total = centavos(subtotal - desconto_cupom - desconto_pix + frete.preco);
  return { subtotal, desconto_cupom, desconto_pix, total };
}

// "MR-" and six characters without look-alikes (no 0/O, 1/I).
export function novoNumero() {
  const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `MR-${[...bytes].map((b) => letras[b % letras.length]).join("")}`;
}

// The e-mail an order is sent by when online payment isn't connected (metodo "whatsapp", the name kept from when these
// orders went by WhatsApp: it is what the orders already stored say).
export function mensagemPedido(pedido: Pick<Pedido, "numero" | "itens" | "frete" | "cupom" | "desconto_cupom" | "desconto_pix" | "total" | "metodo" | "endereco" | "cliente">, forma: "pix" | "cartao") {
  const linhas = [
    `Olá, Meranno! Quero fechar o pedido ${pedido.numero}:`,
    ...pedido.itens.map((item) => `• ${item.quantidade}× ${item.nome} (${item.tamanho}${item.cor ? ` · ${item.cor}` : ""}) — ${formatPrice(item.preco * item.quantidade)}`),
    `Frete: ${pedido.frete.nome} — ${formatPrice(pedido.frete.preco)}`,
    ...(pedido.cupom ? [`Cupom ${pedido.cupom}: −${formatPrice(pedido.desconto_cupom)}`] : []),
    ...(pedido.desconto_pix ? [`Desconto Pix: −${formatPrice(pedido.desconto_pix)}`] : []),
    `Total: ${formatPrice(pedido.total)}`,
    `Pagamento: ${forma === "pix" ? "Pix" : "cartão"}`,
    `Entrega: ${pedido.endereco.rua}, ${pedido.endereco.numero} — ${pedido.endereco.cidade}/${pedido.endereco.uf}, CEP ${pedido.endereco.cep.replace(/(\d{5})(\d{3})/, "$1-$2")}`,
    `Nome: ${pedido.cliente.nome}`,
  ];
  return linhas.join("\n");
}

// Applies what the payment provider says (read straight from it, never from the browser) to its order. Only a paid
// payment of the full amount marks the order as paid; anything else is just noted. `pago` is the provider's own
// verdict (Asaas: confirmed or received).
export async function registrarPagamento(admin: SupabaseClient, pagamento: { id: string; status: string; pedidoId: string; valor: number; metodo: string; pago: boolean; provedor?: string; detalhes?: DetalhesPagamento }) {
  const { data: pedido } = await admin.from("pedidos").select("id, status, total, pagamento, cupom").eq("id", pagamento.pedidoId).maybeSingle();
  if (!pedido) return null;
  const pago = pagamento.pago && Math.abs(Number(pedido.total) - pagamento.valor) < 0.06;
  const novoStatus = pago && pedido.status === "aguardando_pagamento" ? "pago" : pedido.status;
  const agora = new Date().toISOString();
  const registro = { ...pedido.pagamento, id: pagamento.id, provedor: pagamento.provedor ?? pedido.pagamento?.provedor, status: pagamento.status, metodo: pagamento.metodo, atualizado: agora, ...(pagamento.detalhes ? { detalhes: pagamento.detalhes } : {}),
    ...(novoStatus === "pago" && pedido.status !== "pago" ? { pago_em: agora } : {}) };
  // Becoming paid only from "waiting" (the notification and the customer's return can both arrive): whichever does it
  // first sends the confirmation e-mail, once.
  const virouPago = novoStatus === "pago" && pedido.status === "aguardando_pagamento";
  const mudanca = { status: novoStatus, pagamento: registro, atualizado_em: agora };
  if (virouPago) {
    const { data: mudou } = await admin.from("pedidos").update(mudanca).eq("id", pedido.id).eq("status", "aguardando_pagamento").select("id");
    if (mudou?.length) depois(() => avisarClientePedido(admin, pedido.id, "pago"));
  } else await admin.from("pedidos").update(mudanca).eq("id", pedido.id);
  // Paid: its tees leave the stock (lib/estoque reconciles, so a repeated notice changes nothing).
  await sincronizarEstoque(admin, pedido.id);
  return novoStatus as StatusPedido;
}
