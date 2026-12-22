import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/publico";
import { ehAdmin } from "@/lib/admins";
import { diaEmSaoPaulo } from "@/lib/entrega";
import { clientKey } from "@/lib/rate-limit";
import { limitesDoSite } from "@/lib/limites";
import { conferirOpenRouter, conferirUsoDoDia, depois } from "@/lib/avisos";

// Daily image limit of the Personalizador (owners, 2026-11-30): every image costs OpenRouter credit, so each person
// gets IMAGENS_POR_PESSOA a day (Brasília; owners, 2026-11-30: one image a day). The count lives in the database (table personalizador_uso, functions
// personalizador_reservar_imagem / _devolver_imagem, secret key only), so it survives restarts and holds across
// servers. A person is the signed-in account, or else this device (cookie). A connection gets a few more, since
// many people can share one (phone carriers, offices); the whole site has a ceiling for the day. The team (owners
// and administrators, signed in with Google) has no limit. An image that wasn't generated is given back.
// The editor tells the customer this number before approving (public/personalizador/js/app.js, showReview).
// The site's ceiling for the day is the owners' (/admin → Limites, lib/limites; 200 on 2026-12-06), with an e-mail to
// the team at 80% and at 100% (lib/avisos).
// Owners, 2026-12-22: 3 a day for a customer, and each personalized piece bought today gives 3 more.
export const IMAGENS_POR_PESSOA = 3;
export const BONUS_POR_COMPRA = 3;
export const IMAGENS_POR_CONEXAO = 15;

export const COOKIE_APARELHO = "meranno_pz";
const APARELHO_VALIDO = /^[0-9a-f-]{36}$/;

export type Reserva = { dia: string; chaves: string[] };
type Motivo = "pessoa" | "conexao" | "total" | "indisponivel";

export const MENSAGEM_LIMITE: Record<Motivo, string> = {
  pessoa: `Você usou as suas ${IMAGENS_POR_PESSOA} criações de hoje. Amanhã libera de novo, e cada camiseta personalizada que você comprar hoje libera mais ${BONUS_POR_COMPRA} na hora. A sua conversa e a estampa ficam salvas neste aparelho.`,
  conexao: "Esta conexão chegou ao limite de imagens de hoje. Amanhã libera de novo; a sua conversa fica salva neste aparelho.",
  total: "O Personalizador chegou ao limite de criações de hoje. Tente de novo amanhã; a sua conversa fica salva neste aparelho.",
  indisponivel: "A criação de imagens está indisponível agora. Tente de novo em instantes.",
};

// Paid orders today (Brasília) of this account with a personalized piece: each one is BONUS_POR_COMPRA more today.
const PAGOS = ["pago", "em_separacao", "enviado", "entregue"];
export async function limitePessoa(contaId: string | null, dia: string) {
  if (!contaId) return IMAGENS_POR_PESSOA;
  const db = createSecretClient();
  if (!db) return IMAGENS_POR_PESSOA;
  const inicio = new Date(`${dia}T00:00:00-03:00`).toISOString();
  const { data } = await db.from("pedidos").select("itens").eq("usuario_id", contaId).in("status", PAGOS).gte("criado_em", inicio);
  const compras = (data ?? []).filter((pedido) => Array.isArray(pedido.itens) && pedido.itens.some((item: { criacaoId?: string | null }) => item?.criacaoId)).length;
  return IMAGENS_POR_PESSOA + compras * BONUS_POR_COMPRA;
}

// How many this person used today and may use (the counter in the editor).
export async function usoDeHoje(contaId: string | null, aparelho: string) {
  const dia = diaEmSaoPaulo(new Date());
  const chave = contaId ? `conta:${contaId}` : `aparelho:${aparelho}`;
  const [{ data }, limite] = await Promise.all([
    createSecretClient()?.from("personalizador_uso").select("imagens").eq("dia", dia).eq("chave", chave).maybeSingle() ?? Promise.resolve({ data: null }),
    limitePessoa(contaId, dia),
  ]);
  return { usadas: Number(data?.imagens ?? 0), limite };
}

