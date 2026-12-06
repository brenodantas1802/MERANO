import { createSecretClient } from "@/lib/supabase/publico";

// The day's limits of what costs OpenRouter credit (owners, 2026-12-06): the Provador's try-ons, for the whole site and
// for each person, and the Personalizador's images for the whole site. They live in the table limites_site and the
// owners change them in /admin → Limites, so on a busy day they can raise them on their own. Read again at most every
// 30 seconds; if the database can't be reached, these defaults hold.
export type Limites = { provador_dia: number; provador_pessoa: number; personalizador_dia: number };
export const LIMITES_PADRAO: Limites = { provador_dia: 250, provador_pessoa: 20, personalizador_dia: 200 };

let guardado: { em: number; limites: Limites } | null = null;

export async function limitesDoSite(): Promise<Limites> {
  if (guardado && Date.now() - guardado.em < 30_000) return guardado.limites;
  const { data, error } = (await createSecretClient()?.from("limites_site").select("provador_dia, provador_pessoa, personalizador_dia").eq("id", 1).maybeSingle()) ?? {};
  if (error || !data) {
    if (error) console.error("limites_site failed:", error.message);
    return guardado?.limites ?? LIMITES_PADRAO;
  }
  guardado = { em: Date.now(), limites: data as Limites };
  return guardado.limites;
}

// After the owners save new limits, this server reads them at once (the others within 30 seconds).
export function esquecerLimites() {
  guardado = null;
}
