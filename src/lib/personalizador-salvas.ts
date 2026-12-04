import "../../public/personalizador/js/layout.js";
import "../../public/personalizador/js/snapshot.js";
import { createHash } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/publico";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";

// "Salvar estampa" and "Minhas estampas" in the Personalizador (owners, 2026-12-04), in place of the programmer's
// D1/R2 storage: /api/personalizador/creations/* for a signed-in account. The whole creation (shirt, art, references,
// conversation) is a JSON the browser sends straight to the private bucket "criacoes-salvas" through a one-time link,
// since it can be far bigger than a request to the site may carry; the table personalizador_salvas keeps the name, a
// summary and a small cover. Only the server touches either (secret key), always filtered by the signed-in user.

const BUCKET = "criacoes-salvas";
const MAX_BYTES = 20_000_000;
const POR_PAGINA = 24;
const isWriteLimited = createRateLimiter(30);

type Snapshot = { fit: string; palette: string[]; design?: { houseName?: string } | null };
const snapshotLib = () => (globalThis as unknown as { MerannoSnapshot: { normalize(value: unknown): Snapshot } }).MerannoSnapshot;

class Problema extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const uuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
const capaValida = (value: unknown): value is string => typeof value === "string" && value.length <= 400_000 && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(value);
const resumoDe = (s: Snapshot) => ({ fit: s.fit, fabric: s.palette[0], designName: s.design?.houseName || (s.design ? "Criação personalizada" : "Ideias e preferências") });
type Linha = { id: string; titulo: string; resumo: Record<string, string>; capa: string | null; criada_em: string };
const criacao = (row: Linha) => ({ id: row.id, title: row.titulo, summary: row.resumo, cover: row.capa, createdAt: row.criada_em });

export async function handleSalvas(request: Request, rota: string[]): Promise<Response> {
  const metodo = request.method;
  const resto = rota.slice(1);
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const db = createSecretClient();

    if (resto[0] === "session" && metodo === "GET") {
      const scope = user ? createHash("sha256").update("draft:" + user.id).digest("hex") : "guest";
      return json({ authenticated: !!user, storageReady: !!db, scope });
    }
    if (!db) throw new Problema("Salvar estampas não está disponível agora. Seu rascunho continua neste aparelho.", 503);
    if (!user) throw new Problema("Entre na sua conta para salvar e abrir suas estampas.", 401);
    if (metodo !== "GET") {
      const origem = request.headers.get("Origin");
      if (origem && origem !== new URL(request.url).origin) throw new Problema("Origem não permitida.", 403);
      if (isWriteLimited(clientKey(request))) throw new Problema("Muitas tentativas seguidas. Aguarde alguns minutos.", 429);
    }
    const caminho = (id: string) => `${user.id}/${id}.json`;

    // One-time upload link for the creation's JSON; the id comes from the browser (so a retry keeps the same one).
    if (resto[0] === "envio" && metodo === "POST") {
      const corpo = await request.json().catch(() => null);
      if (!uuid(corpo?.id)) throw new Problema("Identificador inválido.");
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(caminho(corpo.id), { upsert: true });
      if (error || !data) throw new Problema("Não consegui preparar o envio. Tente de novo.", 502);
      return json({ url: data.signedUrl });
    }

    // List, newest first.
    if (resto.length === 0 && metodo === "GET") {
      const antes = new URL(request.url).searchParams.get("before");
      let consulta = db.from("personalizador_salvas").select("id, titulo, resumo, capa, criada_em").eq("usuario_id", user.id).order("criada_em", { ascending: false }).limit(POR_PAGINA);
      if (antes) {
        if (!uuid(antes)) throw new Problema("Página inválida.");
        const { data: ref } = await db.from("personalizador_salvas").select("criada_em").eq("usuario_id", user.id).eq("id", antes).maybeSingle();
        if (!ref) throw new Problema("Página não encontrada.", 404);
        consulta = consulta.lt("criada_em", ref.criada_em);
      }
      const { data, error } = await consulta;
      if (error) throw new Problema("Não consegui abrir suas estampas. Tente de novo.", 502);
      const linhas = (data ?? []) as Linha[];
      return json({ creations: linhas.map(criacao), nextCursor: linhas.length === POR_PAGINA ? linhas.at(-1)!.id : null });
    }

    // Record a creation already uploaded: the server reads it back and checks it is a real editor snapshot.
    if (resto.length === 0 && metodo === "POST") {
      const corpo = await request.json().catch(() => null);
      if (!uuid(corpo?.id)) throw new Problema("Identificador inválido.");
      const titulo = typeof corpo.title === "string" ? corpo.title.trim() : "";
      if (!titulo || titulo.length > 80) throw new Problema("Dê um nome de até 80 caracteres à estampa.");
      const capa = capaValida(corpo.cover) ? corpo.cover : null;
      const { data: arquivo, error } = await db.storage.from(BUCKET).download(caminho(corpo.id));
      if (error || !arquivo) throw new Problema("A estampa não chegou. Tente salvar de novo.", 422);
      if (arquivo.size > MAX_BYTES) {
        await db.storage.from(BUCKET).remove([caminho(corpo.id)]);
        throw new Problema("Esta criação ficou grande demais para salvar. Tire uma referência e tente de novo.", 413);
      }
      let snapshot: Snapshot;
      try { snapshot = snapshotLib().normalize(JSON.parse(await arquivo.text())); }
      catch {
        await db.storage.from(BUCKET).remove([caminho(corpo.id)]);
        throw new Problema("Não consegui ler esta criação. Tente salvar de novo.", 422);
      }
      const linha = { id: corpo.id, usuario_id: user.id, titulo, resumo: resumoDe(snapshot), capa, arquivo: caminho(corpo.id), bytes: arquivo.size };
      const { data, error: erroLinha } = await db.from("personalizador_salvas").upsert(linha, { onConflict: "id" }).select("id, titulo, resumo, capa, criada_em").single();
      if (erroLinha || !data) throw new Problema("Não consegui salvar agora. Tente de novo.", 502);
      return json({ creation: criacao(data as Linha) }, 201);
    }

    // Open one: a short link the browser reads the JSON from (it can be too big to pass through the site).
    if (resto.length === 1 && uuid(resto[0]) && metodo === "GET") {
      const { data: row } = await db.from("personalizador_salvas").select("id, titulo, resumo, capa, criada_em, arquivo").eq("usuario_id", user.id).eq("id", resto[0]).maybeSingle();
      if (!row) throw new Problema("Estampa não encontrada.", 404);
      const { data: link } = await db.storage.from(BUCKET).createSignedUrl(row.arquivo, 120);
      if (!link) throw new Problema("Não consegui abrir esta estampa. Tente de novo.", 502);
      return json({ creation: { ...criacao(row as Linha), url: link.signedUrl } });
    }

    if (resto.length === 1 && uuid(resto[0]) && metodo === "DELETE") {
      const { data: row } = await db.from("personalizador_salvas").delete().eq("usuario_id", user.id).eq("id", resto[0]).select("arquivo").maybeSingle();
      if (!row) throw new Problema("Estampa não encontrada.", 404);
      await db.storage.from(BUCKET).remove([row.arquivo]);
      return json({ ok: true });
    }
    return json({ error: "Método não permitido." }, 405);
  } catch (erro) {
    if (erro instanceof Problema) return json({ error: erro.message }, erro.status);
    console.error("personalizador-salvas:", erro);
    return json({ error: "Não foi possível salvar ou abrir a estampa. Tente de novo." }, 500);
  }
}
