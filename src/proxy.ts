import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { viaGoogle } from "@/lib/owners";
import { COOKIE_ACESSO, acessoValido, siteFechado, rotaLivre } from "@/lib/site-fechado";
import { decidirAcesso, respostaSemAcesso, rotaDoPersonalizador } from "@/lib/personalizador-acesso";

// 1. Site lock: while PRE_VENDA is on (since 2026-11-30: the site is closed, only the team), a visitor without the
//    access cookie (given on /equipe to owners and administrators) sees "Coming soon" on every page (same address, the
//    content is swapped for /em-breve), the Personalizador included; its creation APIs answer 403.
// 2. The Personalizador (lib/personalizador-acesso): only the accounts in PERSONALIZADOR_ACESSO while it is set,
//    otherwise anyone signed in once the launch date has passed. Its APIs answer 401/503 to everyone else and the raw
//    editor file goes back to /personalizar-estampa, whose page shows "Coming soon" or asks to sign in.
// 3. On the routes that read the session (/admin, /conta, /equipe, /meus-pedidos): keeps the Supabase session fresh (rotating its cookies, which pages can't do)
//    and turns away anyone not signed in with Google before /admin renders. The admin page checks the administrator.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const api = path.startsWith("/api/");

  if (siteFechado() && !rotaLivre(path) && !(await acessoValido(request.cookies.get(COOKIE_ACESSO)?.value))) {
    if (api) return Response.json({ error: "O site está fechado." }, { status: 403, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    const trancado = NextResponse.rewrite(new URL("/em-breve", request.url));
    // The home stays visible to Google while closed ("Meranno" still finds the brand); every other address does not.
    if (path !== "/") trancado.headers.set("x-robots-tag", "noindex");
    trancado.headers.set("Cache-Control", "private, no-store, max-age=0");
    return trancado;
  }

  const personalizador = rotaDoPersonalizador(path);
  // Editor assets and unrelated APIs keep their prior behavior.
  if (!personalizador && (api || path === "/personalizador" || path.startsWith("/personalizador/"))) return NextResponse.next();
  if (!personalizador && !["/admin", "/conta", "/equipe", "/meus-pedidos"].some((rota) => path.startsWith(rota))) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  const comSessao = (resposta: Response | NextResponse) => {
    const final = resposta instanceof NextResponse ? resposta : new NextResponse(resposta.body, resposta);
    response.cookies.getAll().forEach((cookie) => final.cookies.set(cookie));
    return final;
  };

  if (personalizador) {
    const negado = respostaSemAcesso(decidirAcesso(data?.claims.email as string | undefined));
    if (negado && personalizador === "api") return comSessao(negado);
    if (negado && personalizador === "editor") {
      const volta = NextResponse.redirect(new URL("/personalizar-estampa", request.url), 307);
      volta.headers.set("Cache-Control", "private, no-store, max-age=0");
      return comSessao(volta);
    }
    return response;
  }

  if (path.startsWith("/admin")) {
    const email = data?.claims.email;
    if (!email || !viaGoogle(data?.claims.amr)) return comSessao(NextResponse.redirect(new URL(email ? "/conta" : "/conta?next=/admin", request.url)));
  }
  return response;
}

// Store pages for the site lock, plus editor entries and creation APIs for the Personalizador's access.
// Next assets and unrelated APIs/static files keep their prior behavior.
export const config = { matcher: ["/personalizador/:path*", "/api/personalizador/:path*", "/api/estampa/envio", "/api/estampa/registrar", "/((?!api/|_next/|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)"] };
