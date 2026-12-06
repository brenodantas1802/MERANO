// Where the customer follows the package once it leaves (owners, 2026-12-06: "se o pedido está na distribuidora"):
// the carrier's own tracking page, by the shipping they chose (PAC and SEDEX are Correios). Neither page takes the
// code in the address, so the order page and the e-mail show the code to copy next to the link.
export function transportadoraDoPedido(frete?: { nome?: string; empresa?: string } | null) {
  const nome = `${frete?.empresa ?? ""} ${frete?.nome ?? ""}`;
  if (/jadlog/i.test(nome)) return { nome: "Jadlog", link: "https://www.jadlog.com.br/jadlog/tracking" };
  if (/loggi/i.test(nome)) return { nome: "Loggi", link: "https://www.loggi.com/rastreador/" };
  return { nome: "Correios", link: "https://rastreamento.correios.com.br/app/index.php" };
}
