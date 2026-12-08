// Estimated arrival, worked out from the customer's CEP (owners, 2026-11-26: "data pelo CEP", in place of the fixed
// "até 7 de dezembro"). The order is posted within POSTAGEM_DIAS_UTEIS business days after the payment, then the carrier
// takes up to its own maximum (prazoMax, in business days, from the SuperFrete quote). Weekends and national holidays
// don't count, and days are counted in Brasília time. Used by the cart, the payment page, the order page and the panel.

// Business days the team has to post a paid order once the shirts are in hand.
export const POSTAGEM_DIAS_UTEIS = 2;

// National holidays, plus Carnival and Corpus Christi (optional days on which the Correios don't run as usual), so the
// date shown is never earlier than the real one.
const FERIADOS = new Set([
  "2026-01-01", "2026-02-16", "2026-02-17", "2026-04-03", "2026-04-21", "2026-05-01", "2026-06-04", "2026-09-07",
  "2026-10-12", "2026-11-02", "2026-11-15", "2026-11-20", "2026-12-25",
  "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-26", "2027-04-21", "2027-05-01", "2027-05-27", "2027-09-07",
  "2027-10-12", "2027-11-02", "2027-11-15", "2027-11-20", "2027-12-25",
]);

const DIA = 86_400_000;
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

// The calendar day ("2026-11-26") of an instant, in São Paulo.
export const diaEmSaoPaulo = (instante: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(instante);

const ehDiaUtil = (data: Date) => data.getUTCDay() !== 0 && data.getUTCDay() !== 6 && !FERIADOS.has(data.toISOString().slice(0, 10));

// The day that is `dias` business days after `dia` (the day itself doesn't count).
export function somarDiasUteis(dia: string, dias: number) {
  let data = new Date(`${dia}T12:00:00Z`);
  for (let faltam = dias; faltam > 0;) {
    data = new Date(data.getTime() + DIA);
    if (ehDiaUtil(data)) faltam--;
  }
  return data.toISOString().slice(0, 10);
}

// Pre-sale (owners, 2026-11-26): the shirts aren't made yet. The pre-sale money pays the whole stock order at Remix On
// Demand, placed on Mon 30/11. Remix's site (read on 2026-11-26): "produção de até 5 dias úteis" once their design team
// validates the art, and "entrega em São Paulo em 1 dia útil". So the shirts are ready by 7/12, reach the team by 8/12
// and the pre-sale orders are posted that same day. Change these and everything follows: the cart, the payment page,
// the order page and the panel's "Postar até". Always shown as an estimate (esperaProducao).
export const PEDIDO_REMIX = "2026-11-30";
const PRODUCAO_REMIX_DIAS = 5;
const ENTREGA_REMIX_DIAS = 1;
export const PRONTAS_NA_FABRICA = somarDiasUteis(PEDIDO_REMIX, PRODUCAO_REMIX_DIAS);
export const PRIMEIRA_POSTAGEM = somarDiasUteis(PRONTAS_NA_FABRICA, ENTREGA_REMIX_DIAS);

// Personalized shirts (owners, 2026-12-08: "a personalizada então separa o prazo"). Each one is made at Remix only
// after the payment; the team has already approved the art before it reached the cart. Business days, each step at
// its longest so the date shown holds: the team sends the art to Remix (1, ours), Remix's design team validates it
// (1, our estimate: Remix publishes no time for it), Remix makes it ("produção de até 5 dias úteis", Remix's site,
// read 2026-11-26), it reaches the team ("entrega em São Paulo em 1 dia útil", same page), the team posts it (1).
// Change a step here and the cart, payment page, order page, e-mail and panel all follow.
const ENVIO_ARTE_DIAS = 1;
const VALIDACAO_REMIX_DIAS = 1;
const POSTAGEM_APOS_CHEGAR_DIAS = 1;
export const POSTAGEM_PERSONALIZADA_DIAS_UTEIS =
  ENVIO_ARTE_DIAS + VALIDACAO_REMIX_DIAS + PRODUCAO_REMIX_DIAS + ENTREGA_REMIX_DIAS + POSTAGEM_APOS_CHEGAR_DIAS;

// `personalizada`: the order has at least one personalized shirt, so the whole order waits for it.
type Tipo = { personalizada?: boolean };
export const temPersonalizada = (itens: readonly { criacaoId?: string | null }[]) => itens.some((item) => Boolean(item.criacaoId));
const diasParaPostar = ({ personalizada = false }: Tipo = {}) => personalizada ? POSTAGEM_PERSONALIZADA_DIAS_UTEIS : POSTAGEM_DIAS_UTEIS;

// Last day the team has to post an order paid at `pagoEm`: never before the first posting day of the pre-sale.
export function dataPostagem(pagoEm: Date = new Date(), tipo: Tipo = {}) {
  const normal = somarDiasUteis(diaEmSaoPaulo(pagoEm), diasParaPostar(tipo));
  return normal < PRIMEIRA_POSTAGEM ? PRIMEIRA_POSTAGEM : normal;
}

// While an order paid now still waits for shirts to be made: the pre-sale, and always a personalized one.
export const esperaProducao = (agora: Date = new Date(), tipo: Tipo = {}) =>
  Boolean(tipo.personalizada) || somarDiasUteis(diaEmSaoPaulo(agora), POSTAGEM_DIAS_UTEIS) < PRIMEIRA_POSTAGEM;

// The posting line shown next to the shipping options and on the product page. While the shirts are still being made
// it only speaks of the delivery, as an estimate (owners, 2026-11-26: "não coloca a fábrica, só coloca a entrega").
export const avisoPostagem = (agora: Date = new Date(), tipo: Tipo = {}) => tipo.personalizada
  ? `A peça personalizada é feita depois do pagamento: postamos em até ${POSTAGEM_PERSONALIZADA_DIAS_UTEIS} dias úteis. A data de entrega é uma estimativa e já conta com isso.`
  : esperaProducao(agora)
    ? "A data de entrega é uma estimativa, calculada pelo seu CEP até a sua casa."
    : `Postamos em até ${POSTAGEM_DIAS_UTEIS} dias úteis depois do pagamento. A data de chegada já conta com isso.`;

// Latest arrival day for a carrier taking up to `prazoMax` business days; null when the quote has no deadline.
export function dataChegada(prazoMax: number | undefined, pagoEm: Date = new Date(), tipo: Tipo = {}) {
  return prazoMax && prazoMax > 0 ? somarDiasUteis(dataPostagem(pagoEm, tipo), prazoMax) : null;
}

// "quinta, 3/12", or "3/12" with { semana: false }.
export function formatarDia(dia: string, { semana = true } = {}) {
  const data = new Date(`${dia}T12:00:00Z`);
  const curto = `${data.getUTCDate()}/${data.getUTCMonth() + 1}`;
  return semana ? `${SEMANA[data.getUTCDay()]}, ${curto}` : curto;
}
