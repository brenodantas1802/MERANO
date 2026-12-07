import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { EMPRESA } from "@/lib/empresa";

export const metadata: Metadata = { title: "Trocas e devoluções | MERANNO" };

// What the law guarantees to whoever buys online, written out (owners, 2026-12-06: "por lei, é obrigado a aceitar"):
// - 7 days from receipt to give up any purchase, no reason needed, with every amount paid given back, shipping
//   included (Código de Defesa do Consumidor, art. 49; Decreto 7.962/2013, art. 5). The return postage is the
//   store's (the STJ's reading, REsp 1.340.604). The law has no exception for personalised pieces, so none here.
// - Defects: 90 days to complain, clothing being a durable good (CDC, art. 26, II), and 30 days for the store to
//   solve it, or else the customer picks another piece or the money back (art. 18).
// Swapping a size, colour or model of a piece without defect isn't required by law: the owners don't (2026-11-22),
// and the 7-day return covers it.
export default function ReturnsPage() { return <ContentPage title="Trocas e devoluções" intro="Comprou pelo site e não ficou como esperava? Você pode devolver em até 7 dias depois de receber, e o valor volta por inteiro." sections={[
  { title: "Devolução em até 7 dias", text: "Você tem 7 dias corridos, contados do dia em que recebeu o pedido, para desistir da compra, sem precisar dizer o motivo (art. 49 do Código de Defesa do Consumidor). Vale para qualquer peça comprada no site." },
  { title: "Como devolver", text: `Dentro dos 7 dias, toque em Desistir da compra na página do pedido (o link está em Meus pedidos e nos e-mails do pedido) ou escreva para ${EMPRESA.email} (ou chame no WhatsApp ${EMPRESA.whatsapp}) com o número do pedido. Confirmamos na hora que recebemos e, em até 2 dias úteis, enviamos o código para postar a peça nos Correios, sem custo para você. A peça precisa voltar como chegou: pode ter sido experimentada, mas sem sinais de uso, sem lavagem e com a etiqueta.` },
  { title: "Reembolso", text: "Assim que a peça for postada de volta, devolvemos tudo o que foi pago, frete incluído, pelo mesmo meio do pagamento: no Pix, para a conta de onde ele veio; no cartão, como estorno na fatura (dependendo do banco, aparece na fatura seguinte)." },
  { title: "Troca de tamanho, cor ou modelo", text: "Não fazemos troca. Se o tamanho não serviu, você pode devolver em até 7 dias, como explicado acima, e comprar de novo no tamanho certo. Para acertar de primeira, confira a tabela de medidas na página da peça e use o Meranno Fit." },
  { title: "Peça com defeito", text: `Se a peça tiver defeito de fabricação, avise em até 90 dias depois de receber (art. 26 do Código de Defesa do Consumidor), com fotos, pelo e-mail ${EMPRESA.email} ou pelo WhatsApp ${EMPRESA.whatsapp}. O frete fica por nossa conta, e resolvemos em até 30 dias com outra peça igual; se não houver, ou se você preferir, devolvemos o valor pago.` },
]}/>; }
