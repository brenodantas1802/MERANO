import { after } from "next/server";
import { EMPRESA, SITE_URL } from "@/lib/empresa";
import { emailLigado, enviarEmail } from "@/lib/email";
import { diaEmSaoPaulo } from "@/lib/entrega";
import { createSecretClient } from "@/lib/supabase/publico";

// E-mails to the team (contato.meranno@gmail.com) when something the site depends on is running out (owners,
// 2026-12-06: "tudo que está chegando perto do limite... para os nossos clientes conseguirem continuar usando"):
// - the Provador's and the Personalizador's day, at 80% and at 100% of the limit set in /admin → Limites;
// - the OpenRouter balance (pays every try-on and every print), under US$ 5 and under US$ 1;
// - the database and the files, at 80% of what the Supabase plan includes (checked once a day by the cron).
// Each alert goes once (table avisos_enviados): once a day for the daily ones. Without the Gmail app password nothing
// is sent and nothing is recorded, so the alert still goes once the password is in place.

type Aviso = { assunto: string; paragrafos: string[]; botao?: { texto: string; link: string } };

// Runs after the response, where there is one (route, action, page); otherwise right away.
export function depois(tarefa: () => Promise<unknown>) {
  const segura = () => tarefa().catch((erro) => console.error("aviso failed:", erro instanceof Error ? erro.message : erro));
  try {
    after(segura);
  } catch {
    void segura();
  }
}

export async function avisarEquipeUmaVez(chave: string, aviso: Aviso) {
  if (!emailLigado()) return false;
  const db = createSecretClient();
  if (!db) return false;
  const { error } = await db.from("avisos_enviados").insert({ chave });
  if (error) return false; // already sent (or the table is out of reach)
  const foi = await enviarEmail({ para: EMPRESA.email, ...aviso });
  if (!foi) await db.from("avisos_enviados").delete().eq("chave", chave); // tries again next time
  return foi;
}

const PAINEL_LIMITES = { texto: "Abrir os limites no painel", link: `${SITE_URL}/admin#limites` };
const NOMES = { provador: ["Provador", "provas"], personalizador: ["Personalizador", "imagens"] } as const;

// Called after each try-on / image, with the day's total so far.
export async function conferirUsoDoDia(servico: keyof typeof NOMES, total: number, limite: number) {
  if (limite <= 0 || total < Math.ceil(limite * 0.8)) return;
  const [nome, unidade] = NOMES[servico];
  const dia = diaEmSaoPaulo(new Date());
  if (total >= limite) {
    return avisarEquipeUmaVez(`${servico}-100:${dia}`, {
      assunto: `${nome} chegou ao limite de hoje (${total} de ${limite})`,
      paragrafos: [`O ${nome} usou as ${limite} ${unidade} de hoje. Até a meia-noite, quem tentar usar vê que o limite do dia acabou.`, "Para liberar mais agora, aumente o limite do dia no painel. Cada uso gasta saldo do OpenRouter: confira o saldo na mesma tela."],
      botao: PAINEL_LIMITES,
    });
  }
  return avisarEquipeUmaVez(`${servico}-80:${dia}`, {
    assunto: `${nome} perto do limite de hoje (${total} de ${limite})`,
    paragrafos: [`O ${nome} já usou ${total} das ${limite} ${unidade} de hoje (${Math.round((total / limite) * 100)}%).`, "Se quiser que ninguém fique sem usar hoje, aumente o limite do dia no painel. Cada uso gasta saldo do OpenRouter: confira o saldo na mesma tela."],
    botao: PAINEL_LIMITES,
  });
}

// The OpenRouter balance of each key the site uses (the Provador's OPENROUTER_API_KEY and, when set, the
// Personalizador's own PERSONALIZADOR_OPENROUTER_API_KEY): the account's credit, and what the key can still spend
// this month (its own cap, set on openrouter.ai → Keys). Whatever runs out first stops that tool.
export type SaldoOpenRouter = { uso: string; credito: number; limiteChave: number | null };
async function saldoDaChave(chave: string, uso: string): Promise<SaldoOpenRouter | null> {
  try {
    const pedir = (caminho: string) => fetch(`https://openrouter.ai/api/v1/${caminho}`, { headers: { Authorization: `Bearer ${chave}` }, cache: "no-store", signal: AbortSignal.timeout(5000) }).then((resposta) => (resposta.ok ? resposta.json() : null));
    const [creditos, dadosChave] = await Promise.all([pedir("credits"), pedir("key")]);
    if (!creditos?.data) return null;
    const restante = dadosChave?.data?.limit_remaining;
    return { uso, credito: Number(creditos.data.total_credits) - Number(creditos.data.total_usage), limiteChave: typeof restante === "number" ? restante : null };
  } catch {
    return null;
  }
}
export async function saldosOpenRouter(): Promise<SaldoOpenRouter[]> {
  const provador = process.env.OPENROUTER_API_KEY;
  const personalizador = process.env.PERSONALIZADOR_OPENROUTER_API_KEY;
  const chaves: [string, string][] = personalizador && personalizador !== provador
    ? [...(provador ? [[provador, "Provador"] as [string, string]] : []), [personalizador, "Personalizador"]]
    : provador ? [[provador, "Provador e Personalizador"]] : [];
  return (await Promise.all(chaves.map(([chave, uso]) => saldoDaChave(chave, uso)))).filter((saldo): saldo is SaldoOpenRouter => saldo !== null);
}
export const disponivelOpenRouter = (saldo: SaldoOpenRouter) => Math.min(saldo.credito, saldo.limiteChave ?? Infinity);

