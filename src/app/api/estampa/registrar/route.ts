import { bloqueioAcesso } from "@/lib/personalizador-acesso-servidor";
import { checkContent, ContentProblem } from "@/lib/personalizador/worker/content-policy.js";
import { NextResponse, after } from "next/server";
import { avisarEquipeNovaEstampa, fotoDaCriacao } from "@/lib/email";
import { z } from "zod";
import { clientKey, createRateLimiter } from "@/lib/rate-limit";
import { createSecretClient } from "@/lib/supabase/publico";
import { precoPersonalizada } from "@/lib/products";
import { usarPrecos } from "@/lib/precos-servidor";
import { TAMANHOS_PERSONALIZADA } from "@/lib/pedidos";
import { createClient } from "@/lib/supabase/server";

// "Enviar para validação" in the Personalizador, step 2: records the creation (choices, size and where each production
// file is) once its files are in Storage, for the signed-in account. It waits for the team (owners, 2026-12-05: every
// print is checked by hand within 24 to 48 hours, /admin → Estampas); once approved, its owner buys it from Minha conta
// and the order picks it up by id at the catalogue's custom-tee price.
const isRateLimited = createRateLimiter(12);
const arquivo = (tipo: "png" | "jpg") => z.string().regex(new RegExp(`^[0-9a-f-]{36}\.${tipo}$`), "Arquivo inválido.");
const hexCor = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const texto = (max: number) => z.string().trim().max(max);

// What the content check looks at: the real file from Storage (never a picture the browser picks), reduced and laid on
// the tee's colour, as it will be printed. The 300 DPI art reaches ~19 MB (owners, 2026-12-06: sending failed under the
// old 12 MB cap on the full file); the reduced copy is a fraction of that, for any size the bucket takes (25 MB).
const LADO_VERIFICACAO = 1600;
async function imagemParaVerificar(bytes: ArrayBuffer, fundo: string) {
  try {
    const { default: sharp } = await import("sharp");
    const png = await sharp(Buffer.from(bytes), { limitInputPixels: 400_000_000 })
      .resize({ width: LADO_VERIFICACAO, height: LADO_VERIFICACAO, fit: "inside", withoutEnlargement: true })
      .flatten({ background: fundo })
      .png()
      .toBuffer();
    return "data:image/png;base64," + png.toString("base64");
  } catch (erro) {
    console.error("Reducing the art for the content check failed:", erro instanceof Error ? erro.message : erro);
    // As before: the whole file, when it isn't too big for the check.
    return bytes.byteLength <= 12_000_000 ? "data:image/png;base64," + Buffer.from(bytes).toString("base64") : null;
  }
}

const registroSchema = z.object({
  arte: z.string().regex(/^[0-9a-f-]{36}\.png$/, "Arte inválida."),
  arquivos: z.object({ mockupFrente: arquivo("jpg"), mockupCostas: arquivo("jpg"), marca: arquivo("png").optional(), arteFrente: arquivo("png").optional() }),
  tamanho: z.enum(TAMANHOS_PERSONALIZADA),
  prompt: texto(6000).default(""),
  painel: z.object({
    fit: z.enum(["regular", "oversized", "boxy"]),
    fitName: texto(30),
    fabric: hexCor,
    fabricName: texto(40),
    paleta: z.array(hexCor).min(1).max(6),
    fonte: texto(30),
    marca: z.boolean(),
    tipoMarca: z.enum(["wordmark","logo"]).default("wordmark"),
    posicao: z.enum(["back", "front", "both"]),
    colecao: texto(100).optional(),
  }),
  producao: z.object({
    id: texto(20),
    arteCm: z.object({ largura: z.number().positive().max(36), altura: z.number().positive().max(45.01) }),
    artePx: z.object({ largura: z.number().int().positive().max(20000), altura: z.number().int().positive().max(20000) }),
    arteOriginal: z.boolean(),
    marcaCm: z.number().positive().max(36).nullable(),
    layouts: z.object({ front: z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional(),back:z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional(),brand:z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01).optional(),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional() }).optional(),
    layout: z.object({ offsetXCM: z.number(), offsetYCM: z.number() }).partial().nullable(),
  }),
});

