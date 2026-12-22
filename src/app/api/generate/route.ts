import { ehAdmin } from "@/lib/admins";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { detectPose, POSE_LABELS, type Pose } from "@/lib/pose";
import { getProvadorProduct as getProduct, getSizeChart, TAMANHOS_LOJA } from "@/lib/products";
import { EMPTY_PROFILE, type BodyProfile } from "@/lib/body-measure";
import { describeFit } from "@/lib/fit-description";
import { viaGoogle } from "@/lib/owners";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { createSecretClient } from "@/lib/supabase/publico";
import { planTryOn, type ViewKey } from "@/lib/tryon";
import { limitesDoSite } from "@/lib/limites";
import { conferirOpenRouter, conferirUsoDoDia, depois } from "@/lib/avisos";

const IMAGE_MODEL = "openai/gpt-image-2.5-flare";
const isRateLimited = createRateLimiter(5);
const MAX_PHOTO_CHARS = 8_000_000;
let daily = { day: "", count: 0 };

// The day's try-ons are counted in the database (provador_uso, since 2026-12-06), the same count for every server
// instance: the site's total and each person's, by a hash of the IP (the IP itself is never stored), so nobody uses up
// the whole site's day alone. Both limits are the owners' (/admin → Limites, lib/limites: 250 a day and 5 a person
// on 2026-12-06), and the team gets an e-mail at 80% and at 100% of the day (lib/avisos). The day turns at midnight in
// Brasília. A try-on that gave no image is given back (provador_devolver). If the database can't be reached, an
// in-memory count (per instance) holds.
function isOverDailyLimitMemoria(limite: number) {
  const today = new Date().toISOString().slice(0, 10);
  if (daily.day !== today) daily = { day: today, count: 0 };
  if (daily.count >= limite) return true;
  daily.count += 1;
  return false;
}
// A person is the signed-in account (owners, 2026-12-06: "a mesma pessoa, na mesma conta dela, até 5 provas por dia",
// one per tee in the shop), or else the connection, by a hash of the IP.
type Cota = { resultado: "ok" | "dia" | "pessoa"; limitePessoa: number; devolver: () => void };

async function contarProva(request: Request, contaId: string | null): Promise<Cota> {
  const limites = await limitesDoSite();
  const db = createSecretClient();
  if (db) {
    const chave = contaId ? `conta:${contaId}` : "ip:" + createHash("sha256").update(`provador:${clientKey(request)}`).digest("hex").slice(0, 32);
    const { data, error } = await db.rpc("provador_contar_total", { p_chave: chave, p_limite_pessoa: limites.provador_pessoa, p_limite_dia: limites.provador_dia });
    const { resultado, total, dia } = (data ?? {}) as { resultado?: string; total?: number; dia?: string };
    if (!error && (resultado === "ok" || resultado === "dia" || resultado === "pessoa")) {
      if (resultado !== "pessoa") depois(() => conferirUsoDoDia("provador", Number(total), limites.provador_dia));
      depois(() => conferirOpenRouter());
      const devolver = () => depois(async () => {
        const { error: falha } = await db.rpc("provador_devolver", { p_chave: chave, p_dia: dia });
        if (falha) console.error("provador_devolver failed:", falha.message);
      });
      return { resultado, limitePessoa: limites.provador_pessoa, devolver: resultado === "ok" && dia ? devolver : () => {} };
    }
    console.error("provador_contar_total failed:", error?.message);
  }
  return { resultado: isOverDailyLimitMemoria(limites.provador_dia) ? "dia" : "ok", limitePessoa: limites.provador_pessoa, devolver: () => {} };
}

// Who tries on with no limits (owner's request, 2026-11-23, while the try-on is being tuned): the owner Breno, signed in
// with Google (a password account with his address never counts), kept here as the SHA-256 of the e-mail so the address
// isn't in the code; and the local dev server, where Claude runs its tests. Everyone else keeps both limits.
const SEM_LIMITE = new Set(["7428b99babe0a3fe84c33ec4d3e97ebf91d4fac2b278d44de4b432f6945c1c85"]);

// Who is trying on: the account, if signed in, and whether it has no limits.
async function quemProva(): Promise<{ livre: boolean; contaId: string | null }> {
  if (process.env.NODE_ENV === "development") return { livre: true, contaId: null };
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const contaId = user?.id ?? null;
    if (!user?.email || !user.email_confirmed_at) return { livre: false, contaId };
    const { data } = await supabase.auth.getClaims();
    // Owners and administrators signed in with Google try on without limit too (owners, 2026-12-22).
    if (await ehAdmin(user.email, data?.claims.amr)) return { livre: true, contaId };
    if (!SEM_LIMITE.has(createHash("sha256").update(user.email.trim().toLowerCase()).digest("hex"))) return { livre: false, contaId };
    return { livre: viaGoogle(data?.claims.amr), contaId };
  } catch {
    return { livre: false, contaId: null };
  }
}

const generateSchema = z.object({
  personPhoto: z.string("Adicione a sua foto antes de gerar.").min(1, "Adicione a sua foto antes de gerar.").startsWith("data:image/", "Foto inválida. Envie uma imagem.").max(MAX_PHOTO_CHARS, "Foto muito grande. Tente uma imagem menor."),
  productId: z.string("Escolha uma camisa antes de gerar.").min(1, "Escolha uma camisa antes de gerar."),
  // Set when the photo has several people: a crop of the chosen one (for pose detection) and where they are.
  target: z
    .object({
      crop: z.string().startsWith("data:image/", "Recorte inválido."),
      box: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().min(0).max(1), h: z.number().min(0).max(1) }),
      total: z.number().int().min(2).max(10),
      order: z.number().int().min(1).max(10).optional(),
      candidates: z.number().int().min(1).max(10).optional(),
    })
    .optional(),
  // The size to try on, and the customer's Meranno Fit measurements when they have them (strings, as typed).
  size: z.enum(TAMANHOS_LOJA).optional(),
  profile: z.record(z.string(), z.string().max(12)).optional(),
  aspectRatio: z.string().optional(),
  resolution: z.string().optional(),
});

