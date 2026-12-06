// Site lock. Started as the pre-sale lock (2026-11-17); since 2026-11-30 the pre-sale is over and the site is closed:
// only the team gets in.
//   PRE_VENDA=1             locks the site: without the access cookie every page shows "Coming soon" (/em-breve).
//   SITE_ABRE_EM            optional: when the lock ends by itself (see aberturaAgendada below).
//   Who gets in: the owners (OWNER_EMAILS) and the panel's administrators (table administradores), signed in through
//   Google, the same rule as /admin. They sign in on /equipe, which gives that browser the access cookie.
//   The cookie is signed with PRE_VENDA_SEGREDO, or with SUPABASE_SECRET_KEY when that isn't set. Changing the secret
//   (or the context in chave()) sends everyone back to "Coming soon" until they sign in again.

export const COOKIE_ACESSO = "meranno_equipe";
// Short-lived and readable by the page: it plays the opening animation once, right after access is granted.
export const COOKIE_ENTRADA = "meranno_entrada";
// Runs in <body> before anything paints: marks <html> so the felt veil covers the page from the first frame.
export const SCRIPT_ENTRADA = `if(document.cookie.indexOf("${COOKIE_ENTRADA}=1")>-1)document.documentElement.classList.add("entrada")`;
// After that, a new sign-in on /equipe. Short enough that someone taken off the team loses the site soon after.
export const DIAS_ACESSO = 90;

// Open even while locked: the locked page, the team's entrance, the account pages (and /auth, where the e-mail and
// Google links land), the owners' panel (it has its own check) and the legal pages.
export const ROTAS_LIVRES = ["/em-breve", "/equipe", "/conta", "/auth", "/admin", "/privacidade", "/termos"];

const segredo = () => process.env.PRE_VENDA_SEGREDO || process.env.SUPABASE_SECRET_KEY || "";

// SITE_ABRE_EM (a date with its offset, e.g. 2026-12-07T17:00:00-03:00) opens the closed site on its own at that
// moment, with no deploy: the proxy checks the clock on every request (owners, 2026-12-06: closed until 7/12 at 17h,
// then open to everyone, Personalizador included). A date that can't be read is ignored: PRE_VENDA alone decides.
export function aberturaAgendada() {
  const quando = Date.parse(process.env.SITE_ABRE_EM ?? "");
  return Number.isFinite(quando) ? new Date(quando) : null;
}

// PRE_VENDA is the name the variable already has on Vercel; it just means "site closed" now.
export function siteFechado(agora = Date.now()) {
  if (process.env.PRE_VENDA !== "1" || !segredo()) return false;
  const abre = aberturaAgendada();
  return !abre || agora < abre.getTime();
}

export const rotaLivre = (path: string) => ROTAS_LIVRES.some((rota) => path === rota || path.startsWith(`${rota}/`));

const texto = (valor: string) => new TextEncoder().encode(valor);

let chaveGuardada: { segredo: string; chave: Promise<CryptoKey> } | null = null;
function chave() {
  const atual = segredo();
  if (chaveGuardada?.segredo !== atual) chaveGuardada = { segredo: atual, chave: crypto.subtle.importKey("raw", texto(`meranno-equipe|${atual}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]) };
  return chaveGuardada.chave;
}

// Cookie value: "<account id>.<expiry in unix seconds>.<HMAC>". Checked in the proxy without touching the database.
export async function assinarAcesso(id: string) {
  const corpo = `${id}.${Math.floor(Date.now() / 1000) + DIAS_ACESSO * 86400}`;
  const assinatura = await crypto.subtle.sign("HMAC", await chave(), texto(corpo));
  return `${corpo}.${Buffer.from(assinatura).toString("base64url")}`;
}

export async function acessoValido(cookie?: string) {
  if (!cookie || !segredo()) return false;
  const partes = cookie.split(".");
  if (partes.length !== 3) return false;
  const [id, expira, assinatura] = partes;
  if (!/^\d{9,12}$/.test(expira) || Number(expira) * 1000 < Date.now()) return false;
  try {
    return await crypto.subtle.verify("HMAC", await chave(), Buffer.from(assinatura, "base64url"), texto(`${id}.${expira}`));
  } catch {
    return false;
  }
}

export const opcoesCookieAcesso = (secure: boolean) => ({ httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge: DIAS_ACESSO * 86400 });
export const opcoesCookieEntrada = (secure: boolean) => ({ secure, sameSite: "lax" as const, path: "/", maxAge: 120 });