let consultadoEm = 0;
export async function conferirOpenRouter({ agora = false } = {}) {
  if (!emailLigado() || (!agora && Date.now() - consultadoEm < 10 * 60_000)) return;
  consultadoEm = Date.now();
  const dia = diaEmSaoPaulo(new Date());
  for (const saldo of await saldosOpenRouter()) {
    const disponivel = disponivelOpenRouter(saldo);
    if (disponivel >= 5) continue;
    const acabou = disponivel < 1;
    const culpaDaChave = saldo.limiteChave !== null && saldo.limiteChave < saldo.credito;
    await avisarEquipeUmaVez(`openrouter-${saldo.uso.slice(0, 5).toLowerCase()}-${acabou ? "1" : "5"}:${dia}`, {
      assunto: acabou ? `O saldo do OpenRouter acabou: ${saldo.uso} parado` : `Saldo do OpenRouter baixo (${saldo.uso}): US$ ${disponivel.toFixed(2)}`,
      paragrafos: [
        culpaDaChave
          ? `A chave do ${saldo.uso} pode gastar só mais US$ ${saldo.limiteChave!.toFixed(2)} este mês (o limite mensal dela), mesmo com US$ ${saldo.credito.toFixed(2)} de crédito na conta.`
          : `A conta do OpenRouter usada pelo ${saldo.uso} tem US$ ${saldo.credito.toFixed(2)} de crédito.`,
        acabou ? `Sem saldo, o ${saldo.uso} não gera imagens.` : `Quando acabar, o ${saldo.uso} para de gerar imagens.`,
        culpaDaChave ? "Para resolver: openrouter.ai → Keys → a chave do site → aumentar o limite (Credit limit)." : "Para resolver: openrouter.ai → Credits → Add credits (e ligar o Auto top-up, que recarrega sozinho).",
      ],
      botao: { texto: culpaDaChave ? "Abrir as chaves do OpenRouter" : "Abrir os créditos do OpenRouter", link: culpaDaChave ? "https://openrouter.ai/settings/keys" : "https://openrouter.ai/settings/credits" },
    });
  }
}

// What the Supabase plan includes (Pro, 2026-12): 8 GB of database and 100 GB of files. Checked by the daily cron.
const PLANO_SUPABASE = { banco: 8e9, arquivos: 100e9 };
const gb = (bytes: number) => `${(bytes / 1e9).toFixed(bytes < 1e9 ? 2 : 1).replace(".", ",")} GB`;

export async function conferirBanco() {
  const db = createSecretClient();
  if (!db || !emailLigado()) return;
  const { data, error } = await db.rpc("tamanho_do_banco");
  if (error || !data) return;
  const { banco, arquivos } = data as { banco: number; arquivos: number };
  const mes = diaEmSaoPaulo(new Date()).slice(0, 7);
  for (const [chave, usado, limite, nome] of [["banco", banco, PLANO_SUPABASE.banco, "O banco de dados"], ["arquivos", arquivos, PLANO_SUPABASE.arquivos, "O espaço de arquivos (fotos das estampas)"]] as const) {
    if (usado < limite * 0.8) continue;
    await avisarEquipeUmaVez(`supabase-${chave}:${mes}`, {
      assunto: `Supabase: ${nome.toLowerCase()} em ${Math.round((usado / limite) * 100)}% do plano`,
      paragrafos: [`${nome} do site usa ${gb(usado)} dos ${gb(limite)} do plano do Supabase.`, "Passando do plano, o Supabase cobra o excedente ou, com o limite de gastos ligado, pode travar o site. Fale com o Claude para limpar ou aumentar."],
      botao: { texto: "Abrir o Supabase", link: "https://supabase.com/dashboard/project/iupzejysivfrcqnzkhrt/settings/billing/usage" },
    });
  }
}
