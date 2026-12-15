// "Casa" or "Condomínio ou prédio" on the payment page (owner, 2026-12-15): 7 of the first 29 paid orders came without
// a complement, and the team had to check them one by one before shipping. The answer is mandatory and is kept inside
// the complement itself ("Casa", "Casa, fundos", "Apto 12"), so the order, the e-mails and the label need nothing new.
export type Moradia = "casa" | "condominio";

export const AVISO_COMPLEMENTO = "Marque se o endereço é casa ou condomínio. Se for condomínio ou prédio, escreva o apartamento, bloco ou torre.";

// What goes in the order's complement.
export function complementoDoPedido(moradia: Moradia | null, escrito: string) {
  const texto = escrito.trim();
  if (moradia !== "casa") return texto;
  if (!texto) return "Casa";
  return /^casa\b/i.test(texto) ? texto : `Casa, ${texto}`;
}

// A saved address's complement, back into the two fields. An old address with no complement comes unmarked.
export function lerMoradia(salvo: string): { moradia: Moradia | null; complemento: string } {
  const texto = salvo.trim();
  if (!texto) return { moradia: null, complemento: "" };
  const casa = texto.match(/^casa(?:,\s*(.*))?$/i);
  return casa ? { moradia: "casa", complemento: casa[1] ?? "" } : { moradia: "condominio", complemento: texto };
}