// This device's id (cookie), and whether it is new (then the response sets it).
export function aparelhoDe(cookie: string | undefined) {
  return cookie && APARELHO_VALIDO.test(cookie) ? { id: cookie, novo: false } : { id: randomUUID(), novo: true };
}

export function cookieAparelho(id: string, secure: boolean) {
  return `${COOKIE_APARELHO}=${id}; Path=/api/personalizador; Max-Age=${365 * 86400}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}

// The connection is kept only as a code (hash), never the address itself.
const codigoConexao = (request: Request) =>
  createHash("sha256").update(`meranno-pz|${process.env.SUPABASE_SECRET_KEY ?? ""}|${clientKey(request)}`).digest("base64url").slice(0, 32);

// Who is generating: the account (if signed in) and whether it is the team.
export async function quemGera() {
  const supabase = await createClient();
  const [{ data: { user } }, { data }] = await Promise.all([supabase.auth.getUser(), supabase.auth.getClaims()]);
  const equipe = !!user?.email && !!user.email_confirmed_at && (await ehAdmin(user.email, data?.claims.amr));
  return { contaId: user?.id ?? null, equipe };
}

export async function reservarImagem(request: Request, contaId: string | null, aparelho: string): Promise<{ ok: true; reserva: Reserva } | { ok: false; motivo: Motivo }> {
  const db = createSecretClient();
  if (!db) return { ok: false, motivo: "indisponivel" };
  const dia = diaEmSaoPaulo(new Date());
  const pessoa = contaId ? `conta:${contaId}` : `aparelho:${aparelho}`;
  const conexao = `conexao:${codigoConexao(request)}`;
  const chaves = [pessoa, conexao, "total"];
  const { personalizador_dia } = await limitesDoSite();
  const { data, error } = await db.rpc("personalizador_reservar_imagem", { p_dia: dia, p_chaves: chaves, p_limites: [await limitePessoa(contaId, dia), IMAGENS_POR_CONEXAO, personalizador_dia] });
  if (error) {
    console.error("personalizador_reservar_imagem failed:", error.message);
    return { ok: false, motivo: "indisponivel" };
  }
  if (data === "ok" || data === "total") {
    depois(async () => {
      const { data: uso } = await db.from("personalizador_uso").select("imagens").eq("dia", dia).eq("chave", "total").maybeSingle();
      await conferirUsoDoDia("personalizador", Number(uso?.imagens ?? 0), personalizador_dia);
    });
    depois(() => conferirOpenRouter());
  }
  if (data === "ok") return { ok: true, reserva: { dia, chaves } };
  return { ok: false, motivo: data === pessoa ? "pessoa" : data === conexao ? "conexao" : "total" };
}

export async function devolverImagem(reserva: Reserva) {
  const { error } = (await createSecretClient()?.rpc("personalizador_devolver_imagem", { p_dia: reserva.dia, p_chaves: reserva.chaves })) ?? {};
  if (error) console.error("personalizador_devolver_imagem failed:", error.message);
}

// The generation answers with a stream of events. If it was refused before starting, or the stream reports an error
// (no balance, the model failed, the content check refused the art), the image is given back.
export function devolvendoSeFalhar(response: Response, reserva: Reserva) {
  if (!response.ok || !response.body) {
    void devolverImagem(reserva);
    return response;
  }
  let devolvida = false;
  let resto = "";
  const decoder = new TextDecoder();
  const vigia = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      if (!devolvida) {
        const texto = resto + decoder.decode(chunk, { stream: true });
        if (texto.includes('"type":"error"')) {
          devolvida = true;
          void devolverImagem(reserva);
        }
        resto = texto.slice(-40);
      }
      controller.enqueue(chunk);
    },
  });
  return new Response(response.body.pipeThrough(vigia), { status: response.status, headers: response.headers });
}
