// Shipping quotes from SuperFrete (cheaper Correios/Jadlog/Loggi labels). Docs: https://superfrete.readme.io/reference
//   SUPERFRETE_TOKEN     token from web.superfrete.com → Integrações → Desenvolvedores (server only)
//   FRETE_CEP_ORIGEM     CEP the parcels leave from
//   SUPERFRETE_URL       optional; https://sandbox.superfrete.com to test with a sandbox token
//   SUPERFRETE_CONTATO   optional; e-mail for SuperFrete's technical contact, which their docs make mandatory in the
//                        User-Agent. Defaults to the shop's public contact address.

export type OpcaoFrete = { id: number; nome: string; empresa: string; preco: number; prazoMin: number; prazoMax: number };

// The real parcel (owners, 2026-12-22): a box of 5 × 20 × 25 cm holds up to 3 tees; one tee boxed is about 250 g, two
// a bit over 300 g. Several boxes go in one parcel, up to about 1 kg: 2 boxes of 2 tees. So each box weighs about
// 180 g plus 70 g a tee, and the boxes stack (5 cm each).
export const PACOTE_CAMISETA = { weight: 0.25, height: 5, width: 20, length: 25 };
const CAIXA = { vazia: 0.18, porCamiseta: 0.07, cabem: 3, altura: 5, largura: 20, comprimento: 25 };
const POR_PACOTE = 4;

export function pacotesDe(pecas: number) {
  const pacotes = [];
  for (let resto = Math.max(1, pecas); resto > 0; resto -= POR_PACOTE) {
    const camisetas = Math.min(POR_PACOTE, resto), caixas = Math.ceil(camisetas / CAIXA.cabem);
    pacotes.push({ quantity: 1, weight: Math.round((caixas * CAIXA.vazia + camisetas * CAIXA.porCamiseta) * 100) / 100, height: caixas * CAIXA.altura, width: CAIXA.largura, length: CAIXA.comprimento });
  }
  return pacotes;
}

// PAC and SEDEX (Correios) and Jadlog (3), which only shows up when one of its drop-off points is near the origin.
// No Mini Envios (17) since 2026-11-24: it takes parcels of up to 300 g, 24 x 16 x 4 cm and R$ 100 declared, and one
// R$ 180 tee is over that, so the label couldn't be bought after the customer picked the cheapest option.
const SERVICOS = "1,2,3";

type RespostaSuperFrete = { id: number; name: string; price?: number; delivery_range?: { min: number; max: number }; delivery_time?: number; company?: { name: string }; has_error?: boolean; error?: string };

export const freteConfigurado = () => Boolean(process.env.SUPERFRETE_TOKEN && process.env.FRETE_CEP_ORIGEM);

// SuperFrete refuses the CEP itself (answers 400/404/422), as it does for a city's general CEP ending in 000 where the
// streets have their own (Rio Branco, 69900-000). That isn't the site failing, so the customer is told what to do
// instead of "try again" (owners, 2026-11-26).
export class CepRecusado extends Error {}
export const AVISO_CEP_RECUSADO = "Não encontramos frete para esse CEP. Confira os números. Se ele termina em 000 (o CEP geral da cidade), use o CEP da sua rua: dá para buscar no site dos Correios.";

// Drops an option when another one costs the same or less and arrives just as fast or faster (owners, 2026-11-26: in
// São Paulo SEDEX came out cheaper than PAC, so PAC was pricier and slower at once). Options tied on both stay.
export function semOpcoesPiores(opcoes: OpcaoFrete[]): OpcaoFrete[] {
  return opcoes.filter((opcao) => !opcoes.some((outra) =>
    outra !== opcao
    && outra.preco <= opcao.preco
    && outra.prazoMin <= opcao.prazoMin
    && outra.prazoMax <= opcao.prazoMax
    && (outra.preco < opcao.preco || outra.prazoMin < opcao.prazoMin || outra.prazoMax < opcao.prazoMax)));
}

// SuperFrete can be slow: on 2026-12-08, from 22:30 UTC, it took over 8 s (the old limit) and every quote failed with
// "aborted due to timeout", so no customer could see the shipping. Each try now waits up to 15 s, and a timeout, a
// dropped connection or a 5xx is tried once more; a refused CEP (4xx) is the customer's to fix, so it isn't retried.
const TEMPO_POR_TENTATIVA_MS = 15_000;
const TENTATIVAS = 2;

async function pedirCotacao(cep: string, pecas: number): Promise<Response> {
  const base = process.env.SUPERFRETE_URL ?? "https://api.superfrete.com";
  const contato = process.env.SUPERFRETE_CONTATO || "contato.meranno@gmail.com";
  return fetch(`${base}/api/v0/calculator`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SUPERFRETE_TOKEN}`,
      "User-Agent": `Meranno Site 1.0 (${contato})`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: { postal_code: process.env.FRETE_CEP_ORIGEM!.replace(/\D/g, "") },
      to: { postal_code: cep },
      services: SERVICOS,
      options: { own_hand: false, receipt: false, insurance_value: 0, use_insurance_value: false },
      products: pacotesDe(pecas),
    }),
    signal: AbortSignal.timeout(TEMPO_POR_TENTATIVA_MS),
    cache: "no-store",
  });
}

export async function cotarFrete(cep: string, pecas: number): Promise<OpcaoFrete[]> {
  let response: Response | null = null;
  let falha: unknown = null;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      response = await pedirCotacao(cep, pecas);
      falha = null;
      if (response.status < 500) break;
      falha = new Error(`SuperFrete ${response.status}`);
    } catch (error) {
      response = null;
      falha = error;
    }
    if (tentativa < TENTATIVAS) console.warn(`SuperFrete try ${tentativa} failed, trying again:`, falha instanceof Error ? falha.message : falha);
  }
  if (falha || !response) throw falha ?? new Error("SuperFrete sem resposta");
  if ([400, 404, 422].includes(response.status)) {
    const motivo = await response.text().catch(() => "");
    throw new CepRecusado(`SuperFrete ${response.status} para o CEP ${cep}: ${motivo.slice(0, 200)}`);
  }
  if (!response.ok) throw new Error(`SuperFrete ${response.status}`);
  const data = (await response.json()) as RespostaSuperFrete[];
  const opcoes = data
    .filter((opcao) => !opcao.has_error && !opcao.error && typeof opcao.price === "number")
    .map((opcao) => ({
      id: opcao.id,
      nome: opcao.name,
      empresa: opcao.company?.name ?? "",
      preco: opcao.price!,
      prazoMin: opcao.delivery_range?.min ?? opcao.delivery_time ?? 0,
      prazoMax: opcao.delivery_range?.max ?? opcao.delivery_time ?? 0,
    }));
  // The same list feeds the quote on the page and the check when the order is placed (escolherFrete), so both hide the
  // same options.
  return semOpcoesPiores(opcoes).sort((a, b) => a.preco - b.preco);
}

// Shown while SuperFrete isn't connected yet (no token), always labelled "valores de exemplo" on the page.
export function freteExemplo(pecas: number): OpcaoFrete[] {
  const extra = (pecas - 1) * 2.5;
  return [
    { id: 1, nome: "PAC", empresa: "Correios", preco: 18.4 + extra, prazoMin: 5, prazoMax: 8 },
    { id: 2, nome: "SEDEX", empresa: "Correios", preco: 29.9 + extra, prazoMin: 1, prazoMax: 3 },
  ];
}
