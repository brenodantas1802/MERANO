// House prints whose parts the customer recolours (owners, 2026-12-07: Vodka & Friends with the phrase and the drink in
// the colours the customer wants), on the server. The layers are the ones of public/personalizador/js/house-prints.js
// (a test keeps both the same). A recoloured house print is still the house art: the registration rebuilds it from
// the layers with the colours asked and compares it with the art received (lib/personalizador/assinatura-arte), so it
// goes straight to the cart like any house print.
const MARCA = ["#171513", "#FFFFFF", "#F6F2E6", "#551E2B", "#BA9654", "#31426B", "#4D5D55", "#71452F", "#C20000", "#1B55A4"];

export const CAMADAS_DA_CASA = {
  // New art (owners, 2026-12-13): the colours of MERANNO-Vodka-Cores-v2.pdf, in its order.
  "vodka-friends": [
    { id: "garrafa", nome: "Garrafa", arte: "assets/house/camadas/vodka-friends/garrafa.png", cor: null },
    { id: "frase", nome: "Frase", arte: "assets/house/camadas/vodka-friends/frase.png", cor: "#FFFFFF", opcoes: ["#FFFFFF", "#171415", "#F7F4E7", "#571E2D", "#BC9854", "#32426D", "#4C5D55", "#73452E", "#C20100", "#1D56A5"], nomes: { "#171415": "Preto", "#FFFFFF": "Branco", "#F7F4E7": "Off-white", "#571E2D": "Bordô", "#BC9854": "Dourado", "#32426D": "Azul-marinho", "#4C5D55": "Verde", "#73452E": "Marrom", "#C20100": "Vermelho", "#1D56A5": "Azul-royal" } },
    { id: "drink", nome: "Drink Vodka e rótulo", arte: "assets/house/camadas/vodka-friends/drink.png", cor: "#0051F8", opcoes: ["#0051F8", "#171415", "#FFFFFF", "#F7F4E7", "#571E2D", "#BC9854", "#32426D", "#4C5D55", "#73452E", "#C20100", "#1D56A5"], nomes: { "#171415": "Preto", "#FFFFFF": "Branco", "#F7F4E7": "Off-white", "#571E2D": "Bordô", "#BC9854": "Dourado", "#32426D": "Azul-marinho", "#4C5D55": "Verde", "#73452E": "Marrom", "#C20100": "Vermelho", "#1D56A5": "Azul-royal" } },
  ],
  "lirio-azul": [
    { id: "flor", nome: "Lírio", arte: "assets/house/camadas/lirio-azul/flor.png", cor: null },
    { id: "texto", nome: "MERANNO™ e EST. 2026", arte: "assets/house/camadas/lirio-azul/texto.png", cor: "#12181D", opcoes: ["#12181D", ...MARCA.filter((c) => c !== "#12181D")] },
  ],
  "verano": [
    { id: "lettering", nome: "Lettering", arte: "assets/house/camadas/verano/lettering.png", cor: "#690109", opcoes: ["#690109", ...MARCA.filter((c) => c !== "#690109")] },
  ],
  "already-late": [
    { id: "texto", nome: "Números e frase", arte: "assets/house/camadas/already-late/texto.png", cor: "#F81728", opcoes: ["#F81728", ...MARCA.filter((c) => c !== "#F81728")] },
  ],
  "surf": [
    { id: "desenho", nome: "Desenho", arte: "assets/house/camadas/surf/desenho.png", cor: "#040403", opcoes: ["#040403", ...MARCA.filter((c) => c !== "#040403")] },
  ],
};

const HEX = /^#[0-9A-F]{6}$/;

// The colours to draw for a house print with layers, from what the browser sent: each layer that takes a colour gets the
// one asked when that layer offers it, else its starting colour. null for a house print without layers.
/** @param {string} id @param {Record<string, string> | undefined} pedidas @returns {{ cores: Record<string, string>, mudou: boolean } | null} */
export function coresDaCasa(id, pedidas) {
  const camadas = Object.hasOwn(CAMADAS_DA_CASA, id) ? CAMADAS_DA_CASA[id] : null;
  if (!camadas) return null;
  /** @type {Record<string, string>} */
  const cores = {};
  let mudou = false;
  for (const camada of camadas) {
    if (!camada.cor) continue;
    const pedida = typeof pedidas?.[camada.id] === "string" ? pedidas[camada.id].toUpperCase() : "";
    cores[camada.id] = HEX.test(pedida) && camada.opcoes.includes(pedida) ? pedida : camada.cor;
    if (cores[camada.id] !== camada.cor) mudou = true;
  }
  return { cores, mudou };
}

// The house print drawn with these colours, as a PNG: each layer bottom to top, the coloured ones in one flat colour with
// the layer's own opacity (as MerannoHouseColors.compor does in the browser). ler(arte) gives a layer file's bytes.
/** @param {string} id @param {Record<string, string>} cores @param {(arte: string) => Buffer | Promise<Buffer>} ler @returns {Promise<Buffer>} */
export async function comporCasa(id, cores, ler) {
  const { default: sharp } = await import("sharp");
  const camadas = CAMADAS_DA_CASA[id];
  if (!camadas) throw new Error(`house print without layers: ${id}`);
  const partes = await Promise.all(camadas.map(async (camada) => {
    const bytes = await ler(camada.arte);
    if (!camada.cor) return { input: bytes };
    const { width, height } = await sharp(bytes).metadata();
    const opacidade = await sharp(bytes).ensureAlpha().extractChannel(3).raw().toBuffer();
    const cor = cores[camada.id] || camada.cor;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
    const pintada = await sharp({ create: { width, height, channels: 3, background: { r, g, b } } })
      .joinChannel(opacidade, { raw: { width, height, channels: 1 } }).png().toBuffer();
    return { input: pintada };
  }));
  const { width, height } = await sharp(partes[0].input).metadata();
  return sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(partes).png().toBuffer();
}