export async function POST(request: Request) {
  const bloqueio = await bloqueioAcesso();
  if (bloqueio) return bloqueio;
  if (isRateLimited(clientKey(request))) return NextResponse.json({ error: "Muitas tentativas seguidas. Aguarde alguns minutos." }, { status: 429 });
  const { data: { user } } = await (await createClient()).auth.getUser().catch(() => ({ data: { user: null } }));
  if (!user?.email) return NextResponse.json({ error: "Entre na sua conta para enviar a estampa para a equipe validar." }, { status: 401 });
  const corpo = registroSchema.safeParse(await request.json().catch(() => null));
  if (!corpo.success) return NextResponse.json({ error: corpo.error.issues[0]?.message || "Dados inválidos." }, { status: 400 });
  const admin = createSecretClient();
  if (!admin) return NextResponse.json({ error: "A compra do Personalizador não está disponível agora." }, { status: 503 });

  const { arte, arquivos, tamanho, prompt, painel, producao } = corpo.data;
  if(painel.posicao==="both"&&!arquivos.arteFrente)return NextResponse.json({error:"Envie o arquivo de estampa da frente também."},{status:400});
  if(painel.marca&&!arquivos.marca)return NextResponse.json({error:"Envie o arquivo da marca frontal."},{status:400});
  const ideia = painel.colecao || prompt.slice(0, 280);
  const key=process.env.PERSONALIZADOR_OPENROUTER_API_KEY||process.env.OPENROUTER_API_KEY;
  if(!key)return NextResponse.json({error:"A verificação de conteúdo está indisponível. Tente novamente mais tarde."},{status:503});
  try {
    // Inspect actual uploaded files, not a browser-supplied approval flag or a substitute thumbnail. All at once, to stay
    // well inside the browser's 30-second wait.
    const caminhos=[arte,arquivos.arteFrente,arquivos.marca].filter((value):value is string=>!!value);
    const imagens=await Promise.all(caminhos.map(async(caminho)=>{
      const {data,error}=await admin.storage.from("estampas").download(caminho);
      if(error||!data)return null;
      return imagemParaVerificar(await data.arrayBuffer(),painel.fabric);
    }));
    if(imagens.some((imagem)=>!imagem))return NextResponse.json({error:"Não foi possível conferir a arte enviada. Tente de novo."},{status:422});
    await Promise.all(caminhos.map((caminho,indice)=>checkContent({text:prompt+(caminho===arquivos.marca?" Marca própria MERANNO.":""),images:[imagens[indice]!],artworkOnly:true},key)));
  } catch(error) {
    return NextResponse.json({error:error instanceof ContentProblem?error.message:"Não foi possível verificar o conteúdo. A peça não foi liberada."},{status:error instanceof ContentProblem?error.status:503});
  }
  // painel.modelagem / paleta / fonte keep the panel's older fields working; fitName / fabricName name the order line.
  const { data: id, error } = await admin.rpc("registrar_criacao", {
    p_painel: { ...painel, modelagem: painel.fitName },
    p_ficha: { ideia, arquivos, producao, revisao: { automatica: "aprovada", humana: "pendente", politica:"meranno-v1", verificadaEm:new Date().toISOString() } },
    p_prompt: prompt,
    p_arte_path: arte,
    p_tamanho: tamanho,
    p_usuario: user.id,
    p_email: user.email,
  });
  if (error || typeof id !== "string") {
    console.error("registrar_criacao failed:", error?.message);
    return NextResponse.json({ error: error?.message?.includes("arte não encontrada") ? "A arte não chegou. Tente de novo." : "Não consegui registrar a peça agora. Tente de novo." }, { status: 502 });
  }
  // The team gets an e-mail with the tee, to answer within the 48 hours promised (lib/email; skipped without Gmail set up).
  const cliente = user.email;
  after(async () => { await avisarEquipeNovaEstampa({ cliente, tamanho, modelagem: painel.fitName, foto: await fotoDaCriacao(admin, { painel, ficha: { arquivos } }) }); });
  await usarPrecos();
  return NextResponse.json({ id, preco: precoPersonalizada(), prazoHoras: 48 });
}
