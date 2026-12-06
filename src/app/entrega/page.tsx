import type { Metadata } from "next";
import { ContentPage } from "@/components/content-page";
import { POSTAGEM_DIAS_UTEIS } from "@/lib/entrega";

export const metadata: Metadata = { title: "Entrega | MERANNO" };
export default function DeliveryPage() { return <ContentPage title="Entrega" sections={[{ title: "Prazo", text: `Postamos o pedido em até ${POSTAGEM_DIAS_UTEIS} dias úteis depois da confirmação do pagamento. O valor do frete e a data de chegada variam conforme o CEP e aparecem no carrinho e no pagamento; se as peças ainda estiverem em produção, essa data já conta com isso.` }, { title: "Acompanhamento", text: "A cada etapa (pagamento confirmado, em preparo, enviado e entregue) você recebe um e-mail com o link da página do pedido. Quando o pedido sai, o e-mail traz o código de rastreio, para ver no site dos Correios ou da transportadora onde ele está." }, { title: "Devoluções", text: "Você pode devolver em até 7 dias depois de receber, com o valor devolvido por inteiro. Não fazemos troca de tamanho, cor ou modelo. Tudo explicado na página Trocas e devoluções." }]}/>; }
