// MERANNO is always written with two Ns (owners, 2026-12-12). The editor fixes the fields as the customer types
// (public/personalizador/js/marca-nome.js, same rule); here the server fixes everything that reaches the AI or the
// image: chat messages, the assistant's reply and briefing, and the approved prompt. Whole word only, capitals kept.
const PALAVRA = /(?<![\p{L}\p{N}])(m)(e)(r)(a)(n+)(o)(?![\p{L}\p{N}])/giu;
export function corrigirMarca(texto) {
  if (typeof texto !== 'string') return texto;
  return texto.replace(PALAVRA, (_, m, e, r, a, n, o) => m + e + r + a + n[0] + n[0] + o);
}
export function corrigirMarcaEm(valor) {
  if (typeof valor === 'string') return corrigirMarca(valor);
  if (Array.isArray(valor)) return valor.map(corrigirMarcaEm);
  if (valor && typeof valor === 'object') return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, corrigirMarcaEm(v)]));
  return valor;
}