function shownSide(pose: Pose) {
  if (pose.startsWith("frente")) return "a frente da peça";
  if (pose.startsWith("costas")) return "as costas da peça";
  return pose.endsWith("_esq") ? "a lateral esquerda da peça" : "a lateral direita da peça";
}

// The garment shots live in /public; the image API can't reach them on localhost, so they go up as data URLs.
async function loadGarmentImage(origin: string, path: string) {
  const response = await fetch(new URL(path, origin));
  if (!response.ok) throw new Error(`Não foi possível carregar a imagem da camiseta (${path}).`);
  const type = response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
}

export async function POST(request: Request) {
  const { livre, contaId } = await quemProva();
  if (!livre && isRateLimited(clientKey(request))) {
    return NextResponse.json({ error: "Limite de gerações atingido. Aguarde alguns minutos e tente novamente." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo da requisição inválido." }, { status: 400 });
  }

  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "OPENROUTER_API_KEY não configurada no servidor." }, { status: 500 });
  }

  const { personPhoto, productId, target, size, profile, aspectRatio, resolution } = parsed.data;
  const product = getProduct(productId);
  if (!product) {
    return NextResponse.json({ error: "Camisa não encontrada." }, { status: 404 });
  }
  const cota: Cota = livre ? { resultado: "ok", limitePessoa: 0, devolver: () => {} } : await contarProva(request, contaId);
  if (cota.resultado === "pessoa") {
    const texto = `Você atingiu o limite de ${cota.limitePessoa} provas por dia. Tente novamente amanhã.`;
    return NextResponse.json({ error: contaId ? texto : `${texto} Entrando na sua conta, as provas contam só para você.` }, { status: 429 });
  }
  if (cota.resultado === "dia") {
    return NextResponse.json({ error: "O provador atingiu o limite de uso de hoje. Tente novamente amanhã." }, { status: 429 });
  }

  try {
    const origin = new URL(request.url).origin;
    const availableViews = (Object.keys(product.views) as ViewKey[]).filter((key) => product.views[key]);
    // The garment shots load while the pose is being detected, so picking the right ones costs no extra wait.
    const garmentImages = Promise.all(availableViews.map(async (key) => [key, await loadGarmentImage(origin, product.views[key]!)] as const));
    garmentImages.catch(() => undefined); // awaited below; this only keeps an early return from leaving it unhandled

    let detection;
    try {
      detection = await detectPose(target?.crop ?? personPhoto, apiKey);
    } catch (error) {
      console.error("Pose detection failed:", error);
      cota.devolver();
      return NextResponse.json({ error: "Não conseguimos identificar a pose da sua foto agora. Tente novamente em instantes." }, { status: 502 });
    }
    if (!detection.personVisible) {
      cota.devolver();
      return NextResponse.json({ error: "Não encontramos uma pessoa nessa foto. Envie uma foto sua com o tronco à mostra, de frente, de lado ou de costas." }, { status: 422 });
    }

    const { pose } = detection;
    const row = size ? getSizeChart(product).find((item) => item.size === size) : undefined;
    const body: BodyProfile | null = profile ? { ...EMPTY_PROFILE, ...Object.fromEntries(Object.entries(profile).filter(([key]) => key in EMPTY_PROFILE)) } : null;
    const fit = row ? describeFit(row, body, getSizeChart(product)) : undefined;
    const plan = planTryOn(product.views, pose, target && { box: target.box, total: target.total, order: target.order, candidates: target.candidates, withCrop: true }, fit, product.printScale);
    const garments = new Map(await garmentImages);

    const response = await fetch("https://openrouter.ai/api/v1/images", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-OpenRouter-Title": "Provador MERANNO",
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        prompt: plan.prompt,
        input_references: [personPhoto, ...plan.views.map((key) => garments.get(key)!), ...(target ? [target.crop] : [])].map((url) => ({ type: "image_url", image_url: { url } })),
        n: 1,
        aspect_ratio: aspectRatio || "3:4",
        resolution: resolution || "1K",
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      cota.devolver();
      return NextResponse.json({ error: data?.error?.message || `OpenRouter respondeu com HTTP ${response.status}.` }, { status: response.status });
    }
    const image = data?.data?.[0];
    if (!image?.b64_json) {
      cota.devolver();
      return NextResponse.json({ error: "A API não devolveu uma imagem." }, { status: 502 });
    }
    // The cost stays in the server log (Vercel) for the owners; customers never see it (owners, 2026-12-10).
    console.info(`provador: imagem gerada, custo $${(Number(data?.usage?.cost || 0) + detection.cost).toFixed(4)}`);
    return NextResponse.json({
      image: `data:${image.media_type || "image/png"};base64,${image.b64_json}`,
      model: IMAGE_MODEL,
      pose,
      size: row?.size,
      poseLabel: POSE_LABELS[pose],
      shown: shownSide(pose),
    });
  } catch (error) {
    cota.devolver();
    return NextResponse.json({ error: error instanceof Error ? error.message : "Erro inesperado." }, { status: 500 });
  }
}
