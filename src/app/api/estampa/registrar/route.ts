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
import { assinaturaArte, mesmaArte } from "@/lib/personalizador/assinatura-arte.mjs";
import { SITE_URL } from "@/lib/empresa";
import { ARQUIVO_REMIX } from "@/lib/personalizador/medidas-camiseta";
import { comporCasa, coresDaCasa } from "@/lib/personalizador/cores-casa.mjs";
import { conferirSemEstampa, SEM_ESTAMPA } from "@/lib/personalizador/sem-estampa";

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

// The house prints (public/personalizador/js/house-prints.js), by id. One of them, only moved or resized on the tee,
// is bought straight away (owners, 2026-12-06: "não tem nada para validar, porque é só estampa da casa"): the server
// compares the art it receives with the house file (lib/personalizador/assinatura-arte) and, when it is the same,
// records the piece already approved. Anything else, a word written over it included, goes to the team as before.
const ESTAMPAS_DA_CASA: Record<string, string> = { "lirio-azul": "Lírio azul", "match-point": "Match Point", "vodka-friends": "Vodka & Friends", surf: "Surf", verano: "Verano", "already-late": "Already Late" };
const assinaturasDaCasa = new Map<string, ReturnType<typeof assinaturaArte>>();
function assinaturaDaCasa(id: string, origem: string) {
  if (!assinaturasDaCasa.has(id)) {
    const pronta = (async () => {
      const resposta = await fetch(`${origem}/personalizador/assets/house/${id}.png`, { signal: AbortSignal.timeout(10000) });
      if (!resposta.ok) throw new Error(`house art ${id}: ${resposta.status}`);
      return assinaturaArte(Buffer.from(await resposta.arrayBuffer()));
    })();
    pronta.catch(() => assinaturasDaCasa.delete(id));
    assinaturasDaCasa.set(id, pronta);
  }
  return assinaturasDaCasa.get(id)!;
}
// A house print with its parts in other colours (lib/personalizador/cores-casa): rebuilt from the layers with the same
// colours, once per combination.
const assinaturasColoridas = new Map<string, ReturnType<typeof assinaturaArte>>();
function assinaturaDaCasaColorida(id: string, cores: Record<string, string>, origem: string) {
  const chave = id + JSON.stringify(cores);
  if (!assinaturasColoridas.has(chave)) {
    if (assinaturasColoridas.size >= 300) assinaturasColoridas.clear();
    const pronta = (async () => {
      const ler = async (arte: string) => {
        const resposta = await fetch(`${origem}/personalizador/${arte}`, { signal: AbortSignal.timeout(10000) });
        if (!resposta.ok) throw new Error(`house layer ${arte}: ${resposta.status}`);
        return Buffer.from(await resposta.arrayBuffer());
      };
      return assinaturaArte(await comporCasa(id, cores, ler));
    })();
    pronta.catch(() => assinaturasColoridas.delete(chave));
    assinaturasColoridas.set(chave, pronta);
  }
  return assinaturasColoridas.get(chave)!;
}

