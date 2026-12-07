import { liberadoNoDev, personalizadorAberto } from "./personalizador-lancamento";

// Who may use the Personalizador (owners, 2026-12-04: "só eu por enquanto; pra todo mundo, Coming soon"; 2026-12-06:
// "já tem que estar aberto para todo mundo. Quem quiser entrar agora, entra").
//   PERSONALIZADOR_ACESSO  e-mails, separated by commas. While it is set, ONLY these signed-in accounts see and use the
//                          Personalizador, whatever the date; everyone else sees "Coming soon". Take it out of Vercel
//                          to open it (then the launch date in personalizador-lancamento rules).
//   Once open, anyone uses the editor, signed in or not (the AI's daily limit counts per device when signed out,
//   lib/personalizador-limite). Sending a piece to the team or buying it still needs an account: /api/estampa/envio
//   and /registrar check it themselves, and the editor asks to sign in there (js/meranno-compra.js).
// `next dev` with NEXT_PUBLIC_PERSONALIZADOR_LIBERADO=1 opens everything locally, as before.

export type AcessoPersonalizador = "livre" | "entrar" | "fechado";

export const listaAcesso = () => (process.env.PERSONALIZADOR_ACESSO ?? "").split(/[,;\s]+/).map((email) => email.trim().toLowerCase()).filter(Boolean);
export const acessoRestrito = () => listaAcesso().length > 0;

export function decidirAcesso(email: string | null | undefined, agora = Date.now()): AcessoPersonalizador {
  if (liberadoNoDev) return "livre";
  if (acessoRestrito()) return email && listaAcesso().includes(email.toLowerCase()) ? "livre" : "fechado";
  if (!personalizadorAberto(agora)) return "fechado";
  return "livre";
}

const semCache = { "Cache-Control": "private, no-store, max-age=0" };

// What the editor's APIs answer when the account may not use it.
export function respostaSemAcesso(acesso: AcessoPersonalizador): Response | null {
  if (acesso === "livre") return null;
  if (acesso === "entrar") return Response.json({ error: "Entre na sua conta para criar a sua estampa." }, { status: 401, headers: semCache });
  return Response.json({ error: "O Personalizador MERANNO ainda não está aberto." }, { status: 503, headers: semCache });
}

// The editor's paths the proxy guards: the page, the editor's entry file and its APIs (the availability clock is open).
export function rotaDoPersonalizador(path: string): "pagina" | "editor" | "api" | null {
  const limpo = path.replace(/\/+$/, "");
  if (limpo === "/personalizar-estampa") return "pagina";
  if (limpo === "/personalizador" || (limpo.startsWith("/personalizador/") && /\.html$/i.test(limpo))) return "editor";
  if ((limpo === "/api/personalizador" || limpo.startsWith("/api/personalizador/")) && limpo !== "/api/personalizador/disponibilidade") return "api";
  if (["/api/estampa/envio", "/api/estampa/registrar"].includes(limpo)) return "api";
  return null;
}
