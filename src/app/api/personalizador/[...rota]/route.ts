import { bloqueioAcesso } from "@/lib/personalizador-acesso-servidor";
import type { NextRequest } from "next/server";
import { handleApi } from "@/lib/personalizador/worker/api.js";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";
import { personalizadorUrl } from "@/lib/personalizador-request";
import { handleSalvas } from "@/lib/personalizador-salvas";
import { COOKIE_APARELHO, MENSAGEM_LIMITE, aparelhoDe, cookieAparelho, devolvendoSeFalhar, quemGera, reservarImagem, usoDeHoje, type Reserva } from "@/lib/personalizador-limite";

// The programmer's Personalizador server (src/lib/personalizador/worker, kept as delivered) behind the site's address:
// /api/personalizador/chat reaches his /api/chat, and so on.

// Image generation streams progress for up to four minutes.
export const maxDuration = 300;

// His server has no request limits of its own; these are the same ones the site's earlier personalizer used.
const isChatLimited = createRateLimiter(40);
const isImageLimited = createRateLimiter(4);
const isModerationLimited = createRateLimiter(12);

async function handle(request: NextRequest, ctx: RouteContext<"/api/personalizador/[...rota]">) {
  const { rota } = await ctx.params;
  const bloqueio = await bloqueioAcesso();
  if (bloqueio) return bloqueio;
  // Saved prints live in the site's account and Supabase (lib/personalizador-salvas), not in his D1/R2.
  if (rota[0] === "creations") return handleSalvas(request, rota);
  if (request.method === "POST") {
    const limited = rota[0] === "generate" ? isImageLimited : rota[0] === "chat" ? isChatLimited : rota[0] === "moderate" ? isModerationLimited : null;
    if (limited?.(clientKey(request))) {
      return Response.json({ error: rota[0] === "generate" ? "Limite de criações atingido. Aguarde alguns minutos e tente novamente." : "Muitas mensagens seguidas. Aguarde alguns minutos e continue." }, { status: 429 });
    }
  }

  // Daily image limit (lib/personalizador-limite): one image is reserved before the generation and given back if it
  // doesn't happen. The team has no limit.
  const aparelho = aparelhoDe(request.cookies.get(COOKIE_APARELHO)?.value);
  const seguro = request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const comAparelho = (response: Response) => {
    if (!aparelho.novo) return response;
    const copia = new Response(response.body, response);
    copia.headers.append("Set-Cookie", cookieAparelho(aparelho.id, seguro));
    return copia;
  };
  // The counter in the editor (owners, 2026-12-22): "Criações de hoje: 1 de 3".
  if (request.method === "GET" && rota[0] === "limite") {
    const quem = await quemGera();
    const corpo = quem.equipe ? { equipe: true } : { equipe: false, ...(await usoDeHoje(quem.contaId, aparelho.id)) };
    return comAparelho(Response.json(corpo, { headers: { "Cache-Control": "no-store" } }));
  }
  let reserva: Reserva | null = null;
  if (request.method === "POST" && rota[0] === "generate") {
    const quem = await quemGera();
    if (!quem.equipe) {
      const resultado = await reservarImagem(request, quem.contaId, aparelho.id);
      if (!resultado.ok) return comAparelho(Response.json({ error: MENSAGEM_LIMITE[resultado.motivo] }, { status: resultado.motivo === "indisponivel" ? 503 : 429, headers: { "Cache-Control": "no-store" } }));
      reserva = resultado.reserva;
    }
  }

  const url = personalizadorUrl(request, rota);
  const headers = new Headers(request.headers);
  // His server treats this header as a signed-in account set by his hosting; here a visitor could forge it.
  headers.delete("oai-authenticated-user-id");
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  const forwarded = new Request(url, { method: request.method, headers, body });

  // The Personalizador spends from its own OpenRouter key when one is set, so the try-on keeps the other balance.
  const apiKey = process.env.PERSONALIZADOR_OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY;
  // No D1/R2 here, so "Salvar na conta" answers that saving is being set up; drafts stay on the device.
  // OPENROUTER_CHAT_MODEL / OPENROUTER_CHAT_REASONING (low, medium...) swap the chat model without touching the code.
  const response = await handleApi(forwarded, {
    OPENROUTER_API_KEY: apiKey,
    OPENROUTER_CHAT_MODEL: process.env.OPENROUTER_CHAT_MODEL,
    OPENROUTER_CHAT_REASONING: process.env.OPENROUTER_CHAT_REASONING,
  });
  return comAparelho(reserva ? devolvendoSeFalhar(response, reserva) : response);
}

export { handle as GET, handle as POST, handle as DELETE };