const registroSchema = z.object({
  casa: z.enum(Object.keys(ESTAMPAS_DA_CASA) as [string, ...string[]]).optional(),
  // The colours of the house print's parts the customer changed, part id → #RRGGBB (only Vodka & Friends has parts).
  coresCasa: z.record(z.string().regex(/^[a-z0-9-]{1,30}$/), z.string().regex(/^#[0-9a-fA-F]{6}$/)).optional(),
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
    // The front mark (owners, 2026-12-06): the name, the logo or the symbol, the name's font and the colour.
    tipoMarca: z.enum(["wordmark","logo","symbol"]).default("wordmark"),
    marcaDescricao: texto(120).optional(),
    marcaFonte: texto(40).optional(),
    marcaCor: hexCor.optional(),
    // "none": sem estampa, the back plain and only the MERANNO mark on the front (lib/personalizador/sem-estampa).
    posicao: z.enum(["back", "front", "both", SEM_ESTAMPA]),
    colecao: texto(100).optional(),
  }),
  producao: z.object({
    id: texto(20),
    arteCm: z.object({ largura: z.number().positive().max(36), altura: z.number().positive().max(45.01) }),
    // The Remix takes at most 36 × 45 cm at 300 DPI (4252 × 5315 px); the Personalizador never makes a bigger file.
    artePx: z.object({ largura: z.number().int().positive().max(ARQUIVO_REMIX.larguraPx), altura: z.number().int().positive().max(ARQUIVO_REMIX.alturaPx) }),
    arteOriginal: z.boolean(),
    marcaCm: z.number().positive().max(36).nullable(),
    layouts: z.object({ front: z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional(),back:z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional(),brand:z.object({widthCM:z.number().min(1).max(36),heightCM:z.number().positive().max(45.01).optional(),offsetXCM:z.number().min(-18).max(18),offsetYCM:z.number().min(0).max(45)}).optional() }).optional(),
    layout: z.object({ offsetXCM: z.number(), offsetYCM: z.number() }).partial().nullable(),
    // How far under the collar the 36 × 45 cm area starts (garments.js AREA_TOPO, since 2026-12-07): with it the panel
    // turns the layouts into cm on the real tee (lib/personalizador/medidas-camiseta).
    areaTopoCm: z.object({ back: z.number().min(0).max(30), front: z.number().min(0).max(30) }).optional(),
    // Since 2026-12-14 the back area counts from the lower seam of the collar (lib/personalizador/medidas-camiseta).
    referenciaCostas: z.enum(["costura"]).optional(),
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

  const { arte, arquivos, tamanho, prompt, painel, producao, casa, coresCasa } = corpo.data;
  const cores = casa ? coresDaCasa(casa, coresCasa) : null;
  if(painel.posicao==="both"&&!arquivos.arteFrente)return NextResponse.json({error:"Envie o arquivo de estampa da frente também."},{status:400});
  if(painel.marca&&!arquivos.marca)return NextResponse.json({error:"Envie o arquivo da marca frontal."},{status:400});
  const problemaLisa = conferirSemEstampa(corpo.data);
  if (problemaLisa) return NextResponse.json({ error: problemaLisa }, { status: 400 });
  const lisa = painel.posicao === SEM_ESTAMPA;
  const ideia = lisa ? "Sem estampa: costas lisas, marca MERANNO na frente." : painel.colecao || prompt.slice(0, 280);
  const key=process.env.PERSONALIZADOR_OPENROUTER_API_KEY||process.env.OPENROUTER_API_KEY;
  if(!key)return NextResponse.json({error:"A verificação de conteúdo está indisponível. Tente novamente mais tarde."},{status:503});
  let daCasa=false;
  // A crest, a logo, an artist or a real person is not refused any more: the team sees the mark and decides (2026-12-11).
  let direitosTerceiros=false;
  try {
    // Inspect actual uploaded files, not a browser-supplied approval flag or a substitute thumbnail. All at once, to stay
    // well inside the browser's 30-second wait.
    const caminhos=[...new Set([arte,arquivos.arteFrente,arquivos.marca].filter((value):value is string=>!!value))];
    const baixados=await Promise.all(caminhos.map(async(caminho)=>{
      const {data,error}=await admin.storage.from("estampas").download(caminho);
      return error||!data?null:data.arrayBuffer();
    }));
    if(baixados.some((bytes)=>!bytes))return NextResponse.json({error:"Não foi possível conferir a arte enviada. Tente de novo."},{status:422});
    // A house print on the back only, with the brand's own mark on the front, and the very house art.
    if(casa&&painel.posicao==="back"&&!arquivos.arteFrente){
      try{const origem=process.env.VERCEL?SITE_URL:new URL(request.url).origin;daCasa=mesmaArte(await (cores?.mudou?assinaturaDaCasaColorida(casa,cores.cores,origem):assinaturaDaCasa(casa,origem)),await assinaturaArte(Buffer.from(baixados[0]!)));}
      catch(erro){console.error("Comparing with the house print failed:",erro instanceof Error?erro.message:erro);}
    }
    // Our own house art needs no content check; the front mark, a picture drawn in the customer's browser, always gets one,
    // and anything else is checked as before.
    const aConferir=caminhos.map((caminho,indice)=>({caminho,bytes:baixados[indice]!})).filter(({caminho})=>!daCasa||caminho===arquivos.marca);
    const imagens=await Promise.all(aConferir.map(({bytes})=>imagemParaVerificar(bytes,painel.fabric)));
    if(imagens.some((imagem)=>!imagem))return NextResponse.json({error:"Não foi possível conferir a arte enviada. Tente de novo."},{status:422});
    const conferidas=await Promise.all(aConferir.map(({caminho},indice)=>checkContent({text:prompt+(caminho===arquivos.marca?" Marca própria MERANNO.":""),images:[imagens[indice]!],artworkOnly:true},key)));
    direitosTerceiros=conferidas.some((resultado)=>resultado.thirdParty);
  } catch(error) {
    return NextResponse.json({error:error instanceof ContentProblem?error.message:"Não foi possível verificar o conteúdo. A peça não foi liberada."},{status:error instanceof ContentProblem?error.status:503});
  }
  // painel.modelagem / paleta / fonte keep the panel's older fields working; fitName / fabricName name the order line.
  const verificadaEm = new Date().toISOString();
  // Ready to buy at once: a house print as it came, or a plain back with only the brand's mark.
  const pronta = daCasa || lisa;
  const { data: id, error } = await admin.rpc("registrar_criacao", {
    p_painel: { ...painel, modelagem: painel.fitName, ...(lisa ? { colecao: "Sem estampa", semEstampa: true } : {}), ...(daCasa ? { colecao: ESTAMPAS_DA_CASA[casa!], estampaDaCasa: casa, ...(cores?.mudou ? { coresDaEstampa: cores.cores } : {}) } : {}) },
    p_ficha: { ideia, arquivos, producao, revisao: pronta ? { automatica: "aprovada", humana: "aprovada", responsavel: lisa ? "sem estampa" : "estampa da casa", data: verificadaEm, politica: "meranno-v1", verificadaEm } : { automatica: "aprovada", humana: "pendente", politica:"meranno-v1", verificadaEm, ...(direitosTerceiros ? { direitosTerceiros: true } : {}) } },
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
  // A house print or a plain back is ready to buy at once; the team sees it when it is ordered.
  if (pronta) {
    const aprovada = await admin.from("criacoes_estampa").update({ status: "aprovada" }).eq("id", id).eq("status", "em_validacao").select("id");
    if (!aprovada.error && aprovada.data?.length) {
      await usarPrecos();
      return NextResponse.json({ id, preco: precoPersonalizada(), aprovada: true });
    }
    console.error("Approving the piece without validation failed:", aprovada.error?.message);
  }
  // The team gets an e-mail with the tee, to answer within the 48 hours promised (lib/email; skipped without Gmail set up).
  const cliente = user.email;
  after(async () => { await avisarEquipeNovaEstampa({ cliente, tamanho, modelagem: painel.fitName, direitosTerceiros, foto: await fotoDaCriacao(admin, { painel, ficha: { arquivos } }) }); });
  await usarPrecos();
  return NextResponse.json({ id, preco: precoPersonalizada(), prazoHoras: 48 });
}
