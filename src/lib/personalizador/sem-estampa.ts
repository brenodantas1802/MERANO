// "Sem estampa" (Breno, 2026-12-14): the tee with a plain back. The front always carries the MERANNO mark (name, logo
// or symbol), so the only file printed is the mark the customer's browser drew: it is sent as the piece's art too
// (the database needs one) and nothing of the customer's own goes with it. Like a house print, there is no art for
// the team to validate: once the mark passes the content check, it goes straight to the cart.
export const SEM_ESTAMPA = "none";

type Pedido = {
  arte: string;
  casa?: string;
  arquivos: { marca?: string; arteFrente?: string };
  painel: { posicao: string; marca: boolean };
  producao: { layouts?: { front?: unknown; back?: unknown; brand?: unknown } };
};

// The reason a plain-back piece is refused, or null when it is right (or isn't a plain-back piece).
export function conferirSemEstampa(p: Pedido): string | null {
  if (p.painel.posicao !== SEM_ESTAMPA) return null;
  const layouts = p.producao.layouts ?? {};
  if (!p.painel.marca || !p.arquivos.marca || !layouts.brand) return "A camiseta sem estampa leva a marca MERANNO na frente. Envie a marca.";
  if (p.casa || p.arquivos.arteFrente || p.arte !== p.arquivos.marca || layouts.front || layouts.back)
    return "Peça sem estampa: só a marca MERANNO vai na frente, as costas ficam lisas.";
  return null;
}
